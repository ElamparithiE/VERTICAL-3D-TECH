import {
  ConfigurationData,
  ProductDefinition,
  QuoteSubmissionRequest,
  QuoteSubmissionResponse,
  UploadValidationRequest,
  UploadValidationResponse,
} from '@configurator/shared';
import { apiRequest } from './httpClient';

export const configuratorApi = {
  getProducts(): Promise<{ products: ProductDefinition[] }> {
    return apiRequest<{ products: ProductDefinition[] }>('/products');
  },

  saveConfiguration(config: ConfigurationData): Promise<{ configuration: ConfigurationData }> {
    return apiRequest<{ configuration: ConfigurationData }>('/configurations', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },

  listConfigurations(): Promise<{ configurations: ConfigurationData[] }> {
    return apiRequest<{ configurations: ConfigurationData[] }>('/configurations');
  },

  getConfiguration(id: string): Promise<{ configuration: ConfigurationData }> {
    return apiRequest<{ configuration: ConfigurationData }>(
      `/configurations/${encodeURIComponent(id)}`,
    );
  },

  updateConfiguration(
    id: string,
    config: ConfigurationData,
  ): Promise<{ configuration: ConfigurationData }> {
    return apiRequest<{ configuration: ConfigurationData }>(
      `/configurations/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(config),
      },
    );
  },

  submitQuote(payload: QuoteSubmissionRequest): Promise<QuoteSubmissionResponse> {
    return apiRequest<QuoteSubmissionResponse>('/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  validateUpload(payload: UploadValidationRequest): Promise<UploadValidationResponse> {
    return apiRequest<UploadValidationResponse>('/uploads/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
