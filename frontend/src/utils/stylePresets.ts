import {
  ConfigurationData,
  DesignElement,
  DesignStyleId,
  ImageDesignElement,
  StyleVariantId,
  SurfaceId,
  TextDesignElement,
  UploadedLogoAsset,
} from '@configurator/shared';
import { getContrastTextColor } from './colorUtils';

export function createEmptySurfaces(): Record<SurfaceId, DesignElement[]> {
  return {
    roof: [],
    front: [],
    back: [],
    left: [],
    right: [],
    backWall: [],
    leftWall: [],
    rightWall: [],
    frontWall: [],
  };
}

export function createConfigId(): string {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `CFG-${random}`;
}

export function createDefaultConfiguration(): ConfigurationData {
  const now = new Date().toISOString();
  const primary = '#F1B241';
  const secondary = '#FFFFFF';
  const text = 'ELAMPARITHI';
  const surfaces = buildPresetSurfaces({
    style: 'classic',
    variant: 'A',
    primary,
    secondary,
    text,
    logo: null,
  });

  return {
    id: createConfigId(),
    productId: 'custom-canopy-tent',
    productType: 'canopy',
    version: 1,
    createdAt: now,
    updatedAt: now,
    size: '10x10',
    setupType: 'canopy-frame',
    walls: {
      back: 'none',
      sidesMode: 'uniform',
      leftSide: 'none',
      rightSide: 'none',
      front: 'none',
      printType: 'single-sided',
    },
    quantity: 1,
    colors: {
      primary,
      secondary,
    },
    branding: {
      style: 'classic',
      variant: 'A',
      text,
      logo: null,
      customNotes: '',
    },
    surfaces,
    pricing: {
      currency: 'USD',
      basePrice: 849,
      optionsPrice: 0,
      brandingPrice: 15,
      quantity: 1,
      unitPrice: 864,
      subtotal: 864,
      discount: 0,
      discountPercent: 0,
      total: 864,
      breakdown: [],
      calculatedAt: now,
    },
  };
}

function makeTextEl(
  id: string,
  surfaceId: SurfaceId,
  text: string,
  color: string,
  opts: Partial<TextDesignElement> = {},
): TextDesignElement {
  return {
    id,
    type: 'text',
    surfaceId,
    text: text.slice(0, 36),
    x: 0.5,
    y: 0.5,
    width: 0.72,
    height: 0.48,
    rotation: 0,
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 0.34,
    fontWeight: '800',
    color,
    align: 'center',
    opacity: 1,
    visible: true,
    zIndex: 2,
    ...opts,
  };
}

function makeLogoEl(
  id: string,
  surfaceId: SurfaceId,
  logo: UploadedLogoAsset,
  opts: Partial<ImageDesignElement> = {},
): ImageDesignElement {
  const aspect = logo.heightPx > 0 ? logo.widthPx / logo.heightPx : 1;
  return {
    id,
    type: 'image',
    surfaceId,
    name: logo.name,
    src: logo.src,
    originalSrc: logo.originalSrc,
    mimeType: logo.mimeType,
    removeBackground: logo.removeBackground,
    aspectRatio: aspect,
    detectedColors: logo.detectedColors,
    x: 0.5,
    y: 0.5,
    width: 0.24,
    height: 0.52,
    rotation: 0,
    opacity: 1,
    visible: true,
    zIndex: 1,
    ...opts,
  };
}

export interface PresetBuilderInput {
  style: DesignStyleId;
  variant: StyleVariantId;
  primary: string;
  secondary: string;
  text: string;
  logo: UploadedLogoAsset | null;
}

/**
 * Resolves the surface fill color scheme based on the selected style + variant.
 */
export function resolveStyleColors(
  style: DesignStyleId,
  variant: StyleVariantId,
  primary: string,
  secondary: string,
): {
  roofMode: 'primary' | 'secondary' | 'alternating';
  valanceBg: string;
  valanceBandBg: string | null;
  textOnPrimary: string;
  textOnSecondary: string;
} {
  const roofMode =
    variant === 'B' ? 'secondary' : variant === 'C' ? 'alternating' : 'primary';

  const valanceBg =
    variant === 'B'
      ? primary
      : variant === 'D'
        ? secondary
        : style === 'team' && variant === 'A'
          ? secondary
          : primary;

  const valanceBandBg = variant === 'D' ? primary : style === 'team' ? secondary : null;

  return {
    roofMode,
    valanceBg,
    valanceBandBg,
    textOnPrimary: getContrastTextColor(primary),
    textOnSecondary: getContrastTextColor(secondary),
  };
}

/**
 * Generates structured 2D/3D surface elements for a preset design style.
 */
export function buildPresetSurfaces(input: PresetBuilderInput): Record<SurfaceId, DesignElement[]> {
  const surfaces = createEmptySurfaces();
  const { style, variant, primary, secondary, text, logo } = input;
  const trimmedText = text.trim().slice(0, 36);
  const scheme = resolveStyleColors(style, variant, primary, secondary);
  const valanceTextColor = getContrastTextColor(scheme.valanceBg);
  const roofTextColor =
    scheme.roofMode === 'secondary' ? scheme.textOnSecondary : scheme.textOnPrimary;

  const valanceSides: SurfaceId[] = ['front', 'back', 'left', 'right'];

  for (const side of valanceSides) {
    const els: DesignElement[] = [];
    if (logo && trimmedText) {
      if (style === 'logo') {
        els.push(makeLogoEl(`preset-logo-${side}`, side, logo, { x: 0.2, y: 0.5, width: 0.16, height: 0.72 }));
        els.push(makeTextEl(`preset-text-${side}`, side, trimmedText, valanceTextColor, { x: 0.58, y: 0.5, width: 0.62, fontSize: 0.34 }));
      } else {
        els.push(makeLogoEl(`preset-logo-${side}`, side, logo, { x: 0.17, y: 0.5, width: 0.14, height: 0.65 }));
        els.push(makeTextEl(`preset-text-${side}`, side, trimmedText, valanceTextColor, { x: 0.54, y: 0.5, width: 0.65, fontSize: 0.34 }));
      }
    } else if (logo) {
      els.push(makeLogoEl(`preset-logo-${side}`, side, logo, { x: 0.5, y: 0.5, width: 0.22, height: 0.75 }));
    } else if (trimmedText) {
      els.push(
        makeTextEl(`preset-text-${side}`, side, trimmedText, valanceTextColor, {
          x: 0.5,
          y: 0.5,
          width: 0.8,
          fontSize: style === 'wordmark' ? 0.42 : 0.36,
          fontFamily: style === 'wordmark' ? 'Oswald' : 'Plus Jakarta Sans',
        }),
      );
    }
    surfaces[side] = els;
  }

  // Roof elements
  if (style === 'roof' || style === 'wordmark' || style === 'logo' || style === 'team') {
    if (logo) {
      surfaces.roof.push(
        makeLogoEl('preset-logo-roof', 'roof', logo, {
          x: 0.5,
          y: trimmedText ? 0.36 : 0.5,
          width: style === 'logo' ? 0.36 : 0.26,
          height: style === 'logo' ? 0.36 : 0.26,
        }),
      );
    }
    if (trimmedText && (style === 'roof' || style === 'wordmark' || style === 'team')) {
      surfaces.roof.push(
        makeTextEl('preset-text-roof', 'roof', trimmedText, roofTextColor, {
          x: 0.5,
          y: logo ? 0.7 : 0.74,
          width: 0.58,
          height: 0.18,
          fontSize: 0.11,
          fontFamily: style === 'wordmark' ? 'Oswald' : 'Plus Jakarta Sans',
        }),
      );
    }
  } else if (logo) {
    surfaces.roof.push(
      makeLogoEl('preset-logo-roof', 'roof', logo, {
        x: 0.5,
        y: 0.74,
        width: 0.22,
        height: 0.22,
      }),
    );
  }

  // Wall panels default branding
  const wallSides: SurfaceId[] = ['backWall', 'leftWall', 'rightWall', 'frontWall'];
  for (const wall of wallSides) {
    const wallEls: DesignElement[] = [];
    if (logo) {
      wallEls.push(
        makeLogoEl(`preset-logo-${wall}`, wall, logo, {
          x: 0.5,
          y: trimmedText ? 0.4 : 0.5,
          width: 0.34,
          height: 0.34,
        }),
      );
    }
    if (trimmedText) {
      wallEls.push(
        makeTextEl(`preset-text-${wall}`, wall, trimmedText, scheme.textOnPrimary, {
          x: 0.5,
          y: logo ? 0.72 : 0.48,
          width: 0.76,
          height: 0.2,
          fontSize: 0.13,
        }),
      );
    }
    surfaces[wall] = wallEls;
  }

  return surfaces;
}
