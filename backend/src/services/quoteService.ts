import crypto from 'crypto';
import { QuoteSubmissionRequest, QuoteSubmissionResponse } from '@configurator/shared';
import { persistenceStore } from '../models/persistenceStore';

/**
 * Mock CRM / Quote service. Replace persistenceStore.saveQuote with HubSpot,
 * Salesforce, or webhook integration in production.
 */
export class QuoteService {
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
