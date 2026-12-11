import { Request, Response } from 'express';
import { PricingRequest } from '@configurator/shared';
import { pricingService } from '../services/pricingService';

export function getBasePricing(_req: Request, res: Response): void {
  res.json(pricingService.getBaseCatalog());
}

export function calculatePricing(req: Request, res: Response): void {
  const payload = req.body as PricingRequest;
  const pricing = pricingService.calculate(payload);
  res.json(pricing);
}
