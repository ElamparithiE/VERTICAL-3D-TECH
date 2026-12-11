import { BasePricingCatalogResponse, PricingRequest, PricingResult } from '@configurator/shared';
import { apiRequest } from '../api/httpClient';

export const pricingApi = {
  getBaseCatalog(): Promise<BasePricingCatalogResponse> {
    return apiRequest<BasePricingCatalogResponse>('/pricing/base');
  },

  calculate(payload: PricingRequest): Promise<PricingResult> {
    return apiRequest<PricingResult>('/pricing/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
