import { Request, Response } from 'express';
import { HttpError } from '../middleware/errorHandler';
import { productService } from '../services/productService';

export function listProducts(_req: Request, res: Response): void {
  res.json({ products: productService.listProducts() });
}

export function getProductById(req: Request, res: Response): void {
  const id = String(req.params.id);
  const product = productService.getProduct(id);
  if (!product) {
    throw new HttpError(404, `Product '${id}' not found`);
  }
  res.json({ product });
}
