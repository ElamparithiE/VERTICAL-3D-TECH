import { ConfigurationData } from './config';
import { SurfaceId } from './product';

export interface QuoteSubmissionRequest {
  configurationId: string;
  customerName: string;
  email: string;
  phone?: string;
  organization?: string;
  eventDate?: string;
  designNotes?: string;
  configuration: ConfigurationData;
  previewImageDataUrl?: string;
}

export interface QuoteSubmissionResponse {
  mode: 'mock-crm';
  quoteId: string;
  status: 'received';
  submittedAt: string;
  estimatedTurnaround: string;
  message: string;
  summary: {
    configurationId: string;
    size: string;
    total: number;
    currency: 'USD';
  };
}

export interface UploadValidationRequest {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  widthPx?: number;
  heightPx?: number;
}

export interface UploadValidationResponse {
  valid: boolean;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isVector: boolean;
  supportsBackgroundRemoval: boolean;
  warnings: string[];
  error?: string;
}

export type EmbedOutboundEventType =
  | 'CONFIGURATOR_READY'
  | 'CONFIGURATION_UPDATED'
  | 'PRICE_UPDATED'
  | 'ADD_TO_CART'
  | 'QUOTE_SUBMITTED';

export interface EmbedOutboundMessage<T = unknown> {
  source: 'canopy-3d-configurator';
  type: EmbedOutboundEventType;
  payload: T;
  timestamp: string;
}

export type EmbedInboundCommandType = 'SET_VIEW' | 'SET_SURFACE' | 'LOAD_CONFIGURATION';

export interface EmbedInboundMessage {
  target: 'canopy-3d-configurator';
  type: EmbedInboundCommandType;
  payload: {
    view?: 'front' | 'side' | 'top' | 'back';
    surface?: SurfaceId;
    configuration?: ConfigurationData;
  };
}
