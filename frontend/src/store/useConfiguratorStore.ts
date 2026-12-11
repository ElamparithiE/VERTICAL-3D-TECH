import { create } from 'zustand';
import {
  ConfigurationData,
  DesignElement,
  DesignStyleId,
  ImageDesignElement,
  PricingResult,
  SetupTypeId,
  ShopifyCartResponse,
  StyleVariantId,
  SurfaceId,
  TentSizeId,
  TextDesignElement,
  UploadedLogoAsset,
  WallOptionId,
  WallPrintType,
  configurationDataSchema,
} from '@configurator/shared';
import {
  buildPresetSurfaces,
  createDefaultConfiguration,
  createEmptySurfaces,
} from '../utils/stylePresets';
import { removeImageBackground } from '../utils/imageProcessor';

export type ConfiguratorStep = 1 | 2 | 3;
export type PreviewViewMode = 'split' | '3d' | '2d';
export type CameraPresetView = 'iso' | 'front' | 'side' | 'top' | 'back' | 'left';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

const LOCAL_STORAGE_KEY = 'canopy_configurator_saved_v1';

function loadInitialConfig(): ConfigurationData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createDefaultConfiguration();
    const parsed = JSON.parse(raw);
    const validated = configurationDataSchema.safeParse(parsed);
    if (validated.success) {
      return validated.data;
    }
  } catch {
    // Ignore invalid localStorage payload
  }
  return createDefaultConfiguration();
}

function persistLocally(config: ConfigurationData): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Quota exceeded or disabled storage
  }
}

function cloneSurfaces(
  surfaces: Record<SurfaceId, DesignElement[]>,
): Record<SurfaceId, DesignElement[]> {
  return {
    roof: surfaces.roof.map((e) => ({ ...e })),
    front: surfaces.front.map((e) => ({ ...e })),
    back: surfaces.back.map((e) => ({ ...e })),
    left: surfaces.left.map((e) => ({ ...e })),
    right: surfaces.right.map((e) => ({ ...e })),
    backWall: surfaces.backWall.map((e) => ({ ...e })),
    leftWall: surfaces.leftWall.map((e) => ({ ...e })),
    rightWall: surfaces.rightWall.map((e) => ({ ...e })),
    frontWall: surfaces.frontWall.map((e) => ({ ...e })),
  };
}

interface ConfiguratorStoreState {
  config: ConfigurationData;
  activeStep: ConfiguratorStep;
  activeSurface: SurfaceId;
  previewMode: PreviewViewMode;
  cameraView: CameraPresetView;
  selectedElementId: string | null;
  pricingStatus: 'idle' | 'loading' | 'success' | 'error';
  pricingError: string | null;
  cart: ShopifyCartResponse | null;
  cartOpen: boolean;
  toasts: ToastNotice[];
  historyPast: Record<SurfaceId, DesignElement[]>[];
  historyFuture: Record<SurfaceId, DesignElement[]>[];
  textureVersion: number;

  // Navigation & View
  setStep: (step: ConfiguratorStep) => void;
  setActiveSurface: (surface: SurfaceId) => void;
  setPreviewMode: (mode: PreviewViewMode) => void;
  setCameraView: (view: CameraPresetView) => void;
  selectElement: (id: string | null) => void;
  setCartOpen: (open: boolean) => void;
  setCart: (cart: ShopifyCartResponse) => void;
  pushToast: (type: ToastNotice['type'], message: string) => void;
  dismissToast: (id: string) => void;

  // Step 1: Setup
  setSize: (size: TentSizeId) => void;
  setSetupType: (setupType: SetupTypeId) => void;
  setBackWall: (wall: WallOptionId) => void;
  setFrontWall: (wall: WallOptionId) => void;
  setSidesMode: (mode: 'uniform' | 'independent') => void;
  setUniformSideWalls: (wall: WallOptionId) => void;
  setLeftSideWall: (wall: WallOptionId) => void;
  setRightSideWall: (wall: WallOptionId) => void;
  setWallPrintType: (printType: WallPrintType) => void;
  setQuantity: (quantity: number) => void;

  // Step 2: Branding
  setPrimaryColor: (hex: string) => void;
  setSecondaryColor: (hex: string) => void;
  swapColors: () => void;
  resetColors: () => void;
  setStyle: (style: DesignStyleId) => void;
  setVariant: (variant: StyleVariantId) => void;
  setBrandingText: (text: string) => void;
  setUploadedLogo: (logo: UploadedLogoAsset | null, applyDetectedColors?: boolean) => void;
  setLogoBackgroundRemoval: (removeBg: boolean) => Promise<void>;
  setCustomNotes: (notes: string) => void;

  // 2D Surface Editor
  addTextElement: (surfaceId: SurfaceId, text?: string) => void;
  addImageElement: (surfaceId: SurfaceId, logo: UploadedLogoAsset) => void;
  updateElement: (surfaceId: SurfaceId, elementId: string, patch: Partial<DesignElement>) => void;
  deleteElement: (surfaceId: SurfaceId, elementId: string) => void;
  duplicateElement: (surfaceId: SurfaceId, elementId: string) => void;
  reorderElement: (surfaceId: SurfaceId, elementId: string, direction: 'forward' | 'backward') => void;
  alignElement: (
    surfaceId: SurfaceId,
    elementId: string,
    alignment: 'center-h' | 'center-v' | 'left' | 'right' | 'top' | 'bottom',
  ) => void;
  undo: () => void;
  redo: () => void;

  // Pricing & Persistence
  setPricingLoading: () => void;
  setPricingResult: (pricing: PricingResult) => void;
  setPricingError: (err: string) => void;
  resetConfiguration: () => void;
  loadConfiguration: (next: ConfigurationData) => void;
  exportConfigurationJson: () => string;
  importConfigurationJson: (raw: string) => { ok: boolean; error?: string };
}

function updateConfigWithSurfaces(
  state: ConfiguratorStoreState,
  nextSurfaces: Record<SurfaceId, DesignElement[]>,
  configPatch: Partial<ConfigurationData> = {},
  recordHistory = true,
): Partial<ConfiguratorStoreState> {
  const nextConfig: ConfigurationData = {
    ...state.config,
    ...configPatch,
    surfaces: nextSurfaces,
    updatedAt: new Date().toISOString(),
  };
  persistLocally(nextConfig);

  return {
    config: nextConfig,
    textureVersion: state.textureVersion + 1,
    ...(recordHistory
      ? {
          historyPast: [...state.historyPast.slice(-24), cloneSurfaces(state.config.surfaces)],
          historyFuture: [],
        }
      : {}),
  };
}

function patchSimpleConfig(
  state: ConfiguratorStoreState,
  patch: Partial<ConfigurationData>,
  bumpTexture = false,
): Partial<ConfiguratorStoreState> {
  const nextConfig: ConfigurationData = {
    ...state.config,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  persistLocally(nextConfig);
  return {
    config: nextConfig,
    ...(bumpTexture ? { textureVersion: state.textureVersion + 1 } : {}),
  };
}

export const useConfiguratorStore = create<ConfiguratorStoreState>((set, get) => ({
  config: loadInitialConfig(),
  activeStep: 1,
  activeSurface: 'front',
  previewMode: 'split',
  cameraView: 'iso',
  selectedElementId: null,
  pricingStatus: 'idle',
  pricingError: null,
  cart: null,
  cartOpen: false,
  toasts: [],
  historyPast: [],
  historyFuture: [],
  textureVersion: 1,

  setStep: (step) => set({ activeStep: step }),

  setActiveSurface: (surface) => {
    const viewMap: Record<SurfaceId, CameraPresetView> = {
      front: 'front',
      frontWall: 'front',
      back: 'back',
      backWall: 'back',
      left: 'left',
      leftWall: 'left',
      right: 'side',
      rightWall: 'side',
      roof: 'top',
    };
    set({
      activeSurface: surface,
      selectedElementId: null,
      cameraView: viewMap[surface] ?? 'iso',
    });
  },

  setPreviewMode: (mode) => set({ previewMode: mode }),
  setCameraView: (view) => set({ cameraView: view }),
  selectElement: (id) => set({ selectedElementId: id }),
  setCartOpen: (open) => set({ cartOpen: open }),
  setCart: (cart) => set({ cart }),

  pushToast: (type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setSize: (size) => set((s) => patchSimpleConfig(s, { size }, true)),

  setSetupType: (setupType) => set((s) => patchSimpleConfig(s, { setupType })),

  setBackWall: (back) =>
    set((s) => patchSimpleConfig(s, { walls: { ...s.config.walls, back } }, true)),

  setFrontWall: (front) =>
    set((s) => patchSimpleConfig(s, { walls: { ...s.config.walls, front } }, true)),

  setSidesMode: (sidesMode) =>
    set((s) => {
      const nextWalls =
        sidesMode === 'uniform'
          ? {
              ...s.config.walls,
              sidesMode,
              rightSide: s.config.walls.leftSide,
            }
          : { ...s.config.walls, sidesMode };
      return patchSimpleConfig(s, { walls: nextWalls }, true);
    }),

  setUniformSideWalls: (wall) =>
    set((s) =>
      patchSimpleConfig(
        s,
        {
          walls: {
            ...s.config.walls,
            sidesMode: 'uniform',
            leftSide: wall,
            rightSide: wall,
          },
        },
        true,
      ),
    ),

  setLeftSideWall: (leftSide) =>
    set((s) => patchSimpleConfig(s, { walls: { ...s.config.walls, leftSide } }, true)),

  setRightSideWall: (rightSide) =>
    set((s) => patchSimpleConfig(s, { walls: { ...s.config.walls, rightSide } }, true)),

  setWallPrintType: (printType) =>
    set((s) => patchSimpleConfig(s, { walls: { ...s.config.walls, printType } }, true)),

  setQuantity: (quantity) =>
    set((s) => patchSimpleConfig(s, { quantity: Math.max(1, Math.min(500, Math.round(quantity))) })),

  setPrimaryColor: (primary) =>
    set((s) => {
      const colors = { ...s.config.colors, primary };
      if (s.config.branding.style !== 'custom') {
        const nextSurfaces = buildPresetSurfaces({
          style: s.config.branding.style,
          variant: s.config.branding.variant,
          primary: colors.primary,
          secondary: colors.secondary,
          text: s.config.branding.text,
          logo: s.config.branding.logo,
        });
        return updateConfigWithSurfaces(s, nextSurfaces, { colors }, false);
      }
      return patchSimpleConfig(s, { colors }, true);
    }),

  setSecondaryColor: (secondary) =>
    set((s) => {
      const colors = { ...s.config.colors, secondary };
      if (s.config.branding.style !== 'custom') {
        const nextSurfaces = buildPresetSurfaces({
          style: s.config.branding.style,
          variant: s.config.branding.variant,
          primary: colors.primary,
          secondary: colors.secondary,
          text: s.config.branding.text,
          logo: s.config.branding.logo,
        });
        return updateConfigWithSurfaces(s, nextSurfaces, { colors }, false);
      }
      return patchSimpleConfig(s, { colors }, true);
    }),

  swapColors: () =>
    set((s) => {
      const colors = {
        primary: s.config.colors.secondary,
        secondary: s.config.colors.primary,
      };
      const nextSurfaces =
        s.config.branding.style === 'custom'
          ? s.config.surfaces
          : buildPresetSurfaces({
              style: s.config.branding.style,
              variant: s.config.branding.variant,
              primary: colors.primary,
              secondary: colors.secondary,
              text: s.config.branding.text,
              logo: s.config.branding.logo,
            });
      return updateConfigWithSurfaces(s, nextSurfaces, { colors }, false);
    }),

  resetColors: () =>
    set((s) => {
      const colors = { primary: '#F1B241', secondary: '#FFFFFF' };
      const nextSurfaces =
        s.config.branding.style === 'custom'
          ? s.config.surfaces
          : buildPresetSurfaces({
              style: s.config.branding.style,
              variant: s.config.branding.variant,
              primary: colors.primary,
              secondary: colors.secondary,
              text: s.config.branding.text,
              logo: s.config.branding.logo,
            });
      return updateConfigWithSurfaces(s, nextSurfaces, { colors }, false);
    }),

  setStyle: (style) =>
    set((s) => {
      const branding = { ...s.config.branding, style };
      if (style === 'custom') {
        return patchSimpleConfig(s, { branding }, true);
      }
      const nextSurfaces = buildPresetSurfaces({
        style,
        variant: branding.variant,
        primary: s.config.colors.primary,
        secondary: s.config.colors.secondary,
        text: branding.text,
        logo: branding.logo,
      });
      return updateConfigWithSurfaces(s, nextSurfaces, { branding }, true);
    }),

  setVariant: (variant) =>
    set((s) => {
      const branding = { ...s.config.branding, variant };
      if (branding.style === 'custom') {
        return patchSimpleConfig(s, { branding }, true);
      }
      const nextSurfaces = buildPresetSurfaces({
        style: branding.style,
        variant,
        primary: s.config.colors.primary,
        secondary: s.config.colors.secondary,
        text: branding.text,
        logo: branding.logo,
      });
      return updateConfigWithSurfaces(s, nextSurfaces, { branding }, true);
    }),

  setBrandingText: (rawText) =>
    set((s) => {
      const text = rawText.slice(0, 36);
      const branding = { ...s.config.branding, text };
      if (branding.style !== 'custom') {
        const nextSurfaces = buildPresetSurfaces({
          style: branding.style,
          variant: branding.variant,
          primary: s.config.colors.primary,
          secondary: s.config.colors.secondary,
          text,
          logo: branding.logo,
        });
        return updateConfigWithSurfaces(s, nextSurfaces, { branding }, false);
      }

      // In custom mode, update existing preset/primary text elements if present
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      const activeList = nextSurfaces[s.activeSurface];
      const existingIdx = activeList.findIndex((el) => el.type === 'text');
      if (existingIdx >= 0) {
        const current = activeList[existingIdx] as TextDesignElement;
        activeList[existingIdx] = { ...current, text };
      }
      return updateConfigWithSurfaces(s, nextSurfaces, { branding }, false);
    }),

  setUploadedLogo: (logo, applyDetectedColors = true) =>
    set((s) => {
      let nextColors = s.config.colors;
      if (logo && applyDetectedColors && logo.detectedColors.length > 0) {
        nextColors = {
          primary: logo.detectedColors[0] ?? s.config.colors.primary,
          secondary: logo.detectedColors[1] ?? s.config.colors.secondary,
        };
      }
      const branding = { ...s.config.branding, logo };
      if (branding.style !== 'custom') {
        const nextSurfaces = buildPresetSurfaces({
          style: branding.style,
          variant: branding.variant,
          primary: nextColors.primary,
          secondary: nextColors.secondary,
          text: branding.text,
          logo,
        });
        return updateConfigWithSurfaces(s, nextSurfaces, { branding, colors: nextColors }, true);
      }

      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      if (!logo) {
        for (const key of Object.keys(nextSurfaces) as SurfaceId[]) {
          nextSurfaces[key] = nextSurfaces[key].filter((el) => el.type !== 'image');
        }
      } else {
        const aspect = logo.heightPx > 0 ? logo.widthPx / logo.heightPx : 1;
        const imgEl: ImageDesignElement = {
          id: `img-${Date.now().toString(36)}`,
          type: 'image',
          surfaceId: s.activeSurface,
          name: logo.name,
          src: logo.src,
          originalSrc: logo.originalSrc,
          mimeType: logo.mimeType,
          removeBackground: logo.removeBackground,
          aspectRatio: aspect,
          detectedColors: logo.detectedColors,
          x: 0.5,
          y: 0.5,
          width: 0.28,
          height: 0.45,
          rotation: 0,
          opacity: 1,
          visible: true,
          zIndex: nextSurfaces[s.activeSurface].length + 1,
        };
        nextSurfaces[s.activeSurface] = [...nextSurfaces[s.activeSurface], imgEl];
      }
      return updateConfigWithSurfaces(s, nextSurfaces, { branding, colors: nextColors }, true);
    }),

  setLogoBackgroundRemoval: async (removeBg) => {
    const logo = get().config.branding.logo;
    if (!logo || logo.isVector) return;
    const processedSrc = removeBg
      ? await removeImageBackground(logo.originalSrc)
      : logo.originalSrc;

    set((s) => {
      const currentLogo = s.config.branding.logo;
      if (!currentLogo) return {};
      const updatedLogo: UploadedLogoAsset = {
        ...currentLogo,
        removeBackground: removeBg,
        src: processedSrc,
      };
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      for (const surfaceKey of Object.keys(nextSurfaces) as SurfaceId[]) {
        nextSurfaces[surfaceKey] = nextSurfaces[surfaceKey].map((el) =>
          el.type === 'image' && el.originalSrc === currentLogo.originalSrc
            ? { ...el, src: processedSrc, removeBackground: removeBg }
            : el,
        );
      }
      return updateConfigWithSurfaces(
        s,
        nextSurfaces,
        { branding: { ...s.config.branding, logo: updatedLogo } },
        false,
      );
    });
  },

  setCustomNotes: (customNotes) =>
    set((s) =>
      patchSimpleConfig(s, {
        branding: { ...s.config.branding, customNotes: customNotes.slice(0, 1000) },
      }),
    ),

  addTextElement: (surfaceId, initialText) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      const list = nextSurfaces[surfaceId];
      const newId = `txt-${Date.now().toString(36)}`;
      const isRoofOrWall = surfaceId === 'roof' || surfaceId.endsWith('Wall');
      const newEl: TextDesignElement = {
        id: newId,
        type: 'text',
        surfaceId,
        text: (initialText ?? (s.config.branding.text || 'CUSTOM TEXT')).slice(0, 36),
        x: 0.5,
        y: 0.5,
        width: isRoofOrWall ? 0.65 : 0.72,
        height: isRoofOrWall ? 0.18 : 0.45,
        rotation: 0,
        fontFamily: 'Plus Jakarta Sans',
        fontSize: isRoofOrWall ? 0.12 : 0.34,
        fontWeight: '800',
        color: '#FFFFFF',
        align: 'center',
        opacity: 1,
        visible: true,
        zIndex: list.length + 1,
      };
      nextSurfaces[surfaceId] = [...list, newEl];
      return {
        ...updateConfigWithSurfaces(s, nextSurfaces, {
          branding: { ...s.config.branding, style: 'custom' },
        }),
        selectedElementId: newId,
      };
    }),

  addImageElement: (surfaceId, logo) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      const list = nextSurfaces[surfaceId];
      const newId = `img-${Date.now().toString(36)}`;
      const aspect = logo.heightPx > 0 ? logo.widthPx / logo.heightPx : 1;
      const isValance = ['front', 'back', 'left', 'right'].includes(surfaceId);
      const newEl: ImageDesignElement = {
        id: newId,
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
        width: isValance ? 0.18 : 0.32,
        height: isValance ? 0.65 : 0.32,
        rotation: 0,
        opacity: 1,
        visible: true,
        zIndex: list.length + 1,
      };
      nextSurfaces[surfaceId] = [...list, newEl];
      return {
        ...updateConfigWithSurfaces(s, nextSurfaces, {
          branding: { ...s.config.branding, style: 'custom' },
        }),
        selectedElementId: newId,
      };
    }),

  updateElement: (surfaceId, elementId, patch) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      nextSurfaces[surfaceId] = nextSurfaces[surfaceId].map((el) =>
        el.id === elementId ? ({ ...el, ...patch } as DesignElement) : el,
      );
      return updateConfigWithSurfaces(s, nextSurfaces, {}, false);
    }),

  deleteElement: (surfaceId, elementId) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      nextSurfaces[surfaceId] = nextSurfaces[surfaceId].filter((el) => el.id !== elementId);
      return {
        ...updateConfigWithSurfaces(s, nextSurfaces, {
          branding: { ...s.config.branding, style: 'custom' },
        }),
        selectedElementId: s.selectedElementId === elementId ? null : s.selectedElementId,
      };
    }),

  duplicateElement: (surfaceId, elementId) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      const source = nextSurfaces[surfaceId].find((el) => el.id === elementId);
      if (!source) return {};
      const newId = `${source.type}-${Date.now().toString(36)}`;
      const copy: DesignElement = {
        ...source,
        id: newId,
        x: Math.min(0.9, source.x + 0.05),
        y: Math.min(0.9, source.y + 0.05),
        zIndex: nextSurfaces[surfaceId].length + 1,
      };
      nextSurfaces[surfaceId] = [...nextSurfaces[surfaceId], copy];
      return {
        ...updateConfigWithSurfaces(s, nextSurfaces, {
          branding: { ...s.config.branding, style: 'custom' },
        }),
        selectedElementId: newId,
      };
    }),

  reorderElement: (surfaceId, elementId, direction) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      const list = [...nextSurfaces[surfaceId]].sort((a, b) => a.zIndex - b.zIndex);
      const idx = list.findIndex((el) => el.id === elementId);
      if (idx < 0) return {};
      const swapIdx = direction === 'forward' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= list.length) return {};
      const tmp = list[idx];
      list[idx] = list[swapIdx];
      list[swapIdx] = tmp;
      nextSurfaces[surfaceId] = list.map((el, i) => ({ ...el, zIndex: i + 1 }));
      return updateConfigWithSurfaces(s, nextSurfaces);
    }),

  alignElement: (surfaceId, elementId, alignment) =>
    set((s) => {
      const nextSurfaces = cloneSurfaces(s.config.surfaces);
      nextSurfaces[surfaceId] = nextSurfaces[surfaceId].map((el) => {
        if (el.id !== elementId) return el;
        switch (alignment) {
          case 'center-h':
            return { ...el, x: 0.5 };
          case 'center-v':
            return { ...el, y: 0.5 };
          case 'left':
            return { ...el, x: Math.max(0.08, el.width / 2 + 0.03) };
          case 'right':
            return { ...el, x: Math.min(0.92, 1 - el.width / 2 - 0.03) };
          case 'top':
            return { ...el, y: Math.max(0.08, el.height / 2 + 0.03) };
          case 'bottom':
            return { ...el, y: Math.min(0.92, 1 - el.height / 2 - 0.03) };
        }
      });
      return updateConfigWithSurfaces(s, nextSurfaces);
    }),

  undo: () =>
    set((s) => {
      if (s.historyPast.length === 0) return {};
      const previous = s.historyPast[s.historyPast.length - 1];
      const nextPast = s.historyPast.slice(0, -1);
      const nextConfig: ConfigurationData = {
        ...s.config,
        surfaces: cloneSurfaces(previous),
        updatedAt: new Date().toISOString(),
      };
      persistLocally(nextConfig);
      return {
        config: nextConfig,
        historyPast: nextPast,
        historyFuture: [cloneSurfaces(s.config.surfaces), ...s.historyFuture.slice(0, 24)],
        selectedElementId: null,
        textureVersion: s.textureVersion + 1,
      };
    }),

  redo: () =>
    set((s) => {
      if (s.historyFuture.length === 0) return {};
      const next = s.historyFuture[0];
      const nextFuture = s.historyFuture.slice(1);
      const nextConfig: ConfigurationData = {
        ...s.config,
        surfaces: cloneSurfaces(next),
        updatedAt: new Date().toISOString(),
      };
      persistLocally(nextConfig);
      return {
        config: nextConfig,
        historyPast: [...s.historyPast, cloneSurfaces(s.config.surfaces)],
        historyFuture: nextFuture,
        selectedElementId: null,
        textureVersion: s.textureVersion + 1,
      };
    }),

  setPricingLoading: () => set({ pricingStatus: 'loading', pricingError: null }),

  setPricingResult: (pricing) =>
    set((s) => ({
      pricingStatus: 'success',
      pricingError: null,
      config: { ...s.config, pricing },
    })),

  setPricingError: (pricingError) => set({ pricingStatus: 'error', pricingError }),

  resetConfiguration: () => {
    const fresh = createDefaultConfiguration();
    persistLocally(fresh);
    set((s) => ({
      config: fresh,
      activeStep: 1,
      activeSurface: 'front',
      cameraView: 'iso',
      selectedElementId: null,
      historyPast: [],
      historyFuture: [],
      textureVersion: s.textureVersion + 1,
    }));
  },

  loadConfiguration: (next) => {
    persistLocally(next);
    set((s) => ({
      config: next,
      selectedElementId: null,
      historyPast: [],
      historyFuture: [],
      textureVersion: s.textureVersion + 1,
    }));
  },

  exportConfigurationJson: () => JSON.stringify(get().config, null, 2),

  importConfigurationJson: (raw) => {
    try {
      const parsed = JSON.parse(raw);
      const validated = configurationDataSchema.safeParse(parsed);
      if (!validated.success) {
        return { ok: false, error: 'Invalid configuration JSON structure.' };
      }
      const next: ConfigurationData = {
        ...validated.data,
        surfaces: {
          ...createEmptySurfaces(),
          ...validated.data.surfaces,
        },
        updatedAt: new Date().toISOString(),
      };
      get().loadConfiguration(next);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  },
}));
