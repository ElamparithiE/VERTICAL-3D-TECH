import { z } from 'zod';

export const surfaceIdSchema = z.enum([
  'roof',
  'front',
  'back',
  'left',
  'right',
  'backWall',
  'leftWall',
  'rightWall',
  'frontWall',
]);

export const tentSizeIdSchema = z.enum([
  '5x5',
  '6.5x6.5',
  '8x8',
  '10x10',
  '10x15',
  '10x20',
  '13x13',
  '20x20',
]);

export const setupTypeIdSchema = z.enum(['canopy-frame', 'canopy-only']);
export const wallOptionIdSchema = z.enum(['none', 'half', 'full']);
export const wallPrintTypeSchema = z.enum(['single-sided', 'double-sided']);
export const designStyleIdSchema = z.enum(['classic', 'logo', 'team', 'roof', 'wordmark', 'custom']);
export const styleVariantIdSchema = z.enum(['A', 'B', 'C', 'D']);

const hexColorRegex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export const baseDesignElementSchema = z.object({
  id: z.string().min(1),
  surfaceId: surfaceIdSchema,
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0.01).max(1.5),
  height: z.number().min(0.01).max(1.5),
  rotation: z.number().min(-360).max(360),
  opacity: z.number().min(0).max(1),
  visible: z.boolean(),
  zIndex: z.number().int().min(0),
});

export const textDesignElementSchema = baseDesignElementSchema.extend({
  type: z.literal('text'),
  text: z.string().max(36),
  fontFamily: z.string().min(1),
  fontSize: z.number().min(0.04).max(1),
  fontWeight: z.enum(['500', '600', '700', '800']),
  color: z.string().regex(hexColorRegex),
  align: z.enum(['left', 'center', 'right']),
});

export const imageDesignElementSchema = baseDesignElementSchema.extend({
  type: z.literal('image'),
  name: z.string().min(1),
  src: z.string().min(1),
  originalSrc: z.string().min(1),
  mimeType: z.string().min(1),
  removeBackground: z.boolean(),
  aspectRatio: z.number().positive(),
  detectedColors: z.array(z.string()),
});

export const designElementSchema = z.discriminatedUnion('type', [
  textDesignElementSchema,
  imageDesignElementSchema,
]);

export const uploadedLogoAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().nonnegative(),
  src: z.string().min(1),
  originalSrc: z.string().min(1),
  removeBackground: z.boolean(),
  isVector: z.boolean(),
  detectedColors: z.array(z.string()),
  widthPx: z.number().nonnegative(),
  heightPx: z.number().nonnegative(),
});

export const priceBreakdownItemSchema = z.object({
  code: z.string(),
  label: z.string(),
  category: z.enum(['base', 'setup', 'walls', 'branding', 'discount']),
  unitAmount: z.number(),
  totalAmount: z.number(),
});

export const pricingResultSchema = z.object({
  currency: z.literal('USD'),
  basePrice: z.number(),
  optionsPrice: z.number(),
  brandingPrice: z.number(),
  quantity: z.number().int().min(1),
  unitPrice: z.number(),
  subtotal: z.number(),
  discount: z.number(),
  discountPercent: z.number(),
  total: z.number(),
  breakdown: z.array(priceBreakdownItemSchema),
  calculatedAt: z.string(),
});

export const configurationDataSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  productType: z.string().min(1),
  version: z.number().int().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  size: tentSizeIdSchema,
  setupType: setupTypeIdSchema,
  walls: z.object({
    back: wallOptionIdSchema,
    sidesMode: z.enum(['uniform', 'independent']),
    leftSide: wallOptionIdSchema,
    rightSide: wallOptionIdSchema,
    front: wallOptionIdSchema,
    printType: wallPrintTypeSchema,
  }),
  quantity: z.number().int().min(1).max(500),
  colors: z.object({
    primary: z.string().regex(hexColorRegex),
    secondary: z.string().regex(hexColorRegex),
  }),
  branding: z.object({
    style: designStyleIdSchema,
    variant: styleVariantIdSchema,
    text: z.string().max(36),
    logo: uploadedLogoAssetSchema.nullable(),
    customNotes: z.string().max(1000),
  }),
  surfaces: z.object({
    roof: z.array(designElementSchema),
    front: z.array(designElementSchema),
    back: z.array(designElementSchema),
    left: z.array(designElementSchema),
    right: z.array(designElementSchema),
    backWall: z.array(designElementSchema),
    leftWall: z.array(designElementSchema),
    rightWall: z.array(designElementSchema),
    frontWall: z.array(designElementSchema),
  }),
  pricing: pricingResultSchema,
});
