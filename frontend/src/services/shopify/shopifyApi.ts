import {
  ShopifyCartAddRequest,
  ShopifyCartResponse,
  ShopifyCheckoutRequest,
  ShopifyCheckoutResponse,
} from '@configurator/shared';
import { apiRequest } from '../api/httpClient';

export const shopifyApi = {
  getCart(): Promise<ShopifyCartResponse> {
    return apiRequest<ShopifyCartResponse>('/shopify/cart');
  },

  addToCart(payload: ShopifyCartAddRequest): Promise<ShopifyCartResponse> {
    return apiRequest<ShopifyCartResponse>('/shopify/cart/add', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  removeCartItem(lineItemId: string): Promise<ShopifyCartResponse> {
    return apiRequest<ShopifyCartResponse>(`/shopify/cart/${encodeURIComponent(lineItemId)}`, {
      method: 'DELETE',
    });
  },

  checkout(payload: ShopifyCheckoutRequest): Promise<ShopifyCheckoutResponse> {
    return apiRequest<ShopifyCheckoutResponse>('/shopify/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
