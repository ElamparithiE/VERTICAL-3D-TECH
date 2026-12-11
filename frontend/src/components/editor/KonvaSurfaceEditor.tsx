import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Line, Rect, Stage, Text, Transformer } from 'react-konva';
import type Konva from 'konva';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Maximize,
  Plus,
  Redo2,
  Save,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CANOPY_SURFACES,
  DesignElement,
  FontWeightOption,
  ImageDesignElement,
  SurfaceId,
  TextAlignOption,
  TextDesignElement,
} from '@configurator/shared';
import { useConfiguratorStore } from '../../store/useConfiguratorStore';
import { resolveStyleColors } from '../../utils/stylePresets';
import { cn } from '../../utils/cn';
import { configuratorApi } from '../../services/api/configuratorApi';

const FONT_FAMILIES = [
  'Plus Jakarta Sans',
  'Oswald',
  'Montserrat',
  'Playfair Display',
  'Inter',
];

function useLoadedKonvaImage(src: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (active) setImg(image);
    };
    image.onerror = () => {
      if (active) setImg(null);
    };
    image.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  return img;
}

interface CanvasImageNodeProps {
  element: ImageDesignElement;
  boardW: number;
  boardH: number;
  onSelect: () => void;
  onCommit: (patch: Partial<ImageDesignElement>) => void;
}

function CanvasImageNode({
  element,
  boardW,
  boardH,
  onSelect,
  onCommit,
}: CanvasImageNodeProps) {
  const img = useLoadedKonvaImage(element.src);
  const targetW = Math.max(24, element.width * boardW);
  const targetH = Math.max(24, element.height * boardH);

  const dims = useMemo(() => {
    const aspect = img && img.width && img.height ? img.width / img.height : element.aspectRatio || 1;
    let w = targetW;
    let h = w / aspect;
    if (h > targetH) {
      h = targetH;
      w = h * aspect;
    }
    return { w, h };
  }, [img, element.aspectRatio, targetW, targetH]);

  return (
    <KonvaImage
      id={element.id}
      image={img ?? undefined}
      x={element.x * boardW}
      y={element.y * boardH}
      width={dims.w}
      height={dims.h}
      offsetX={dims.w / 2}
      offsetY={dims.h / 2}
      rotation={element.rotation}
      opacity={element.opacity}
      visible={element.visible}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onCommit({
          x: Math.max(0.02, Math.min(0.98, e.target.x() / boardW)),
          y: Math.max(0.02, Math.min(0.98, e.target.y() / boardH)),
        });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        const newW = Math.max(24, dims.w * scaleX);
        const newH = Math.max(24, dims.h * scaleY);
        onCommit({
          x: Math.max(0.02, Math.min(0.98, node.x() / boardW)),
          y: Math.max(0.02, Math.min(0.98, node.y() / boardH)),
          width: Math.max(0.04, Math.min(1.2, newW / boardW)),
          height: Math.max(0.04, Math.min(1.2, newH / boardH)),
          rotation: Math.round(node.rotation()),
        });
      }}
    />
  );
}

interface CanvasTextNodeProps {
  element: TextDesignElement;
  boardW: number;
  boardH: number;
  onSelect: () => void;
  onCommit: (patch: Partial<TextDesignElement>) => void;
}

function CanvasTextNode({
  element,
  boardW,
  boardH,
  onSelect,
  onCommit,
}: CanvasTextNodeProps) {
  const boxW = Math.max(60, element.width * boardW);
  const boxH = Math.max(28, element.height * boardH);
  const fontPx = Math.max(12, Math.round(element.fontSize * boardH));

  return (
    <Text
      id={element.id}
      text={element.text}
      x={element.x * boardW}
      y={element.y * boardH}
      width={boxW}
      height={boxH}
      offsetX={boxW / 2}
      offsetY={boxH / 2}
      rotation={element.rotation}
      fontFamily={`"${element.fontFamily}", Inter, sans-serif`}
      fontSize={fontPx}
      fontStyle={element.fontWeight}
      fill={element.color}
      align={element.align}
      verticalAlign="middle"
      opacity={element.opacity}
      visible={element.visible}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        onCommit({
          x: Math.max(0.02, Math.min(0.98, e.target.x() / boardW)),
          y: Math.max(0.02, Math.min(0.98, e.target.y() / boardH)),
        });
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);
        onCommit({
          x: Math.max(0.02, Math.min(0.98, node.x() / boardW)),
          y: Math.max(0.02, Math.min(0.98, node.y() / boardH)),
          width: Math.max(0.1, Math.min(1.1, (boxW * scaleX) / boardW)),
          height: Math.max(0.08, Math.min(1.0, (boxH * scaleY) / boardH)),
          fontSize: Math.max(0.06, Math.min(0.85, element.fontSize * scaleY)),
          rotation: Math.round(node.rotation()),
        });
      }}
    />
  );
}

export function KonvaSurfaceEditor() {
  const config = useConfiguratorStore((s) => s.config);
  const activeSurface = useConfiguratorStore((s) => s.activeSurface);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const historyPast = useConfiguratorStore((s) => s.historyPast);
  const historyFuture = useConfiguratorStore((s) => s.historyFuture);

  const setActiveSurface = useConfiguratorStore((s) => s.setActiveSurface);
  const selectElement = useConfiguratorStore((s) => s.selectElement);
  const addTextElement = useConfiguratorStore((s) => s.addTextElement);
  const addImageElement = useConfiguratorStore((s) => s.addImageElement);
  const updateElement = useConfiguratorStore((s) => s.updateElement);
  const deleteElement = useConfiguratorStore((s) => s.deleteElement);
  const duplicateElement = useConfiguratorStore((s) => s.duplicateElement);
  const reorderElement = useConfiguratorStore((s) => s.reorderElement);
  const alignElement = useConfiguratorStore((s) => s.alignElement);
  const undo = useConfiguratorStore((s) => s.undo);
  const redo = useConfiguratorStore((s) => s.redo);
  const pushToast = useConfiguratorStore((s) => s.pushToast);

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);

  const [containerWidth, setContainerWidth] = useState(640);
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);

  const surfaceDef = useMemo(
    () => CANOPY_SURFACES.find((s) => s.id === activeSurface) ?? CANOPY_SURFACES[0],
    [activeSurface],
  );

  // Measure responsive stage width
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(Math.max(280, Math.floor(entry.contentRect.width)));
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const boardSize = useMemo(() => {
    const maxW = Math.max(260, containerWidth - 32);
    const maxH = 340;
    let w = maxW;
    let h = w / surfaceDef.aspectRatio;
    if (h > maxH) {
      h = maxH;
      w = h * surfaceDef.aspectRatio;
    }
    return { w: Math.round(w), h: Math.round(h) };
  }, [containerWidth, surfaceDef.aspectRatio]);

  const elements = useMemo(
    () => [...config.surfaces[activeSurface]].sort((a, b) => a.zIndex - b.zIndex),
    [config.surfaces, activeSurface],
  );

  const selectedElement: DesignElement | null = useMemo(
    () => elements.find((e) => e.id === selectedElementId) ?? null,
    [elements, selectedElementId],
  );

  // Attach Konva Transformer to currently selected node
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    if (!selectedElementId) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const targetNode = stage.findOne(`#${selectedElementId}`);
    if (targetNode) {
      tr.nodes([targetNode]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedElementId, elements, activeSurface]);

  const styleColors = useMemo(
    () =>
      resolveStyleColors(
        config.branding.style,
        config.branding.variant,
        config.colors.primary,
        config.colors.secondary,
      ),
    [config.branding.style, config.branding.variant, config.colors.primary, config.colors.secondary],
  );

  const isWallEnabled = (surfaceId: SurfaceId): boolean => {
    if (surfaceId === 'backWall') return config.walls.back !== 'none';
    if (surfaceId === 'leftWall') return config.walls.leftSide !== 'none';
    if (surfaceId === 'rightWall') return config.walls.rightSide !== 'none';
    if (surfaceId === 'frontWall') return config.walls.front !== 'none';
    return true;
  };

  const handleSaveDesign = async () => {
    setSaving(true);
    try {
      await configuratorApi.saveConfiguration(config);
      pushToast('success', `Saved design ${config.id} to server & local storage.`);
    } catch {
      pushToast('info', 'Saved locally (API unavailable).');
    } finally {
      setSaving(false);
    }
  };

  const boardBg =
    activeSurface === 'roof'
      ? styleColors.roofMode === 'secondary'
        ? config.colors.secondary
        : config.colors.primary
      : activeSurface.endsWith('Wall')
        ? config.branding.variant === 'B'
          ? config.colors.secondary
          : config.colors.primary
        : styleColors.valanceBg;

  const stageWidth = Math.round(boardSize.w * zoom);
  const stageHeight = Math.round(boardSize.h * zoom);

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-soft">
      {/* Surface Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/80 px-3 py-2.5">
        {CANOPY_SURFACES.map((surface) => {
          const count = config.surfaces[surface.id].filter((e) => e.visible).length;
          const active = activeSurface === surface.id;
          const wallEnabled = isWallEnabled(surface.id);
          return (
            <button
              key={surface.id}
              type="button"
              onClick={() => setActiveSurface(surface.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100 hover:text-slate-900',
                !wallEnabled && !active && 'opacity-65',
              )}
            >
              <span>{surface.shortLabel}</span>
              {count > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 text-[10px] font-bold',
                    active ? 'bg-amber-400 text-slate-900' : 'bg-slate-200 text-slate-700',
                  )}
                >
                  {count}
                </span>
              )}
              {surface.category === 'wall' && !wallEnabled && (
                <span className="text-[10px] font-normal opacity-75">(Off)</span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2D Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addTextElement(activeSurface)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Type className="h-3.5 w-3.5" />
            Add Text
          </button>

          {config.branding.logo && (
            <button
              type="button"
              onClick={() => addImageElement(activeSurface, config.branding.logo!)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Place Logo
            </button>
          )}

          <div className="mx-0.5 h-5 w-px bg-slate-200" />

          <button
            type="button"
            onClick={undo}
            disabled={historyPast.length === 0}
            title="Undo"
            aria-label="Undo 2D edit"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyFuture.length === 0}
            title="Redo"
            aria-label="Redo 2D edit"
            className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <div className="mx-0.5 h-5 w-px bg-slate-200" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            title="Zoom Out Canvas"
            aria-label="Zoom out 2D canvas"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[42px] text-center text-xs font-medium text-slate-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))}
            title="Zoom In Canvas"
            aria-label="Zoom in 2D canvas"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Fit to Canvas"
            aria-label="Fit 2D canvas"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Maximize className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {selectedElement && (
            <>
              <button
                type="button"
                onClick={() => alignElement(activeSurface, selectedElement.id, 'center-h')}
                title="Center Horizontally"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <AlignCenterHorizontal className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => alignElement(activeSurface, selectedElement.id, 'center-v')}
                title="Center Vertically"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <AlignCenterVertical className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => duplicateElement(activeSurface, selectedElement.id)}
                title="Duplicate Element"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => deleteElement(activeSurface, selectedElement.id)}
                title="Delete Element"
                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleSaveDesign}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Design'}
          </button>
        </div>
      </div>

      {/* Konva Interactive Canvas */}
      <div
        ref={stageContainerRef}
        className="checkerboard-bg flex min-h-[260px] items-center justify-center overflow-auto p-4"
      >
        <div className="rounded-lg border border-slate-300 shadow-panel">
          <Stage
            ref={stageRef}
            width={stageWidth}
            height={stageHeight}
            scaleX={zoom}
            scaleY={zoom}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'bg-surface') {
                selectElement(null);
              }
            }}
          >
            <Layer>
              {/* Surface Background */}
              <Rect
                name="bg-surface"
                x={0}
                y={0}
                width={boardSize.w}
                height={boardSize.h}
                fill={boardBg}
              />

              {/* Alternating Roof Triangles for Variant C */}
              {activeSurface === 'roof' && styleColors.roofMode === 'alternating' && (
                <Group listening={false}>
                  <Line
                    points={[boardSize.w / 2, boardSize.h / 2, 0, 0, boardSize.w, 0]}
                    closed
                    fill={config.colors.primary}
                  />
                  <Line
                    points={[boardSize.w / 2, boardSize.h / 2, boardSize.w, boardSize.h, 0, boardSize.h]}
                    closed
                    fill={config.colors.primary}
                  />
                  <Line
                    points={[boardSize.w / 2, boardSize.h / 2, 0, boardSize.h, 0, 0]}
                    closed
                    fill={config.colors.secondary}
                  />
                  <Line
                    points={[boardSize.w / 2, boardSize.h / 2, boardSize.w, 0, boardSize.w, boardSize.h]}
                    closed
                    fill={config.colors.secondary}
                  />
                </Group>
              )}

              {/* Valance Contrast Strip for Variant D / Team */}
              {activeSurface !== 'roof' && !activeSurface.endsWith('Wall') && styleColors.valanceBandBg && (
                <Rect
                  listening={false}
                  x={0}
                  y={boardSize.h * 0.84}
                  width={boardSize.w}
                  height={boardSize.h * 0.16}
                  fill={styleColors.valanceBandBg}
                />
              )}

              {/* Roof Seam Guides */}
              {activeSurface === 'roof' && (
                <Group listening={false}>
                  <Line
                    points={[0, 0, boardSize.w, boardSize.h]}
                    stroke="rgba(15,23,42,0.16)"
                    strokeWidth={1}
                    dash={[5, 5]}
                  />
                  <Line
                    points={[boardSize.w, 0, 0, boardSize.h]}
                    stroke="rgba(15,23,42,0.16)"
                    strokeWidth={1}
                    dash={[5, 5]}
                  />
                </Group>
              )}

              {/* Safe Print Area Guide */}
              <Rect
                listening={false}
                x={8}
                y={8}
                width={boardSize.w - 16}
                height={boardSize.h - 16}
                stroke="rgba(255,255,255,0.45)"
                strokeWidth={1}
                dash={[4, 4]}
              />

              {/* Design Elements */}
              {elements.map((el) =>
                el.type === 'text' ? (
                  <CanvasTextNode
                    key={el.id}
                    element={el}
                    boardW={boardSize.w}
                    boardH={boardSize.h}
                    onSelect={() => selectElement(el.id)}
                    onCommit={(patch) => updateElement(activeSurface, el.id, patch)}
                  />
                ) : (
                  <CanvasImageNode
                    key={el.id}
                    element={el}
                    boardW={boardSize.w}
                    boardH={boardSize.h}
                    onSelect={() => selectElement(el.id)}
                    onCommit={(patch) => updateElement(activeSurface, el.id, patch)}
                  />
                ),
              )}

              <Transformer
                ref={trRef}
                rotateEnabled
                keepRatio={selectedElement?.type === 'image'}
                borderStroke="#0f172a"
                anchorStroke="#0f172a"
                anchorFill="#f1b241"
                anchorSize={8}
                boundBoxFunc={(oldBox, newBox) => {
                  if (newBox.width < 18 || newBox.height < 14) return oldBox;
                  return newBox;
                }}
              />
            </Layer>
          </Stage>
        </div>
      </div>

      {/* Selected Element Properties & Layer Management */}
      <div className="grid gap-4 border-t border-slate-200 bg-slate-50/70 p-3.5 md:grid-cols-2">
        {/* Element Properties */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {selectedElement
                ? selectedElement.type === 'text'
                  ? 'Text Element Properties'
                  : 'Logo / Image Properties'
                : `Active Surface: ${surfaceDef.label}`}
            </h4>
            {selectedElement && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => alignElement(activeSurface, selectedElement.id, 'left')}
                  title="Align Left"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <AlignHorizontalJustifyStart className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => alignElement(activeSurface, selectedElement.id, 'right')}
                  title="Align Right"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <AlignHorizontalJustifyEnd className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => alignElement(activeSurface, selectedElement.id, 'top')}
                  title="Align Top"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <AlignVerticalJustifyStart className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => alignElement(activeSurface, selectedElement.id, 'bottom')}
                  title="Align Bottom"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  <AlignVerticalJustifyEnd className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {!selectedElement ? (
            <p className="text-xs text-slate-500">
              Click any element on the 2D canvas (or select a layer on the right) to move, resize,
              rotate, or customize its typography and coordinates.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {selectedElement.type === 'text' && (
                <>
                  <div>
                    <div className="mb-1 flex justify-between text-slate-600">
                      <label htmlFor="el-text-input">Text Content</label>
                      <span>{selectedElement.text.length}/36</span>
                    </div>
                    <input
                      id="el-text-input"
                      type="text"
                      maxLength={36}
                      value={selectedElement.text}
                      onChange={(e) =>
                        updateElement(activeSurface, selectedElement.id, {
                          text: e.target.value.slice(0, 36),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-slate-600">Font Family</label>
                      <select
                        value={selectedElement.fontFamily}
                        onChange={(e) =>
                          updateElement(activeSurface, selectedElement.id, {
                            fontFamily: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                      >
                        {FONT_FAMILIES.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-slate-600">Weight & Color</label>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedElement.fontWeight}
                          onChange={(e) =>
                            updateElement(activeSurface, selectedElement.id, {
                              fontWeight: e.target.value as FontWeightOption,
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        >
                          <option value="500">Medium</option>
                          <option value="600">SemiBold</option>
                          <option value="700">Bold</option>
                          <option value="800">ExtraBold</option>
                        </select>
                        <input
                          type="color"
                          aria-label="Text element color"
                          value={selectedElement.color}
                          onChange={(e) =>
                            updateElement(activeSurface, selectedElement.id, {
                              color: e.target.value.toUpperCase(),
                            })
                          }
                          className="h-7 w-9 shrink-0 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-slate-600">
                        Size ({Math.round(selectedElement.fontSize * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.08}
                        max={0.75}
                        step={0.02}
                        value={selectedElement.fontSize}
                        onChange={(e) =>
                          updateElement(activeSurface, selectedElement.id, {
                            fontSize: Number(e.target.value),
                          })
                        }
                        className="w-full accent-slate-900"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-slate-600">Align</label>
                      <div className="grid grid-cols-3 gap-1">
                        {(['left', 'center', 'right'] as TextAlignOption[]).map((al) => (
                          <button
                            key={al}
                            type="button"
                            onClick={() =>
                              updateElement(activeSurface, selectedElement.id, { align: al })
                            }
                            className={cn(
                              'rounded border py-1 text-[11px] font-medium capitalize',
                              selectedElement.align === al
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-600',
                            )}
                          >
                            {al}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Shared Spatial Controls (X, Y, Rotation, Opacity) */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">X (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(selectedElement.x * 100)}
                    onChange={(e) =>
                      updateElement(activeSurface, selectedElement.id, {
                        x: Math.max(0, Math.min(1, Number(e.target.value) / 100)),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">Y (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(selectedElement.y * 100)}
                    onChange={(e) =>
                      updateElement(activeSurface, selectedElement.id, {
                        y: Math.max(0, Math.min(1, Number(e.target.value) / 100)),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">Rotate (°)</label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={Math.round(selectedElement.rotation)}
                    onChange={(e) =>
                      updateElement(activeSurface, selectedElement.id, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">Opacity</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={Math.round(selectedElement.opacity * 100)}
                    onChange={(e) =>
                      updateElement(activeSurface, selectedElement.id, {
                        opacity: Math.max(0.1, Math.min(1, Number(e.target.value) / 100)),
                      })
                    }
                    className="w-full rounded border border-slate-300 px-1.5 py-1 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Layer Management */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Layers ({elements.length})
            </h4>
            <span className="text-[11px] text-slate-400">Normalized 0–1 coordinates</span>
          </div>
          {elements.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
              No elements on {surfaceDef.shortLabel}. Click &ldquo;Add Text&rdquo; or upload a logo.
            </div>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {[...elements].reverse().map((el) => {
                const isSelected = el.id === selectedElementId;
                return (
                  <div
                    key={el.id}
                    onClick={() => selectElement(el.id)}
                    className={cn(
                      'flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition',
                      isSelected
                        ? 'border-amber-400 bg-amber-50/80 text-slate-900'
                        : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                        {el.type === 'text' ? 'TXT' : 'IMG'}
                      </span>
                      <span className="truncate font-medium">
                        {el.type === 'text' ? el.text || '(Empty Text)' : el.name}
                      </span>
                    </div>
                    <div
                      className="flex shrink-0 items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateElement(activeSurface, el.id, { visible: !el.visible })
                        }
                        title={el.visible ? 'Hide layer' : 'Show layer'}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200"
                      >
                        {el.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderElement(activeSurface, el.id, 'forward')}
                        title="Move Forward"
                        className="rounded p-1 text-slate-500 hover:bg-slate-200"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderElement(activeSurface, el.id, 'backward')}
                        title="Move Backward"
                        className="rounded p-1 text-slate-500 hover:bg-slate-200"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteElement(activeSurface, el.id)}
                        title="Remove layer"
                        className="rounded p-1 text-red-500 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
