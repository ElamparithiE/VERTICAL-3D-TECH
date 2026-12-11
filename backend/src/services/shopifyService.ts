import crypto from 'crypto';
import {
  ShopifyCartAddRequest,
  ShopifyCartItem,
  ShopifyCartResponse,
  ShopifyCheckoutRequest,
  ShopifyCheckoutResponse,
  ShopifyLineItemProperty,
} from '@configurator/shared';
import { env } from '../config/env';
import { SHOPIFY_VARIANT_MAP } from '../config/pricingRules';
import { persistenceStore } from '../models/persistenceStore';
import { pricingService } from './pricingService';

/**
 * Swappable Shopify integration contract.
 * Replace `ShopifyService` with a live Shopify Storefront GraphQL + Admin Order
 * Attachment adapter without changing routes, controllers, or frontend callers.
 */
export interface ShopifyIntegrationProvider {
  addToCart(payload: ShopifyCartAddRequest): Promise<ShopifyCartResponse>;
  getCart(): Promise<ShopifyCartResponse>;
  removeCartItem(lineItemId: string): Promise<ShopifyCartResponse>;
  checkout(payload: ShopifyCheckoutRequest): Promise<ShopifyCheckoutResponse>;
}

export class ShopifyService implements ShopifyIntegrationProvider {
  private readonly cartId = 'gid://shopify/Cart/mock-canopy-session-01';

  async addToCart(payload: ShopifyCartAddRequest): Promise<ShopifyCartResponse> {
    const config = payload.configuration;
    const sizeSpec = SHOPIFY_VARIANT_MAP[config.size];

    // Re-verify pricing server-side so client cannot tamper with line total
    const isSurfaceActive = (key: string): boolean => {
      if (key === 'backWall') return config.setupType === 'canopy-frame' && config.walls.back !== 'none';
      if (key === 'leftWall')
        return config.setupType === 'canopy-frame' && config.walls.leftSide !== 'none';
      if (key === 'rightWall')
        return config.setupType === 'canopy-frame' && config.walls.rightSide !== 'none';
      if (key === 'frontWall') return config.setupType === 'canopy-frame' && config.walls.front !== 'none';
      return true;
    };
    const customizedSurfaceCount = Object.entries(config.surfaces).filter(
      ([key, els]) => isSurfaceActive(key) && Array.isArray(els) && els.some((e) => e.visible),
    ).length;

    const serverPricing = pricingService.calculate({
      productId: config.productId,
      size: config.size,
      setupType: config.setupType,
      walls: {
        back: config.walls.back,
        leftSide: config.walls.leftSide,
        rightSide: config.walls.rightSide,
        front: config.walls.front,
        printType: config.walls.printType,
      },
      quantity: payload.quantity,
      customization: {
        style: config.branding.style,
        hasText: config.branding.text.trim().length > 0,
        hasLogo: config.branding.logo !== null,
        customizedSurfaceCount,
        customNotesPresent: config.branding.customNotes.trim().length > 0,
      },
    });

    const properties: ShopifyLineItemProperty[] = [
      { name: '_configuration_id', value: payload.configurationId },
      { name: '_design_reference', value: payload.designReference },
      {
        name: '_production_pdf_filename',
        value: `ELAMPARITHI-Production-${payload.configurationId}-${config.size}.pdf`,
      },
      { name: 'Size', value: config.size },
      { name: 'Setup', value: config.setupType === 'canopy-frame' ? 'Canopy + Frame' : 'Canopy Only' },
      {
        name: 'Walls',
        value: `Back: ${config.walls.back} | Left: ${config.walls.leftSide} | Right: ${config.walls.rightSide} | Front: ${config.walls.front} (${config.walls.printType})`,
      },
      { name: 'Colors', value: `Primary ${config.colors.primary} / Secondary ${config.colors.secondary}` },
      { name: 'Branding Style', value: `${config.branding.style} (${config.branding.variant})` },
      { name: 'Custom Text', value: config.branding.text || 'None' },
      { name: 'Logo File', value: config.branding.logo?.name ?? 'None' },
      { name: 'Configured Unit Price', value: `$${serverPricing.unitPrice.toFixed(2)}` },
    ];

    const lineItem: ShopifyCartItem = {
      lineItemId: `LI-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      productId: payload.productId,
      variantId: payload.variantId || sizeSpec.baseVariantId,
      variantTitle: payload.variantTitle,
      sku: `${sizeSpec.skuPrefix}-${config.setupType === 'canopy-frame' ? 'FRM' : 'TOP'}`,
      quantity: payload.quantity,
      unitPrice: serverPricing.unitPrice,
      lineTotal: serverPricing.total,
      currency: 'USD',
      configurationId: payload.configurationId,
      designReference: payload.designReference,
      previewImageDataUrl: payload.previewImageDataUrl,
      properties,
      configurationSnapshot: { ...config, pricing: serverPricing },
      addedAt: new Date().toISOString(),
    };

    const items = await persistenceStore.addCartItem(lineItem);
    return this.formatCartResponse(items);
  }

  async getCart(): Promise<ShopifyCartResponse> {
    const items = await persistenceStore.getCartItems();
    return this.formatCartResponse(items);
  }

  async removeCartItem(lineItemId: string): Promise<ShopifyCartResponse> {
    const items = await persistenceStore.removeCartItem(lineItemId);
    return this.formatCartResponse(items);
  }

  async checkout(payload: ShopifyCheckoutRequest): Promise<ShopifyCheckoutResponse> {
    const items = await persistenceStore.getCartItems();
    const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const checkoutId = `CHK-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const orderNumber = `MOCK-${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toISOString();

    await persistenceStore.saveCheckout({
      checkoutId,
      orderNumber,
      total,
      currency: 'USD',
      items,
      customerEmail: payload.customerEmail,
      createdAt,
    });

    await persistenceStore.clearCart();

    return {
      mode: 'mock',
      notice: `Mock Shopify checkout completed (${env.shopifyMode.toUpperCase()} mode). No real payment or live Shopify order was created.`,
      checkoutId,
      mockCheckoutUrl: `https://${env.shopifyStoreDomain}/checkouts/mock/${checkoutId}`,
      orderNumber,
      total,
      currency: 'USD',
      createdAt,
    };
  }

  private formatCartResponse(items: ShopifyCartItem[]): ShopifyCartResponse {
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    return {
      mode: 'mock',
      notice:
        'Mock Shopify Storefront Cart — line item properties and dynamic pricing snapshot are structured for live Shopify integration.',
      cartId: this.cartId,
      items,
      itemCount,
      subtotal,
      currency: 'USD',
    };
  }
}

export const shopifyService = new ShopifyService();
