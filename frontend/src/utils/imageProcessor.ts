export interface ProcessedImageResult {
  src: string;
  widthPx: number;
  heightPx: number;
  isVector: boolean;
  detectedColors: string[];
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image asset.'));
    img.src = src;
  });
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export async function extractDominantColors(
  src: string,
  isVector: boolean,
  maxColors = 5,
): Promise<string[]> {
  if (isVector && src.startsWith('data:image/svg+xml')) {
    try {
      const base64Part = src.split(',')[1] ?? '';
      const decoded = src.includes(';base64,') ? atob(base64Part) : decodeURIComponent(base64Part);
      const matches = decoded.match(/#[0-9a-fA-F]{6}\b/g) ?? [];
      const unique = Array.from(new Set(matches.map((c) => c.toUpperCase()))).slice(0, maxColors);
      if (unique.length > 0) return unique;
    } catch {
      // Fallback to raster canvas sampling below
    }
  }

  try {
    const img = await loadImageElement(src);
    const canvas = document.createElement('canvas');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 140) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Skip near-white background pixels unless nothing else exists
      if (r > 242 && g > 242 && b > 242) continue;
      const qr = Math.round(r / 32) * 32;
      const qg = Math.round(g / 32) * 32;
      const qb = Math.round(b / 32) * 32;
      const key = `${qr},${qg},${qb}`;
      const prev = buckets.get(key);
      if (prev) {
        prev.count += 1;
        prev.r += r;
        prev.g += g;
        prev.b += b;
      } else {
        buckets.set(key, { count: 1, r, g, b });
      }
    }

    return Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, maxColors)
      .map((entry) => rgbToHex(entry.r / entry.count, entry.g / entry.count, entry.b / entry.count));
  } catch {
    return [];
  }
}

/**
 * Client-side edge flood-fill background removal for raster images (PNG/JPG/WebP).
 * Samples border pixels, removes contiguous background regions within a perceptual
 * threshold, and applies subtle edge feathering.
 */
export async function removeImageBackground(src: string, tolerance = 46): Promise<string> {
  const img = await loadImageElement(src);
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round((img.width || 400) * scale));
  const h = Math.max(1, Math.round((img.height || 400) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const { data } = imageData;

  // Sample average corner color (top-left, top-right, bottom-left, bottom-right)
  const sampleCoords = [
    [0, 0],
    [w - 1, 0],
    [0, h - 1],
    [w - 1, h - 1],
  ];
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let validSamples = 0;
  for (const [sx, sy] of sampleCoords) {
    const idx = (sy * w + sx) * 4;
    if (data[idx + 3] > 20) {
      sr += data[idx];
      sg += data[idx + 1];
      sb += data[idx + 2];
      validSamples += 1;
    }
  }
  if (validSamples === 0) {
    return src; // Already transparent corners
  }
  sr /= validSamples;
  sg /= validSamples;
  sb /= validSamples;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgColor = (pixelIndex: number): number => {
    const i = pixelIndex * 4;
    if (data[i + 3] < 15) return 0;
    const dr = data[i] - sr;
    const dg = data[i + 1] - sg;
    const db = data[i + 2] - sb;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    if (isBgColor(p) <= tolerance) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const idx = p * 4;
    const dist = isBgColor(p);
    if (dist <= tolerance * 0.72) {
      data[idx + 3] = 0;
    } else {
      const feather = Math.max(0, Math.min(1, (dist - tolerance * 0.72) / (tolerance * 0.28)));
      data[idx + 3] = Math.round(data[idx + 3] * feather);
    }

    const x = p % w;
    const y = (p - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}
