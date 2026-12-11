import { ConfigurationData, ShopifyCartItem } from '@configurator/shared';

export interface StoredQuoteRecord {
  quoteId: string;
  configurationId: string;
  customerName: string;
  email: string;
  phone?: string;
  organization?: string;
  eventDate?: string;
  designNotes?: string;
  total: number;
  currency: 'USD';
  submittedAt: string;
}

export interface StoredCheckoutRecord {
  checkoutId: string;
  orderNumber: string;
  total: number;
  currency: 'USD';
  items: ShopifyCartItem[];
  customerEmail?: string;
  createdAt: string;
}

/**
 * Repository abstraction allowing easy replacement with PostgreSQL / MongoDB / Redis.
 */
export interface PersistenceStore {
  saveConfiguration(config: ConfigurationData): Promise<ConfigurationData>;
  getConfiguration(id: string): Promise<ConfigurationData | null>;
  listConfigurations(): Promise<ConfigurationData[]>;
  updateConfiguration(id: string, config: ConfigurationData): Promise<ConfigurationData | null>;
  getCartItems(): Promise<ShopifyCartItem[]>;
  addCartItem(item: ShopifyCartItem): Promise<ShopifyCartItem[]>;
  removeCartItem(lineItemId: string): Promise<ShopifyCartItem[]>;
  clearCart(): Promise<void>;
  saveQuote(quote: StoredQuoteRecord): Promise<StoredQuoteRecord>;
  saveCheckout(checkout: StoredCheckoutRecord): Promise<StoredCheckoutRecord>;
}

class InMemoryPersistenceStore implements PersistenceStore {
  private configurations = new Map<string, ConfigurationData>();
  private cartItems: ShopifyCartItem[] = [];
  private quotes = new Map<string, StoredQuoteRecord>();
  private checkouts = new Map<string, StoredCheckoutRecord>();

  async saveConfiguration(config: ConfigurationData): Promise<ConfigurationData> {
    this.configurations.set(config.id, config);
    return config;
  }

  async getConfiguration(id: string): Promise<ConfigurationData | null> {
    return this.configurations.get(id) ?? null;
  }

  async listConfigurations(): Promise<ConfigurationData[]> {
    return Array.from(this.configurations.values()).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  async updateConfiguration(id: string, config: ConfigurationData): Promise<ConfigurationData | null> {
    if (!this.configurations.has(id)) {
      this.configurations.set(id, config);
      return config;
    }
    this.configurations.set(id, config);
    return config;
  }

  async getCartItems(): Promise<ShopifyCartItem[]> {
    return [...this.cartItems];
  }

  async addCartItem(item: ShopifyCartItem): Promise<ShopifyCartItem[]> {
    this.cartItems.push(item);
    return [...this.cartItems];
  }

  async removeCartItem(lineItemId: string): Promise<ShopifyCartItem[]> {
    this.cartItems = this.cartItems.filter((item) => item.lineItemId !== lineItemId);
    return [...this.cartItems];
  }

  async clearCart(): Promise<void> {
    this.cartItems = [];
  }

  async saveQuote(quote: StoredQuoteRecord): Promise<StoredQuoteRecord> {
    this.quotes.set(quote.quoteId, quote);
    return quote;
  }

  async saveCheckout(checkout: StoredCheckoutRecord): Promise<StoredCheckoutRecord> {
    this.checkouts.set(checkout.checkoutId, checkout);
    return checkout;
  }
}

export const persistenceStore: PersistenceStore = new InMemoryPersistenceStore();
