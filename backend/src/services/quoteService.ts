import crypto from 'crypto';
import { QuoteSubmissionRequest, QuoteSubmissionResponse } from '@configurator/shared';
import { persistenceStore } from '../models/persistenceStore';

/**
 * Swappable CRM integration contract.
 * Implement this interface for HubSpot, Salesforce, or webhook CRM pipelines
 * and bind it in `quoteService` via environment config (`CRM_MODE`).
 */
export interface CrmQuoteProvider {
  submitQuote(payload: QuoteSubmissionRequest): Promise<QuoteSubmissionResponse>;
}

/**
 * Mock CRM / Quote provider storing requests in the swappable PersistenceStore.
 */
export class QuoteService implements CrmQuoteProvider {
  async submitQuote(payload: QuoteSubmissionRequest): Promise<QuoteSubmissionResponse> {
    const quoteId = `QT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const total = payload.configuration?.pricing?.total ?? 0;

    await persistenceStore.saveQuote({
      quoteId,
      configurationId: payload.configurationId,
      customerName: payload.customerName,
      email: payload.email,
      phone: payload.phone,
      organization: payload.organization,
      eventDate: payload.eventDate,
      designNotes: payload.designNotes,
      total,
      currency: 'USD',
      submittedAt,
    });

    return {
      mode: 'mock-crm',
      quoteId,
      status: 'received',
      submittedAt,
      estimatedTurnaround: 'Free digital artwork proof within 1 business day',
      message: `Quote request ${quoteId} logged in mock CRM for ${payload.customerName}.`,
      summary: {
        configurationId: payload.configurationId,
        size: payload.configuration?.size ?? '10x10',
        total,
        currency: 'USD',
      },
    };
  }
}

export const quoteService = new QuoteService();
