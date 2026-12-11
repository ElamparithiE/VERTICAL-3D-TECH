import {
  DesignStyleId,
  SetupTypeId,
  StyleVariantId,
  SurfaceId,
  TentSizeId,
  WallOptionId,
  WallPrintType,
} from './product';
import { PricingResult } from './pricing';

export type TextAlignOption = 'left' | 'center' | 'right';
export type FontWeightOption = '500' | '600' | '700' | '800';

export interface BaseDesignElement {
  id: string;
  surfaceId: SurfaceId;
  /** Normalized center X (0..1) relative to surface width */
  x: number;
  /** Normalized center Y (0..1) relative to surface height */
  y: number;
  /** Normalized width (0..1) relative to surface width */
  width: number;
  /** Normalized height (0..1) relative to surface height */
  height: number;
  /** Rotation in degrees (-180..180 or 0..360) */
  rotation: number;
  opacity: number;
  visible: boolean;
  zIndex: number;
}

export interface TextDesignElement extends BaseDesignElement {
  type: 'text';
  text: string;
  fontFamily: string;
  /** Relative font scale (normalized % of surface height, e.g. 0.28) */
  fontSize: number;
  fontWeight: FontWeightOption;
  color: string;
  align: TextAlignOption;
}

export interface ImageDesignElement extends BaseDesignElement {
  type: 'image';
  name: string;
  src: string;
  originalSrc: string;
  mimeType: string;
  removeBackground: boolean;
  aspectRatio: number;
  detectedColors: string[];
}

export type DesignElement = TextDesignElement | ImageDesignElement;

export interface UploadedLogoAsset {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  src: string;
  originalSrc: string;
  removeBackground: boolean;
  isVector: boolean;
  detectedColors: string[];
  widthPx: number;
  heightPx: number;
}

export interface WallConfiguration {
  back: WallOptionId;
  sidesMode: 'uniform' | 'independent';
  leftSide: WallOptionId;
  rightSide: WallOptionId;
  front: WallOptionId;
  printType: WallPrintType;
}

export interface BrandingConfiguration {
  style: DesignStyleId;
  variant: StyleVariantId;
  text: string;
  logo: UploadedLogoAsset | null;
  customNotes: string;
}

export interface ConfigurationData {
  id: string;
  productId: string;
  productType: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  size: TentSizeId;
  setupType: SetupTypeId;
  walls: WallConfiguration;
  quantity: number;
  colors: {
    primary: string;
    secondary: string;
  };
  branding: BrandingConfiguration;
  surfaces: Record<SurfaceId, DesignElement[]>;
  pricing: PricingResult;
}
