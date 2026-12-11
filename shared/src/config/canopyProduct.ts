import { ModelMappingSpec, ProductDefinition, SurfaceDefinition, TentSizeId } from '../types/product';

export const CANOPY_SURFACES: SurfaceDefinition[] = [
  {
    id: 'front',
    label: 'Front Valance & Slope',
    shortLabel: 'Front',
    category: 'canopy',
    aspectRatio: 4.5,
    recommendedWidthPx: 900,
    recommendedHeightPx: 200,
    cameraView: 'front',
  },
  {
    id: 'back',
    label: 'Back Valance & Slope',
    shortLabel: 'Back',
    category: 'canopy',
    aspectRatio: 4.5,
    recommendedWidthPx: 900,
    recommendedHeightPx: 200,
    cameraView: 'back',
  },
  {
    id: 'left',
    label: 'Left Side Valance & Slope',
    shortLabel: 'Left',
    category: 'canopy',
    aspectRatio: 4.5,
    recommendedWidthPx: 900,
    recommendedHeightPx: 200,
    cameraView: 'left',
  },
  {
    id: 'right',
    label: 'Right Side Valance & Slope',
    shortLabel: 'Right',
    category: 'canopy',
    aspectRatio: 4.5,
    recommendedWidthPx: 900,
    recommendedHeightPx: 200,
    cameraView: 'side',
  },
  {
    id: 'roof',
    label: 'Canopy Top / Roof Peak',
    shortLabel: 'Roof Top',
    category: 'canopy',
    aspectRatio: 1.0,
    recommendedWidthPx: 720,
    recommendedHeightPx: 720,
    cameraView: 'top',
  },
  {
    id: 'backWall',
    label: 'Back Wall Panel',
    shortLabel: 'Back Wall',
    category: 'wall',
    aspectRatio: 1.45,
    recommendedWidthPx: 870,
    recommendedHeightPx: 600,
    cameraView: 'back',
  },
  {
    id: 'leftWall',
    label: 'Left Side Wall Panel',
    shortLabel: 'Left Wall',
    category: 'wall',
    aspectRatio: 1.45,
    recommendedWidthPx: 870,
    recommendedHeightPx: 600,
    cameraView: 'left',
  },
  {
    id: 'rightWall',
    label: 'Right Side Wall Panel',
    shortLabel: 'Right Wall',
    category: 'wall',
    aspectRatio: 1.45,
    recommendedWidthPx: 870,
    recommendedHeightPx: 600,
    cameraView: 'side',
  },
  {
    id: 'frontWall',
    label: 'Front Wall Panel',
    shortLabel: 'Front Wall',
    category: 'wall',
    aspectRatio: 1.45,
    recommendedWidthPx: 870,
    recommendedHeightPx: 600,
    cameraView: 'front',
  },
];

export const CANOPY_PRODUCT_DEFINITION: ProductDefinition = {
  id: 'custom-canopy-tent',
  type: 'canopy',
  name: 'Custom Printed Canopy Tent',
  tagline: 'Commercial-grade dye-sublimated canopy with heavy-duty hex aluminum frame',
  includedItems: [
    'Custom Dye-Sublimated Canopy Top',
    '40mm Hex Aluminum Frame (when selected)',
    'Wheeled Heavy-Duty Roller Bag',
    'Ropes & Anchor Stakes Kit',
    'Free Digital Artwork Proof Prior to Production',
  ],
  defaultSize: '10x10',
  defaultColors: {
    primary: '#F1B241',
    secondary: '#FFFFFF',
  },
  sizes: [
    {
      sizeId: '5x5',
      label: "5' × 5'",
      widthFt: 5,
      depthFt: 5,
      peakHeightFt: 7.0,
      modelUrl: '/models/Tent_5_5.glb',
      sourceAssetName: 'Tent_5_5.glb',
      mappingMode: 'exact',
      adaptationNotes: 'Exact supplied 5×5 GLB asset rendered at 1:1 true scale.',
    },
    {
      sizeId: '6.5x6.5',
      label: "6.5' × 6.5'",
      widthFt: 6.5,
      depthFt: 6.5,
      peakHeightFt: 8.5,
      modelUrl: '/models/Tent_6.5_6.5.glb',
      sourceAssetName: 'Tent_6.5_6.5.glb',
      mappingMode: 'exact',
      adaptationNotes:
        'Exact supplied 6.5×6.5 GLB asset (original filename "Tent 6.5_6.5.glb"), scaled proportionally to 6.5 ft.',
    },
    {
      sizeId: '8x8',
      label: "8' × 8'",
      widthFt: 8,
      depthFt: 8,
      peakHeightFt: 8.8,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'exact',
      adaptationNotes: 'Exact supplied 8×8 GLB asset rendered at true 8 ft footprint.',
    },
    {
      sizeId: '10x10',
      label: "10' × 10'",
      widthFt: 10,
      depthFt: 10,
      peakHeightFt: 10.5,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'proportional-adapted',
      adaptationNotes:
        'Adapted from Tent_8_8.glb (no dedicated 10×10 GLB supplied) using proportional X/Z 1.25× scaling and realistic eave height.',
    },
    {
      sizeId: '10x15',
      label: "10' × 15'",
      widthFt: 15,
      depthFt: 10,
      peakHeightFt: 10.8,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'rectangular-adapted',
      adaptationNotes:
        'Adapted from Tent_8_8.glb using rectangular 1.875× width / 1.25× depth scaling (single-peak canopy approximation).',
    },
    {
      sizeId: '10x20',
      label: "10' × 20'",
      widthFt: 20,
      depthFt: 10,
      peakHeightFt: 11.0,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'rectangular-adapted',
      adaptationNotes:
        'Adapted from Tent_8_8.glb using rectangular 2.5× width / 1.25× depth scaling (dual-bay footprint approximated via single GLB peak).',
    },
    {
      sizeId: '13x13',
      label: "13' × 13'",
      widthFt: 13,
      depthFt: 13,
      peakHeightFt: 11.2,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'proportional-adapted',
      adaptationNotes:
        'Adapted from Tent_8_8.glb using proportional 1.625× X/Z scaling.',
    },
    {
      sizeId: '20x20',
      label: "20' × 20'",
      widthFt: 20,
      depthFt: 20,
      peakHeightFt: 12.5,
      modelUrl: '/models/Tent_8_8.glb',
      sourceAssetName: 'Tent_8_8.glb',
      mappingMode: 'proportional-adapted',
      adaptationNotes:
        'Adapted from Tent_8_8.glb using proportional 2.5× X/Z scaling.',
    },
  ],
  setupTypes: [
    {
      id: 'canopy-frame',
      label: 'Canopy + Frame',
      description: 'Complete printed top + commercial 40mm hex aluminum frame + roller bag',
    },
    {
      id: 'canopy-only',
      label: 'Canopy Only',
      description: 'Replacement custom printed canopy top only (frame omitted in 3D view)',
    },
  ],
  wallOptions: {
    back: [
      { id: 'none', label: 'No Back Wall' },
      { id: 'half', label: 'Half Back Wall' },
      { id: 'full', label: 'Full Back Wall' },
    ],
    side: [
      { id: 'none', label: 'No Side Walls' },
      { id: 'half', label: 'Half Side Walls' },
      { id: 'full', label: 'Full Side Walls' },
    ],
    front: [
      { id: 'none', label: 'No Front Wall' },
      { id: 'half', label: 'Half Front Wall' },
      { id: 'full', label: 'Full Front Wall' },
    ],
  },
  surfaces: CANOPY_SURFACES,
  designStyles: [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Clean valance text & centered emblem on solid or two-tone canopy',
      variants: [
        { id: 'A', label: 'A · Main Color Base', description: 'Primary canopy with crisp secondary text' },
        { id: 'B', label: 'B · Accent Color Base', description: 'Secondary canopy with primary valance band' },
        { id: 'C', label: 'C · Alternating Panels', description: 'Alternating primary & secondary roof triangles' },
        { id: 'D', label: 'D · Matched Valance Band', description: 'Contrasting valance trim strip' },
      ],
    },
    {
      id: 'logo',
      name: 'Logo',
      description: 'Bold logo focus across peak slopes and valances',
      variants: [
        { id: 'A', label: 'A · Main Color Base', description: 'Primary canopy featuring centered logo' },
        { id: 'B', label: 'B · Accent Color Base', description: 'Secondary canopy featuring centered logo' },
        { id: 'C', label: 'C · Alternating Panels', description: 'Dual-tone roof triangles with corner marks' },
        { id: 'D', label: 'D · Matched Band', description: 'Matched valance frame around logo' },
      ],
    },
    {
      id: 'team',
      name: 'Team Colors',
      description: 'High-impact athletic color blocking & diagonal roof panels',
      variants: [
        { id: 'A', label: 'A · Main Color Canopy', description: 'Primary roof with bold secondary stripes' },
        { id: 'B', label: 'B · Accent Color Canopy', description: 'Secondary roof with primary athletic trim' },
        { id: 'C', label: 'C · Split Diagonal', description: 'Alternating primary/secondary quadrants' },
        { id: 'D', label: 'D · Championship Band', description: 'Double-stripe valance accent' },
      ],
    },
    {
      id: 'roof',
      name: 'Roof',
      description: 'Full-bleed overhead peak branding visible from afar',
      variants: [
        { id: 'A', label: 'A · Crown Emblem', description: 'Oversized roof peak text & logo' },
        { id: 'B', label: 'B · Contrast Peak', description: 'Contrasting roof slope with clean valances' },
        { id: 'C', label: 'C · Radial Panels', description: 'Alternating triangular roof segments' },
        { id: 'D', label: 'D · Framed Canopy', description: 'Bordered peak with matched valance' },
      ],
    },
    {
      id: 'wordmark',
      name: 'Wordmark',
      description: 'Typography-forward valance & roof slope layout',
      variants: [
        { id: 'A', label: 'A · Main Color Base', description: 'Bold uppercase wordmark on primary base' },
        { id: 'B', label: 'B · Accent Color Base', description: 'Bold uppercase wordmark on secondary base' },
        { id: 'C', label: 'C · Alternating Panels', description: 'Two-tone roof with centered wordmark' },
        { id: 'D', label: 'D · Matched Band', description: 'High-contrast valance bar with stacked text' },
      ],
    },
    {
      id: 'custom',
      name: 'Custom',
      description: 'Full freeform 2D canvas control over every panel and wall',
      variants: [
        { id: 'A', label: 'A · Freeform Studio', description: 'Manual control of all elements & layers' },
        { id: 'B', label: 'B · Accent Base', description: 'Freeform layout on secondary fabric base' },
        { id: 'C', label: 'C · Two-Tone Base', description: 'Freeform layout on alternating panels' },
        { id: 'D', label: 'D · Banded Base', description: 'Freeform layout with contrast valance strip' },
      ],
    },
  ],
};

export const PRODUCT_CATALOG: ProductDefinition[] = [CANOPY_PRODUCT_DEFINITION];

export function getProductById(productId: string): ProductDefinition | undefined {
  return PRODUCT_CATALOG.find((p) => p.id === productId);
}

export function getSizeSpec(sizeId: TentSizeId, product = CANOPY_PRODUCT_DEFINITION): ModelMappingSpec {
  const found = product.sizes.find((s) => s.sizeId === sizeId);
  return found ?? product.sizes[3];
}
