import {
  BasePricingCatalogResponse,
  PriceBreakdownItem,
  PricingRequest,
  PricingResult,
} from '@configurator/shared';
import { PRICING_CATALOG } from '../config/pricingRules';

/**
 * Contract for any dynamic pricing engine (local rules, ERP, or Shopify price lists).
 * Swap `MockPricingService` with a live HTTP/ERP adapter without touching controllers or UI.
 */
export interface PricingProvider {
  getBaseCatalog(): BasePricingCatalogResponse;
  calculate(req: PricingRequest): PricingResult;
}

export class PricingService implements PricingProvider {
  getBaseCatalog(): BasePricingCatalogResponse {
    return PRICING_CATALOG;
  }

  calculate(req: PricingRequest): PricingResult {
    const sizePrices = PRICING_CATALOG.sizes[req.size];
    const quantity = Math.max(1, req.quantity);
    const breakdown: PriceBreakdownItem[] = [];

    const basePrice = sizePrices.canopyWithFrame;
    breakdown.push({
      code: `BASE_${req.size.toUpperCase()}`,
      label: `${req.size.replace('x', "' × ")}' Canopy + Frame Base`,
      category: 'base',
      unitAmount: basePrice,
      totalAmount: basePrice * quantity,
    });

    let optionsPrice = 0;

    if (req.setupType === 'canopy-only') {
      optionsPrice += sizePrices.canopyOnlyDelta;
      breakdown.push({
        code: 'SETUP_CANOPY_ONLY',
        label: 'Canopy Only (No Frame Credit)',
        category: 'setup',
        unitAmount: sizePrices.canopyOnlyDelta,
        totalAmount: sizePrices.canopyOnlyDelta * quantity,
      });
    }

    const printMult =
      req.walls.printType === 'double-sided'
        ? PRICING_CATALOG.brandingFees.doubleSidedWallMultiplier
        : 1;

    if (req.walls.back !== 'none') {
      const raw = req.walls.back === 'half' ? sizePrices.backWallHalf : sizePrices.backWallFull;
      const amt = Math.round(raw * printMult);
      optionsPrice += amt;
      breakdown.push({
        code: `BACK_WALL_${req.walls.back.toUpperCase()}`,
        label: `${req.walls.back === 'half' ? 'Half' : 'Full'} Back Wall (${req.walls.printType})`,
        category: 'walls',
        unitAmount: amt,
        totalAmount: amt * quantity,
      });
    }

    // Side walls priced per side (half of the pair price each) so independent left/right works accurately
    const singleSideHalf = Math.round(sizePrices.sideWallPairHalf / 2);
    const singleSideFull = Math.round(sizePrices.sideWallPairFull / 2);

    if (req.walls.leftSide !== 'none') {
      const raw = req.walls.leftSide === 'half' ? singleSideHalf : singleSideFull;
      const amt = Math.round(raw * printMult);
      optionsPrice += amt;
      breakdown.push({
        code: `LEFT_WALL_${req.walls.leftSide.toUpperCase()}`,
        label: `Left ${req.walls.leftSide === 'half' ? 'Half' : 'Full'} Side Wall (${req.walls.printType})`,
        category: 'walls',
        unitAmount: amt,
        totalAmount: amt * quantity,
      });
    }

    if (req.walls.rightSide !== 'none') {
      const raw = req.walls.rightSide === 'half' ? singleSideHalf : singleSideFull;
      const amt = Math.round(raw * printMult);
      optionsPrice += amt;
      breakdown.push({
        code: `RIGHT_WALL_${req.walls.rightSide.toUpperCase()}`,
        label: `Right ${req.walls.rightSide === 'half' ? 'Half' : 'Full'} Side Wall (${req.walls.printType})`,
        category: 'walls',
        unitAmount: amt,
        totalAmount: amt * quantity,
      });
    }

    if (req.walls.front !== 'none') {
      const raw = req.walls.front === 'half' ? sizePrices.frontWallHalf : sizePrices.frontWallFull;
      const amt = Math.round(raw * printMult);
      optionsPrice += amt;
      breakdown.push({
        code: `FRONT_WALL_${req.walls.front.toUpperCase()}`,
        label: `${req.walls.front === 'half' ? 'Half' : 'Full'} Front Wall (${req.walls.printType})`,
        category: 'walls',
        unitAmount: amt,
        totalAmount: amt * quantity,
      });
    }

    let brandingPrice = 0;

    if (req.customization.hasLogo) {
      const fee = PRICING_CATALOG.brandingFees.logoArtworkSetup;
      brandingPrice += fee;
      breakdown.push({
        code: 'BRAND_LOGO_SETUP',
        label: 'Custom Logo Print Calibration',
        category: 'branding',
        unitAmount: fee,
        totalAmount: fee * quantity,
      });
    }

    if (req.customization.hasText) {
      const fee = PRICING_CATALOG.brandingFees.customTextPerSurface;
      brandingPrice += fee;
      breakdown.push({
        code: 'BRAND_TEXT_PRINT',
        label: 'Custom Canopy Typography Print',
        category: 'branding',
        unitAmount: fee,
        totalAmount: fee * quantity,
      });
    }

    // Extra independent customized surfaces beyond the primary front/roof pair
    const extraSurfaces = Math.max(0, req.customization.customizedSurfaceCount - 2);
    if (extraSurfaces > 0) {
      const fee = extraSurfaces * PRICING_CATALOG.brandingFees.extraSurfaceDesign;
      brandingPrice += fee;
      breakdown.push({
        code: 'BRAND_MULTI_SURFACE',
        label: `Additional Customized Panels (${extraSurfaces} extra)`,
        category: 'branding',
        unitAmount: fee,
        totalAmount: fee * quantity,
      });
    }

    const unitPrice = Math.max(0, basePrice + optionsPrice + brandingPrice);
    const subtotal = unitPrice * quantity;

    let discountPercent = 0;
    for (const tier of PRICING_CATALOG.quantityTiers) {
      if (quantity >= tier.minQty) {
        discountPercent = tier.discountPercent;
      }
    }

    const discount = Math.round((subtotal * discountPercent) / 100);
    if (discount > 0) {
      breakdown.push({
        code: `QTY_DISCOUNT_${discountPercent}`,
        label: `Quantity Discount (${discountPercent}% off ${quantity} units)`,
        category: 'discount',
        unitAmount: -Math.round(discount / quantity),
        totalAmount: -discount,
      });
    }

    const total = Math.max(0, subtotal - discount);

    return {
      currency: 'USD',
      basePrice,
      optionsPrice,
      brandingPrice,
      quantity,
      unitPrice,
      subtotal,
      discount,
      discountPercent,
      total,
      breakdown,
      calculatedAt: new Date().toISOString(),
    };
  }
}

export const pricingService = new PricingService();
