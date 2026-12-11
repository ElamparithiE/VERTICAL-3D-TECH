import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  Eraser,
  Layers,
  Palette,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  CANOPY_PRODUCT_DEFINITION,
  StyleVariantId,
  UploadedLogoAsset,
} from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { configuratorApi } from '../../services/api/configuratorApi';
import {
  extractDominantColors,
  loadImageElement,
  readFileAsDataUrl,
} from '../../utils/imageProcessor';
import { normalizeColorInput } from '../../utils/colorUtils';
import { cn } from '../../utils/cn';

const ACCEPTED_MIME_TYPES = new Set([
  'image/svg+xml',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export function StepBranding() {
  const config = useConfiguratorStore((s) => s.config);
  const previewMode = useConfiguratorStore((s) => s.previewMode);

  const setBrandingText = useConfiguratorStore((s) => s.setBrandingText);
  const setUploadedLogo = useConfiguratorStore((s) => s.setUploadedLogo);
  const setLogoBackgroundRemoval = useConfiguratorStore((s) => s.setLogoBackgroundRemoval);
  const setPrimaryColor = useConfiguratorStore((s) => s.setPrimaryColor);
  const setSecondaryColor = useConfiguratorStore((s) => s.setSecondaryColor);
  const swapColors = useConfiguratorStore((s) => s.swapColors);
  const resetColors = useConfiguratorStore((s) => s.resetColors);
  const setStyle = useConfiguratorStore((s) => s.setStyle);
  const setVariant = useConfiguratorStore((s) => s.setVariant);
  const setCustomNotes = useConfiguratorStore((s) => s.setCustomNotes);
  const setStep = useConfiguratorStore((s) => s.setStep);
  const setPreviewMode = useConfiguratorStore((s) => s.setPreviewMode);
  const pushToast = useConfiguratorStore((s) => s.pushToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [primaryInput, setPrimaryInput] = useState(config.colors.primary);
  const [secondaryInput, setSecondaryInput] = useState(config.colors.secondary);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);

  const activeStyleDef =
    CANOPY_PRODUCT_DEFINITION.designStyles.find((d) => d.id === config.branding.style) ??
    CANOPY_PRODUCT_DEFINITION.designStyles[0];

  const handleFileProcess = async (file: File) => {
    setUploadError(null);
    setUploading(true);

    try {
      const mimeType = file.type || (file.name.endsWith('.svg') ? 'image/svg+xml' : '');
      if (!ACCEPTED_MIME_TYPES.has(mimeType.toLowerCase())) {
        throw new Error('Unsupported format. Upload SVG, PNG, JPG/JPEG, or WebP.');
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error('File exceeds the 10 MB maximum size limit.');
      }

      const dataUrl = await readFileAsDataUrl(file);
      const img = await loadImageElement(dataUrl);
      const widthPx = img.naturalWidth || img.width || 500;
      const heightPx = img.naturalHeight || img.height || 500;

      // Validate via backend upload validation service
      try {
        const validation = await configuratorApi.validateUpload({
          fileName: file.name,
          mimeType,
          sizeBytes: file.size,
          widthPx,
          heightPx,
        });
        if (!validation.valid) {
          throw new Error(validation.error || 'Upload validation failed.');
        }
        for (const warn of validation.warnings) {
          pushToast('info', warn);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Unsupported')) {
          throw err;
        }
      }

      const isVector = mimeType.toLowerCase() === 'image/svg+xml';
      const detectedColors = await extractDominantColors(dataUrl, isVector, 5);

      const asset: UploadedLogoAsset = {
        id: `logo-${Date.now().toString(36)}`,
        name: file.name,
        mimeType,
        sizeBytes: file.size,
        src: dataUrl,
        originalSrc: dataUrl,
        removeBackground: false,
        isVector,
        detectedColors,
        widthPx,
        heightPx,
      };

      setUploadedLogo(asset, true);
      if (detectedColors.length > 0) {
        setPrimaryInput(detectedColors[0]);
        if (detectedColors[1]) setSecondaryInput(detectedColors[1]);
      }
      pushToast('success', `Uploaded "${file.name}" and synced to 2D & 3D preview.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process image.';
      setUploadError(msg);
      pushToast('error', msg);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileProcess(file);
    }
  };

  const handleColorTextCommit = (target: 'primary' | 'secondary', raw: string) => {
    if (target === 'primary') setPrimaryInput(raw);
    else setSecondaryInput(raw);

    const parsed = normalizeColorInput(raw);
    if (parsed) {
      if (target === 'primary') setPrimaryColor(parsed);
      else setSecondaryColor(parsed);
    }
  };

  const handleBgToggle = async (removeBg: boolean) => {
    setRemovingBg(true);
    try {
      await setLogoBackgroundRemoval(removeBg);
      pushToast(
        'info',
        removeBg ? 'Background removed for live preview.' : 'Restored original image background.',
      );
    } finally {
      setRemovingBg(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quick Toggle for Interactive 2D Editor */}
      <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-700" />
          <div>
            <p className="text-xs font-bold text-slate-900">Interactive 2D Surface Editor</p>
            <p className="text-[11px] text-slate-600">Drag, resize, rotate & layer per panel</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPreviewMode(previewMode === '3d' ? 'split' : '2d')}
          className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
        >
          {previewMode === '3d' ? 'Open 2D + 3D Split' : 'Focus 2D Editor'}
        </button>
      </div>

      {/* A. Canopy Text */}
      <section>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="canopy-text-input" className="text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Canopy Text
          </label>
          <span className="text-[11px] font-semibold text-slate-500">
            {config.branding.text.length} / 36
          </span>
        </div>
        <input
          id="canopy-text-input"
          type="text"
          maxLength={36}
          value={config.branding.text}
          onChange={(e) => setBrandingText(e.target.value)}
          placeholder="Brand name, tagline, URL, or phone"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      </section>

      {/* B. Logo / Image Upload */}
      <section>
        <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          2. Upload Logo or Graphic
        </h3>

        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {!config.branding.logo ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingOver(true);
            }}
            onDragLeave={() => setDraggingOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition',
              draggingOver
                ? 'border-amber-500 bg-amber-50'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-100/70',
            )}
          >
            <UploadCloud className="h-6 w-6 text-slate-500" />
            <p className="mt-2 text-xs font-bold text-slate-800">
              {uploading ? 'Processing artwork...' : 'Add logo or graphic'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Drag & drop or click · SVG, PNG, JPG, or WebP (max 10 MB)
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={config.branding.logo.src}
                  alt={config.branding.logo.name}
                  className="h-10 w-10 rounded-lg border border-slate-200 bg-white object-contain p-1"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-xs font-bold text-slate-900">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span className="truncate">{config.branding.logo.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {config.branding.logo.widthPx}×{config.branding.logo.heightPx}px ·{' '}
                    {(config.branding.logo.sizeBytes / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => setUploadedLogo(null)}
                  aria-label="Remove logo"
                  className="rounded-lg p-1.5 text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!config.branding.logo.isVector && (
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Logo Background
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={removingBg}
                    onClick={() => void handleBgToggle(false)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                      !config.branding.logo.removeBackground
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700',
                    )}
                  >
                    Keep Original
                  </button>
                  <button
                    type="button"
                    disabled={removingBg}
                    onClick={() => void handleBgToggle(true)}
                    className={cn(
                      'inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                      config.branding.logo.removeBackground
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700',
                    )}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    {removingBg ? 'Processing...' : 'Remove Background'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {uploadError && <p className="mt-1.5 text-xs font-medium text-red-600">{uploadError}</p>}
      </section>

      {/* C. Core Colors */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Palette className="h-3.5 w-3.5" />
            3. Core Fabric Colors
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                swapColors();
                setPrimaryInput(config.colors.secondary);
                setSecondaryInput(config.colors.primary);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900"
            >
              <ArrowUpDown className="h-3 w-3" />
              Swap
            </button>
            <button
              type="button"
              onClick={() => {
                resetColors();
                setPrimaryInput('#F1B241');
                setSecondaryInput('#FFFFFF');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
            >
              <RefreshCw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
            <input
              type="color"
              aria-label="Primary fabric color"
              value={config.colors.primary}
              onChange={(e) => {
                const hex = e.target.value.toUpperCase();
                setPrimaryColor(hex);
                setPrimaryInput(hex);
              }}
              className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
            />
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase text-slate-400">Primary</span>
              <input
                type="text"
                value={primaryInput}
                onChange={(e) => handleColorTextCommit('primary', e.target.value)}
                placeholder="gold, navy, #F1B241"
                className="w-full text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
            <input
              type="color"
              aria-label="Secondary fabric color"
              value={config.colors.secondary}
              onChange={(e) => {
                const hex = e.target.value.toUpperCase();
                setSecondaryColor(hex);
                setSecondaryInput(hex);
              }}
              className="h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
            />
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Secondary
              </span>
              <input
                type="text"
                value={secondaryInput}
                onChange={(e) => handleColorTextCommit('secondary', e.target.value)}
                placeholder="white, cream, #FFFFFF"
                className="w-full text-xs font-semibold text-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Auto-detected Logo Colors */}
        {config.branding.logo && config.branding.logo.detectedColors.length > 0 && (
          <div className="mt-2.5">
            <span className="mb-1 block text-[11px] font-semibold text-slate-600">
              Detected Logo Colors (click to apply Primary)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {config.branding.logo.detectedColors.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(hex);
                    setPrimaryInput(hex);
                  }}
                  title={`Apply ${hex}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-slate-400"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: hex }}
                  />
                  {hex}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* D. Design Styles & Variants */}
      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3.5 w-3.5" />
          4. Design Style & Layout Variant
        </h3>

        <div className="grid grid-cols-3 gap-1.5">
          {CANOPY_PRODUCT_DEFINITION.designStyles.map((st) => {
            const active = config.branding.style === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStyle(st.id)}
                className={cn(
                  'rounded-xl border px-2.5 py-2 text-left transition',
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                <div className="text-xs font-bold">{st.name}</div>
              </button>
            );
          })}
        </div>

        {/* A / B / C / D Variants */}
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {activeStyleDef.variants.map((variant) => {
            const active = config.branding.variant === variant.id;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setVariant(variant.id as StyleVariantId)}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition',
                  active
                    ? 'border-amber-500 bg-amber-50 font-bold text-slate-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* E. Custom Design Notes */}
      <section>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="custom-notes-input" className="text-xs font-bold text-slate-700">
            Something different in mind?
          </label>
          <span className="text-[10px] font-medium text-emerald-700">
            Free artwork proof
          </span>
        </div>
        <textarea
          id="custom-notes-input"
          rows={2}
          value={config.branding.customNotes}
          onChange={(e) => setCustomNotes(e.target.value)}
          placeholder="Tell us in plain language — e.g., gradient roof, QR code on back wall..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
      </section>

      {/* Navigation */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back: Setup
        </button>
        <button
          type="button"
          onClick={() => setStep(3)}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
        >
          Next: Quote & Summary
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
