import {
  ConfigurationData,
  DesignElement,
  ImageDesignElement,
  SurfaceId,
  TextDesignElement,
} from '@configurator/shared';
import { resolveStyleColors } from '../../utils/stylePresets';

/**
 * Exact UV layout coordinates derived from inspecting each supplied GLB file's
 * `fabric_Mat` TEXCOORD_0 attribute (`flipY = false` in glTF).
 */
export interface GlbUvProfile {
  roofMin: number;
  roofMax: number;
  valanceOuterMin: number;
  valanceOuterMax: number;
  valanceSpanMin: number;
  valanceSpanMax: number;
}

const UV_PROFILES: Record<string, GlbUvProfile> = {
  'Tent_5_5.glb': {
    roofMin: 0.135,
    roofMax: 0.865,
    valanceOuterMin: 0.032,
    valanceOuterMax: 0.968,
    valanceSpanMin: 0.265,
    valanceSpanMax: 0.735,
  },
  'Tent_6.5_6.5.glb': {
    roofMin: 0.11,
    roofMax: 0.89,
    valanceOuterMin: 0.025,
    valanceOuterMax: 0.985,
    valanceSpanMin: 0.27,
    valanceSpanMax: 0.73,
  },
  'Tent_8_8.glb': {
    roofMin: 0.115,
    roofMax: 0.885,
    valanceOuterMin: 0.025,
    valanceOuterMax: 0.975,
    valanceSpanMin: 0.215,
    valanceSpanMax: 0.785,
  },
};

const imageElementCache = new Map<string, Promise<HTMLImageElement>>();

export function getCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imageElementCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageElementCache.delete(src);
      reject(err);
    };
    img.src = src;
  });
  imageElementCache.set(src, promise);
  return promise;
}

async function preloadSurfaceImages(elements: DesignElement[]): Promise<Map<string, HTMLImageElement>> {
  const loaded = new Map<string, HTMLImageElement>();
  const imageEls = elements.filter((el): el is ImageDesignElement => el.type === 'image' && el.visible);
  await Promise.all(
    imageEls.map(async (el) => {
      try {
        const img = await getCachedImage(el.src);
        loaded.set(el.src, img);
      } catch {
        // Skip broken image gracefully
      }
    }),
  );
  return loaded;
}

/**
 * Draws normalized design elements (x:0..1, y:0..1, w:0..1, h:0..1, rotation:deg)
 * inside a target pixel rectangle (0, 0, boxW, boxH).
 * Shared by both the 3D UV texture composer and 2D thumbnail/PDF renderer.
 */
export function renderElementsInRect(
  ctx: CanvasRenderingContext2D,
  elements: DesignElement[],
  images: Map<string, HTMLImageElement>,
  boxW: number,
  boxH: number,
): void {
  const sorted = [...elements].filter((e) => e.visible).sort((a, b) => a.zIndex - b.zIndex);

  for (const el of sorted) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));
    const cx = el.x * boxW;
    const cy = el.y * boxH;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);

    if (el.type === 'text') {
      drawTextElement(ctx, el, boxW, boxH);
    } else if (el.type === 'image') {
      const img = images.get(el.src);
      if (img) {
        const targetW = el.width * boxW;
        const targetH = el.height * boxH;
        const imgAspect = img.width && img.height ? img.width / img.height : el.aspectRatio || 1;
        let drawW = targetW;
        let drawH = targetW / imgAspect;
        if (drawH > targetH) {
          drawH = targetH;
          drawW = targetH * imgAspect;
        }
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      }
    }
    ctx.restore();
  }
}

function drawTextElement(
  ctx: CanvasRenderingContext2D,
  el: TextDesignElement,
  boxW: number,
  boxH: number,
): void {
  const content = el.text.trim();
  if (!content) return;

  const maxBoxW = Math.max(20, el.width * boxW);
  let fontPx = Math.max(12, Math.round(el.fontSize * boxH));
  ctx.font = `${el.fontWeight} ${fontPx}px "${el.fontFamily}", Inter, sans-serif`;

  // Auto-fit text horizontally so long strings stay inside the panel bounds
  let measured = ctx.measureText(content).width;
  if (measured > maxBoxW) {
    fontPx = Math.max(10, Math.floor(fontPx * (maxBoxW / measured)));
    ctx.font = `${el.fontWeight} ${fontPx}px "${el.fontFamily}", Inter, sans-serif`;
    measured = ctx.measureText(content).width;
  }

  ctx.fillStyle = el.color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = el.align;

  const offsetX =
    el.align === 'left' ? -maxBoxW / 2 : el.align === 'right' ? maxBoxW / 2 : 0;
  ctx.fillText(content, offsetX, 0, maxBoxW);
}

/**
 * Generates the unfolded 2D-to-3D canopy UV canvas matching `fabric_Mat` in the supplied GLBs.
 */
export async function composeCanopyUvCanvas(
  config: ConfigurationData,
  sourceAssetName: string,
  targetCanvas?: HTMLCanvasElement,
  resolution = 1024,
): Promise<HTMLCanvasElement> {
  const canvas = targetCanvas ?? document.createElement('canvas');
  if (canvas.width !== resolution) canvas.width = resolution;
  if (canvas.height !== resolution) canvas.height = resolution;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const profile = UV_PROFILES[sourceAssetName] ?? UV_PROFILES['Tent_8_8.glb'];
  const { primary, secondary } = config.colors;
  const scheme = resolveStyleColors(
    config.branding.style,
    config.branding.variant,
    primary,
    secondary,
  );

  const S = resolution;
  const rMin = profile.roofMin * S;
  const rMax = profile.roofMax * S;
  const vMin = profile.valanceOuterMin * S;
  const vMax = profile.valanceOuterMax * S;
  const spanMin = profile.valanceSpanMin * S;
  const spanMax = profile.valanceSpanMax * S;
  const mid = S * 0.5;

  // 1. Base fabric background fill
  const roofBaseColor = scheme.roofMode === 'secondary' ? secondary : primary;
  ctx.fillStyle = roofBaseColor;
  ctx.fillRect(0, 0, S, S);

  // 2. Alternating triangular roof panels (Variant C or Team style)
  if (scheme.roofMode === 'alternating') {
    const drawTri = (x1: number, y1: number, x2: number, y2: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(mid, mid);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    };
    drawTri(0, 0, S, 0, primary); // Back roof
    drawTri(S, S, 0, S, primary); // Front roof
    drawTri(0, S, 0, 0, secondary); // Left roof
    drawTri(S, 0, S, S, secondary); // Right roof
  }

  // 3. Variant D / Team contrast border around roof eaves
  if (scheme.valanceBandBg) {
    ctx.strokeStyle = scheme.valanceBandBg;
    ctx.lineWidth = S * 0.018;
    ctx.strokeRect(rMin, rMin, rMax - rMin, rMax - rMin);
  }

  // Subtle seam highlight lines along the 4 roof diagonals for realism
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = Math.max(1, S * 0.002);
  ctx.beginPath();
  ctx.moveTo(rMin, rMin);
  ctx.lineTo(rMax, rMax);
  ctx.moveTo(rMax, rMin);
  ctx.lineTo(rMin, rMax);
  ctx.stroke();

  // Preload all visible images across canopy surfaces
  const allElements = [
    ...config.surfaces.roof,
    ...config.surfaces.front,
    ...config.surfaces.back,
    ...config.surfaces.left,
    ...config.surfaces.right,
  ];
  const images = await preloadSurfaceImages(allElements);

  // 4. Roof elements (placed in the inner roof square [rMin..rMax], oriented front-facing)
  ctx.save();
  ctx.beginPath();
  ctx.rect(rMin, rMin, rMax - rMin, rMax - rMin);
  ctx.clip();
  ctx.translate(rMin, rMin);
  renderElementsInRect(ctx, config.surfaces.roof, images, rMax - rMin, rMax - rMin);
  ctx.restore();

  // 5. Four valance strips (with exact per-side orientation verified against GLB UVs)
  const valW = spanMax - spanMin;
  const frontThickness = vMax - rMax;
  const backThickness = rMin - vMin;

  // Helper to paint a single valance strip with background + optional trim + elements
  const paintValance = (
    surfaceId: SurfaceId,
    centerX: number,
    centerY: number,
    w: number,
    h: number,
    angleRad: number,
  ) => {
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angleRad);

    // Paint valance background fill spanning full edge length so corners match seamlessly
    ctx.fillStyle = scheme.valanceBg;
    ctx.fillRect(-S * 0.5, -h * 0.52, S, h * 1.08);

    if (scheme.valanceBandBg) {
      ctx.fillStyle = scheme.valanceBandBg;
      ctx.fillRect(-S * 0.5, h * 0.34, S, h * 0.16);
    }

    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    ctx.translate(-w / 2, -h / 2);
    renderElementsInRect(ctx, config.surfaces[surfaceId], images, w, h);
    ctx.restore();
  };

  // Front (+Z): bottom edge, upright (0 rad)
  paintValance('front', mid, rMax + frontThickness / 2, valW, frontThickness, 0);

  // Back (-Z): top edge, rotated 180 deg
  paintValance('back', mid, vMin + backThickness / 2, valW, backThickness, Math.PI);

  // Right (+X): right edge, rotated -90 deg
  paintValance('right', rMax + frontThickness / 2, mid, valW, frontThickness, -Math.PI / 2);

  // Left (-X): left edge, rotated +90 deg
  paintValance('left', vMin + backThickness / 2, mid, valW, backThickness, Math.PI / 2);

  return canvas;
}

/**
 * Generates an independent texture canvas for any side/back/front wall panel.
 */
export async function composeWallCanvas(
  config: ConfigurationData,
  surfaceId: 'backWall' | 'leftWall' | 'rightWall' | 'frontWall',
  targetCanvas?: HTMLCanvasElement,
  width = 1024,
  height = 700,
): Promise<HTMLCanvasElement> {
  const canvas = targetCanvas ?? document.createElement('canvas');
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const { primary, secondary } = config.colors;
  const bg = config.branding.variant === 'B' ? secondary : primary;
  const accent = config.branding.variant === 'B' ? primary : secondary;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Top & bottom subtle hem stitching / band
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, height * 0.04);
  ctx.fillRect(0, height * 0.96, width, height * 0.04);

  const elements = config.surfaces[surfaceId] ?? [];
  const images = await preloadSurfaceImages(elements);
  renderElementsInRect(ctx, elements, images, width, height);

  return canvas;
}
