import { ConfigurationData } from './config';

export interface ShopifyLineItemProperty {
  name: string;
  value: string;
}

export interface ShopifyCartAddRequest {
  productId: string;
  variantId: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  currency: 'USD';
  configurationId: string;
  configuration: ConfigurationData;
  designReference: string;
  previewImageDataUrl?: string;
}

export interface ShopifyCartItem {
  lineItemId: string;
  productId: string;
  variantId: string;
  variantTitle: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  currency: 'USD';
  configurationId: string;
  designReference: string;
  previewImageDataUrl?: string;
  properties: ShopifyLineItemProperty[];
  configurationSnapshot: ConfigurationData;
  addedAt: string;
}

export interface ShopifyCartResponse {
  mode: 'mock';
  notice: string;
  cartId: string;
  items: ShopifyCartItem[];
  itemCount: number;
  subtotal: number;
  currency: 'USD';
}

export interface ShopifyCheckoutRequest {
  cartId?: string;
  customerEmail?: string;
}

export interface ShopifyCheckoutResponse {
  mode: 'mock';
  notice: string;
  checkoutId: string;
  mockCheckoutUrl: string;
  orderNumber: string;
  total: number;
  currency: 'USD';
  createdAt: string;
}
