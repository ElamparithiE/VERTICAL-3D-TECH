import { Request, Response } from 'express';
import { ShopifyCartAddRequest, ShopifyCheckoutRequest } from '@configurator/shared';
import { shopifyService } from '../services/shopifyService';

export async function addShopifyCartItem(req: Request, res: Response): Promise<void> {
  const cart = await shopifyService.addToCart(req.body as ShopifyCartAddRequest);
  res.status(201).json(cart);
}

export async function getShopifyCart(_req: Request, res: Response): Promise<void> {
  const cart = await shopifyService.getCart();
  res.json(cart);
}

export async function removeShopifyCartItem(req: Request, res: Response): Promise<void> {
  const cart = await shopifyService.removeCartItem(String(req.params.itemId));
  res.json(cart);
}

export async function createShopifyCheckout(req: Request, res: Response): Promise<void> {
  const checkout = await shopifyService.checkout(req.body as ShopifyCheckoutRequest);
  res.status(201).json(checkout);
}
