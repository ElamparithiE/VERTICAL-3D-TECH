import { z } from 'zod';
import {
  designStyleIdSchema,
  setupTypeIdSchema,
  tentSizeIdSchema,
  wallOptionIdSchema,
  wallPrintTypeSchema,
} from './configSchema';

export const pricingRequestSchema = z.object({
  productId: z.string().min(1),
  size: tentSizeIdSchema,
  setupType: setupTypeIdSchema,
  walls: z.object({
    back: wallOptionIdSchema,
    leftSide: wallOptionIdSchema,
    rightSide: wallOptionIdSchema,
    front: wallOptionIdSchema,
    printType: wallPrintTypeSchema,
  }),
  quantity: z.number().int().min(1).max(500),
  customization: z.object({
    style: designStyleIdSchema,
    hasText: z.boolean(),
    hasLogo: z.boolean(),
    customizedSurfaceCount: z.number().int().min(0).max(20),
    customNotesPresent: z.boolean(),
  }),
});

export const quoteSubmissionSchema = z.object({
  configurationId: z.string().min(1),
  customerName: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  organization: z.string().trim().max(120).optional().or(z.literal('')),
  eventDate: z.string().trim().max(40).optional().or(z.literal('')),
  designNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  configuration: z.any(),
  previewImageDataUrl: z.string().optional(),
});

export const shopifyCartAddSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  variantTitle: z.string().min(1),
  quantity: z.number().int().min(1).max(500),
  unitPrice: z.number().nonnegative(),
  totalPrice: z.number().nonnegative(),
  currency: z.literal('USD'),
  configurationId: z.string().min(1),
  configuration: z.any(),
  designReference: z.string().min(1),
  previewImageDataUrl: z.string().optional(),
});

export const shopifyCheckoutSchema = z.object({
  cartId: z.string().optional(),
  customerEmail: z.string().email().optional(),
});

export const uploadValidationSchema = z.object({
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().nonnegative(),
  widthPx: z.number().positive().optional(),
  heightPx: z.number().positive().optional(),
});
