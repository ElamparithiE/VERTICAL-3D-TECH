export type SurfaceId =
  | 'roof'
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'backWall'
  | 'leftWall'
  | 'rightWall'
  | 'frontWall';

export type TentSizeId =
  | '5x5'
  | '6.5x6.5'
  | '8x8'
  | '10x10'
  | '10x15'
  | '10x20'
  | '13x13'
  | '20x20';

export type SetupTypeId = 'canopy-frame' | 'canopy-only';

export type WallOptionId = 'none' | 'half' | 'full';

export type WallPrintType = 'single-sided' | 'double-sided';

export type DesignStyleId = 'classic' | 'logo' | 'team' | 'roof' | 'wordmark' | 'custom';

export type StyleVariantId = 'A' | 'B' | 'C' | 'D';

export interface ModelMappingSpec {
  sizeId: TentSizeId;
  label: string;
  /** Real-world dimensions in feet */
  widthFt: number;
  depthFt: number;
  peakHeightFt: number;
  /** Path under /models in frontend public folder */
  modelUrl: string;
  sourceAssetName: 'Tent_5_5.glb' | 'Tent_6.5_6.5.glb' | 'Tent_8_8.glb';
  mappingMode: 'exact' | 'proportional-adapted' | 'rectangular-adapted';
  adaptationNotes: string;
}

export interface SurfaceDefinition {
  id: SurfaceId;
  label: string;
  shortLabel: string;
  category: 'canopy' | 'wall';
  aspectRatio: number;
  recommendedWidthPx: number;
  recommendedHeightPx: number;
  cameraView: 'front' | 'side' | 'top' | 'back' | 'left';
}

export interface DesignStyleDefinition {
  id: DesignStyleId;
  name: string;
  description: string;
  variants: {
    id: StyleVariantId;
    label: string;
    description: string;
  }[];
}

export interface ProductOptionItem<T extends string = string> {
  id: T;
  label: string;
  description?: string;
}

export interface ProductDefinition {
  id: string;
  type: 'canopy' | string;
  name: string;
  tagline: string;
  includedItems: string[];
  sizes: ModelMappingSpec[];
  setupTypes: ProductOptionItem<SetupTypeId>[];
  wallOptions: {
    back: ProductOptionItem<WallOptionId>[];
    side: ProductOptionItem<WallOptionId>[];
    front: ProductOptionItem<WallOptionId>[];
  };
  surfaces: SurfaceDefinition[];
  designStyles: DesignStyleDefinition[];
  defaultSize: TentSizeId;
  defaultColors: {
    primary: string;
    secondary: string;
  };
}
