import { BasePricingCatalogResponse, TentSizeId } from '@configurator/shared';

/**
 * Server-side pricing dataset (illustrative commercial pricing rules;
 * not official reference-company pricing). Kept strictly on the backend
 * so UI components never hard-code final prices.
 */
export const PRICING_CATALOG: BasePricingCatalogResponse = {
  currency: 'USD',
  disclaimer:
    'Illustrative dynamic pricing rules managed on the backend pricing service (replaceable with live ERP/Shopify price books).',
  sizes: {
    '5x5': {
      canopyWithFrame: 549,
      canopyOnlyDelta: -210,
      backWallHalf: 85,
      backWallFull: 135,
      sideWallPairHalf: 150,
      sideWallPairFull: 240,
      frontWallHalf: 85,
      frontWallFull: 135,
    },
    '6.5x6.5': {
      canopyWithFrame: 649,
      canopyOnlyDelta: -245,
      backWallHalf: 100,
      backWallFull: 155,
      sideWallPairHalf: 180,
      sideWallPairFull: 280,
      frontWallHalf: 100,
      frontWallFull: 155,
    },
    '8x8': {
      canopyWithFrame: 749,
      canopyOnlyDelta: -275,
      backWallHalf: 115,
      backWallFull: 175,
      sideWallPairHalf: 210,
      sideWallPairFull: 320,
      frontWallHalf: 115,
      frontWallFull: 175,
    },
    '10x10': {
      canopyWithFrame: 849,
      canopyOnlyDelta: -300,
      backWallHalf: 130,
      backWallFull: 196,
      sideWallPairHalf: 250,
      sideWallPairFull: 390,
      frontWallHalf: 130,
      frontWallFull: 195,
    },
    '10x15': {
      canopyWithFrame: 1149,
      canopyOnlyDelta: -410,
      backWallHalf: 165,
      backWallFull: 245,
      sideWallPairHalf: 280,
      sideWallPairFull: 430,
      frontWallHalf: 165,
      frontWallFull: 245,
    },
    '10x20': {
      canopyWithFrame: 1449,
      canopyOnlyDelta: -520,
      backWallHalf: 195,
      backWallFull: 295,
      sideWallPairHalf: 310,
      sideWallPairFull: 480,
      frontWallHalf: 195,
      frontWallFull: 295,
    },
    '13x13': {
      canopyWithFrame: 1649,
      canopyOnlyDelta: -620,
      backWallHalf: 185,
      backWallFull: 275,
      sideWallPairHalf: 330,
      sideWallPairFull: 510,
      frontWallHalf: 185,
      frontWallFull: 275,
    },
    '20x20': {
      canopyWithFrame: 2799,
      canopyOnlyDelta: -1150,
      backWallHalf: 260,
      backWallFull: 390,
      sideWallPairHalf: 460,
      sideWallPairFull: 710,
      frontWallHalf: 260,
      frontWallFull: 390,
    },
  },
  quantityTiers: [
    { minQty: 2, discountPercent: 5, label: '2–4 Units (5% Multi-Tent Discount)' },
    { minQty: 5, discountPercent: 10, label: '5–9 Units (10% Fleet Discount)' },
    { minQty: 10, discountPercent: 15, label: '10+ Units (15% Volume Discount)' },
  ],
  brandingFees: {
    logoArtworkSetup: 45,
    customTextPerSurface: 15,
    extraSurfaceDesign: 25,
    doubleSidedWallMultiplier: 1.45,
  },
};

export const SHOPIFY_VARIANT_MAP: Record<TentSizeId, { skuPrefix: string; baseVariantId: string }> = {
  '5x5': { skuPrefix: 'CANOPY-0505', baseVariantId: 'gid://shopify/ProductVariant/401001' },
  '6.5x6.5': { skuPrefix: 'CANOPY-0606', baseVariantId: 'gid://shopify/ProductVariant/401002' },
  '8x8': { skuPrefix: 'CANOPY-0808', baseVariantId: 'gid://shopify/ProductVariant/401003' },
  '10x10': { skuPrefix: 'CANOPY-1010', baseVariantId: 'gid://shopify/ProductVariant/401004' },
  '10x15': { skuPrefix: 'CANOPY-1015', baseVariantId: 'gid://shopify/ProductVariant/401005' },
  '10x20': { skuPrefix: 'CANOPY-1020', baseVariantId: 'gid://shopify/ProductVariant/401006' },
  '13x13': { skuPrefix: 'CANOPY-1313', baseVariantId: 'gid://shopify/ProductVariant/401007' },
  '20x20': { skuPrefix: 'CANOPY-2020', baseVariantId: 'gid://shopify/ProductVariant/401008' },
};
