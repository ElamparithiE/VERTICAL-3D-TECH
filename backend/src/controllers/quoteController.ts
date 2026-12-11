import { Request, Response } from 'express';
import { QuoteSubmissionRequest, UploadValidationRequest } from '@configurator/shared';
import { quoteService } from '../services/quoteService';
import { uploadService } from '../services/uploadService';

export async function submitQuote(req: Request, res: Response): Promise<void> {
  const result = await quoteService.submitQuote(req.body as QuoteSubmissionRequest);
  res.status(201).json(result);
}

export function validateUpload(req: Request, res: Response): void {
  const result = uploadService.validate(req.body as UploadValidationRequest);
  res.status(result.valid ? 200 : 400).json(result);
}
