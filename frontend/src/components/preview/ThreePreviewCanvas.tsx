import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Camera,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getSizeSpec } from '@configurator/shared';
import { CameraPresetView, useConfiguratorStore } from '../../store/useConfiguratorStore';
import { TentModel3D } from './TentModel3D';
import { getSceneController, registerSceneController } from '../../services/three/screenshotCapture';
import { cn } from '../../utils/cn';

function getCameraCoords(
  view: CameraPresetView,
  spanFt: number,
): { pos: [number, number, number]; target: [number, number, number] } {
  const dist = Math.max(4.5, spanFt * 0.58);
  const centerY = Math.max(1.0, spanFt * 0.14);
  switch (view) {
    case 'front':
      return { pos: [0, centerY + 0.35, dist * 1.15], target: [0, centerY, 0] };
    case 'back':
      return { pos: [0, centerY + 0.35, -dist * 1.15], target: [0, centerY, 0] };
    case 'side':
      return { pos: [dist * 1.15, centerY + 0.35, 0], target: [0, centerY, 0] };
    case 'left':
      return { pos: [-dist * 1.15, centerY + 0.35, 0], target: [0, centerY, 0] };
    case 'top':
      return { pos: [0, dist * 1.25, 0.01], target: [0, centerY, 0] };
    case 'iso':
    default:
      return { pos: [dist * 0.85, centerY + dist * 0.42, dist * 0.92], target: [0, centerY, 0] };
  }
}

interface CameraControllerProps {
  cameraView: CameraPresetView;
  spanFt: number;
}

function CameraController({ cameraView, spanFt }: CameraControllerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl, scene } = useThree();

  const applyView = useCallback(
    (view: CameraPresetView) => {
      const { pos, target } = getCameraCoords(view, spanFt);
      camera.position.set(pos[0], pos[1], pos[2]);
      if (controlsRef.current) {
        controlsRef.current.target.set(target[0], target[1], target[2]);
        controlsRef.current.update();
      } else {
        camera.lookAt(target[0], target[1], target[2]);
      }
      gl.render(scene, camera);
    },
    [camera, gl, scene, spanFt],
  );

  useEffect(() => {
    applyView(cameraView);
  }, [cameraView, applyView]);

  useEffect(() => {
    registerSceneController({
      captureCurrentView: () => {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      },
      jumpToView: (view) => applyView(view),
      zoomBy: (factor) => {
        const ctrl = controlsRef.current;
        if (!ctrl) return;
        const offset = new THREE.Vector3().subVectors(camera.position, ctrl.target);
        offset.multiplyScalar(factor);
        const len = offset.length();
        if (len >= 2.2 && len <= 22) {
          camera.position.copy(ctrl.target).add(offset);
          ctrl.update();
        }
      },
      captureViews: async () => {
        const savedPos = camera.position.clone();
        const savedTarget = controlsRef.current?.target.clone() ?? new THREE.Vector3(0, 1.2, 0);

        const grab = async (view: CameraPresetView): Promise<string> => {
          applyView(view);
          await new Promise((r) => requestAnimationFrame(() => r(null)));
          gl.render(scene, camera);
          return gl.domElement.toDataURL('image/png');
        };

        const hero3d = await grab('iso');
        const front = await grab('front');
        const side = await grab('side');
        const top = await grab('top');
        const back = await grab('back');

        camera.position.copy(savedPos);
        if (controlsRef.current) {
          controlsRef.current.target.copy(savedTarget);
          controlsRef.current.update();
        }
        gl.render(scene, camera);

        return { hero3d, front, side, top, back };
      },
    });

    return () => registerSceneController(null);
  }, [applyView, camera, gl, scene]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.2}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2 - 0.03}
    />
  );
}

interface ThreePreviewCanvasProps {
  compact?: boolean;
}

export function ThreePreviewCanvas({ compact = false }: ThreePreviewCanvasProps) {
  const config = useConfiguratorStore((s) => s.config);
  const textureVersion = useConfiguratorStore((s) => s.textureVersion);
  const cameraView = useConfiguratorStore((s) => s.cameraView);
  const setCameraView = useConfiguratorStore((s) => s.setCameraView);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showNotice, setShowNotice] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeSpec = useMemo(() => getSizeSpec(config.size), [config.size]);
  const spanFt = Math.max(sizeSpec.widthFt, sizeSpec.depthFt);

  const handleLoadStateChange = useCallback((loading: boolean, error: string | null) => {
    setIsLoading(loading);
    setLoadError(error);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const viewButtons: { id: CameraPresetView; label: string }[] = [
    { id: 'iso', label: '3D' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'top', label: 'Top' },
    { id: 'back', label: 'Back' },
  ];

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/80 shadow-inner',
        compact ? 'h-[360px] sm:h-[430px]' : 'h-[400px] sm:h-[500px] lg:h-[calc(100vh-12.5rem)] lg:min-h-[520px]',
      )}
    >
      {/* Top-Left Scene Controls Pill (Zoom + Camera Views + Reset + Fullscreen) */}
      <div className="absolute left-2.5 top-2.5 z-20 flex max-w-[calc(100%-1.25rem)] flex-wrap items-center gap-0.5 rounded-xl border border-slate-200/90 bg-white/95 p-1 shadow-soft backdrop-blur sm:left-3 sm:top-3 sm:gap-1">
        <button
          type="button"
          onClick={() => getSceneController()?.zoomBy(0.84)}
          aria-label="Zoom in 3D view"
          title="Zoom In"
          className="rounded-lg p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:p-1.5"
        >
          <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <button
          type="button"
          onClick={() => getSceneController()?.zoomBy(1.18)}
          aria-label="Zoom out 3D view"
          title="Zoom Out"
          className="rounded-lg p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:p-1.5"
        >
          <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        {viewButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setCameraView(btn.id)}
            className={cn(
              'rounded-lg px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs',
              cameraView === btn.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )}
          >
            {btn.label}
          </button>
        ))}
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={() => setCameraView('iso')}
          aria-label="Reset camera"
          title="Reset Camera"
          className="rounded-lg p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:p-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Toggle fullscreen preview"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
          className="rounded-lg p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:p-1.5"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          )}
        </button>
      </div>

      {/* Top-Right Directional Preview Notice */}
      {showNotice && (
        <div className="absolute right-3 top-3 z-20 hidden max-w-xs items-start gap-2 rounded-xl bg-slate-900/90 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur sm:flex">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p className="leading-snug">
            <span className="font-semibold text-white">Live 2D/3D Sync:</span> Colors, artwork &
            walls update in real time on the GLB model.
          </p>
          <button
            type="button"
            onClick={() => setShowNotice(false)}
            aria-label="Dismiss preview notice"
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-Left GLB Asset & Size Mapping Badge */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur">
          <Camera className="h-3.5 w-3.5 text-amber-600" />
          {sizeSpec.label} ·{' '}
          {sizeSpec.mappingMode === 'exact'
            ? `Exact GLB (${sizeSpec.sourceAssetName})`
            : `Adapted from ${sizeSpec.sourceAssetName}`}
        </span>
        {config.setupType === 'canopy-only' && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 shadow-sm">
            Canopy Only (Frame Hidden)
          </span>
        )}
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-100/75 backdrop-blur-sm">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-300 border-t-amber-500" />
          <p className="mt-3 text-xs font-semibold text-slate-700">
            Loading {sizeSpec.sourceAssetName} 3D model...
          </p>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/90 p-6">
          <div className="max-w-sm rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-800">
            <p className="font-semibold">3D Model Load Error</p>
            <p className="mt-1 text-xs">{loadError}</p>
          </div>
        </div>
      )}

      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.1, far: 100 }}
      >
        <color attach="background" args={['#eef2f6']} />
        <ambientLight intensity={0.65} />
        <directionalLight
          castShadow
          position={[6, 10, 7]}
          intensity={1.35}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={30}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <directionalLight position={[-5, 4, -5]} intensity={0.45} />

        {/* Offline procedural studio reflections for Metal_mat */}
        <Environment resolution={256}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer form="rect" intensity={2.2} position={[0, 5, -9]} scale={[10, 4, 1]} />
            <Lightformer form="rect" intensity={1.4} position={[-5, 2, 4]} scale={[6, 3, 1]} />
            <Lightformer form="rect" intensity={1.6} position={[6, 2, 4]} scale={[6, 3, 1]} />
          </group>
        </Environment>

        <TentModel3D
          config={config}
          textureVersion={textureVersion}
          onLoadStateChange={handleLoadStateChange}
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.38}
          scale={Math.max(8, spanFt * 0.75)}
          blur={2.2}
          far={4}
        />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <circleGeometry args={[18, 64]} />
          <shadowMaterial opacity={0.12} />
        </mesh>

        <CameraController cameraView={cameraView} spanFt={spanFt} />
      </Canvas>
    </div>
  );
}
