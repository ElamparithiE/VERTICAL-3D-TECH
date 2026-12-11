import { UploadValidationRequest, UploadValidationResponse } from '@configurator/shared';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/svg+xml',
  'image/webp',
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export class UploadService {
  validate(req: UploadValidationRequest): UploadValidationResponse {
    const normalizedMime = req.mimeType.toLowerCase();
    const isAllowedMime = ALLOWED_MIME_TYPES.has(normalizedMime);
    const isVector = normalizedMime === 'image/svg+xml';
    const warnings: string[] = [];

    if (!isAllowedMime) {
      return {
        valid: false,
        fileName: req.fileName,
        mimeType: req.mimeType,
        sizeBytes: req.sizeBytes,
        isVector: false,
        supportsBackgroundRemoval: false,
        warnings,
        error: 'Unsupported format. Please upload SVG, PNG, JPG/JPEG, or WebP artwork.',
      };
    }

    if (req.sizeBytes > MAX_UPLOAD_BYTES) {
      return {
        valid: false,
        fileName: req.fileName,
        mimeType: req.mimeType,
        sizeBytes: req.sizeBytes,
        isVector,
        supportsBackgroundRemoval: !isVector,
        warnings,
        error: 'File exceeds the 10 MB upload limit. Please optimize or compress your file.',
      };
    }

    if (!isVector && req.widthPx && req.heightPx && (req.widthPx < 300 || req.heightPx < 300)) {
      warnings.push(
        'Low-resolution artwork detected (< 300px). Preview is supported, though high-res/vector files are recommended for print.',
      );
    }

    return {
      valid: true,
      fileName: req.fileName,
      mimeType: req.mimeType,
      sizeBytes: req.sizeBytes,
      isVector,
      supportsBackgroundRemoval: !isVector,
      warnings,
    };
  }
}

export const uploadService = new UploadService();
