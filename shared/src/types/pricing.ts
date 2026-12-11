import {
  DesignStyleId,
  SetupTypeId,
  TentSizeId,
  WallOptionId,
  WallPrintType,
} from './product';

export interface PricingRequest {
  productId: string;
  size: TentSizeId;
  setupType: SetupTypeId;
  walls: {
    back: WallOptionId;
    leftSide: WallOptionId;
    rightSide: WallOptionId;
    front: WallOptionId;
    printType: WallPrintType;
  };
  quantity: number;
  customization: {
    style: DesignStyleId;
    hasText: boolean;
    hasLogo: boolean;
    customizedSurfaceCount: number;
    customNotesPresent: boolean;
  };
}

export interface PriceBreakdownItem {
  code: string;
  label: string;
  category: 'base' | 'setup' | 'walls' | 'branding' | 'discount';
  unitAmount: number;
  totalAmount: number;
}

export interface PricingResult {
  currency: 'USD';
  basePrice: number;
  optionsPrice: number;
  brandingPrice: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  breakdown: PriceBreakdownItem[];
  calculatedAt: string;
}

export interface BasePricingCatalogResponse {
  currency: 'USD';
  disclaimer: string;
  sizes: Record<
    TentSizeId,
    {
      canopyWithFrame: number;
      canopyOnlyDelta: number;
      backWallHalf: number;
      backWallFull: number;
      sideWallPairHalf: number;
      sideWallPairFull: number;
      frontWallHalf: number;
      frontWallFull: number;
    }
  >;
  quantityTiers: { minQty: number; discountPercent: number; label: string }[];
  brandingFees: {
    logoArtworkSetup: number;
    customTextPerSurface: number;
    extraSurfaceDesign: number;
    doubleSidedWallMultiplier: number;
  };
}
