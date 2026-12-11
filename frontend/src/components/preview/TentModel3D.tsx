import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ConfigurationData, getSizeSpec } from '@configurator/shared';
import {
  composeCanopyUvCanvas,
  composeWallCanvas,
} from '../../services/three/tentTextureComposer';

const FT_TO_METERS = 0.3048;

const gltfPromiseCache = new Map<string, Promise<GLTF>>();

function loadGlbCached(url: string): Promise<GLTF> {
  const existing = gltfPromiseCache.get(url);
  if (existing) return existing;

  const loader = new GLTFLoader();
  const promise = new Promise<GLTF>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve(gltf),
      undefined,
      (err) => {
        gltfPromiseCache.delete(url);
        reject(err);
      },
    );
  });
  gltfPromiseCache.set(url, promise);
  return promise;
}

interface PreparedTentRig {
  root: THREE.Group;
  fabricMaterial: THREE.MeshStandardMaterial | null;
  innerFabricMaterial: THREE.MeshStandardMaterial | null;
  frameObjects: THREE.Object3D[];
  rawBox: THREE.Box3;
  eaveRatioY: number;
}

interface TentModel3DProps {
  config: ConfigurationData;
  textureVersion: number;
  onLoadStateChange?: (loading: boolean, error: string | null) => void;
}

export function TentModel3D({ config, textureVersion, onLoadStateChange }: TentModel3DProps) {
  const sizeSpec = useMemo(() => getSizeSpec(config.size), [config.size]);
  const [rig, setRig] = useState<PreparedTentRig | null>(null);

  const canopyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canopyTextureRef = useRef<THREE.CanvasTexture | null>(null);

  const wallTexturesRef = useRef<Record<'backWall' | 'leftWall' | 'rightWall' | 'frontWall', {
    canvas: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
  }> | null>(null);

  // Lazy-load & clone GLB model when modelUrl changes (never reloads on color/text changes)
  useEffect(() => {
    let cancelled = false;
    onLoadStateChange?.(true, null);

    loadGlbCached(sizeSpec.modelUrl)
      .then((gltf) => {
        if (cancelled) return;

        const clonedRoot = gltf.scene.clone(true);
        const rawBox = new THREE.Box3().setFromObject(clonedRoot);
        let fabricMaterial: THREE.MeshStandardMaterial | null = null;
        let innerFabricMaterial: THREE.MeshStandardMaterial | null = null;
        const frameObjects: THREE.Object3D[] = [];
        let fabricMinY = rawBox.min.y;

        clonedRoot.traverse((obj) => {
          const lowerName = obj.name.toLowerCase();
          if (lowerName.includes('leg') || lowerName.includes('mechanism')) {
            frameObjects.push(obj);
          }

          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;

            const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
            const mapped = materials.map((mat) => {
              if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
              if (mat.name === 'fabric_Mat') {
                const cloned = mat.clone();
                cloned.color.set('#FFFFFF');
                cloned.roughness = 0.78;
                cloned.metalness = 0.02;
                cloned.side = THREE.DoubleSide;
                fabricMaterial = cloned;
                return cloned;
              }
              if (mat.name === 'Inner_fabric') {
                const cloned = mat.clone();
                cloned.roughness = 0.85;
                cloned.metalness = 0;
                cloned.side = THREE.DoubleSide;
                innerFabricMaterial = cloned;
                return cloned;
              }
              // Preserve Metal_mat untouched for realistic aluminum frame
              return mat;
            });

            obj.material = Array.isArray(obj.material) ? mapped : mapped[0];

            if (lowerName.includes('fabric')) {
              const fabricBox = new THREE.Box3().setFromObject(obj);
              fabricMinY = fabricBox.min.y;
            }
          }
        });

        const rawHeight = Math.max(0.1, rawBox.max.y - rawBox.min.y);
        const eaveRatioY = Math.max(0.35, Math.min(0.6, (fabricMinY - rawBox.min.y) / rawHeight));

        setRig((prev) => {
          if (prev) {
            prev.fabricMaterial?.dispose();
            prev.innerFabricMaterial?.dispose();
          }
          return {
            root: clonedRoot,
            fabricMaterial,
            innerFabricMaterial,
            frameObjects,
            rawBox,
            eaveRatioY,
          };
        });
        onLoadStateChange?.(false, null);
      })
      .catch((err) => {
        if (cancelled) return;
        onLoadStateChange?.(
          false,
          err instanceof Error ? err.message : `Failed to load 3D model ${sizeSpec.modelUrl}`,
        );
      });

    return () => {
      cancelled = true;
    };
  }, [sizeSpec.modelUrl, onLoadStateChange]);

  // Dispose textures on unmount
  useEffect(() => {
    return () => {
      canopyTextureRef.current?.dispose();
      if (wallTexturesRef.current) {
        Object.values(wallTexturesRef.current).forEach((entry) => entry.texture.dispose());
      }
    };
  }, []);

  // Compute real-world scaling from GLB raw dimensions -> target tent dimensions in meters
  const transform = useMemo(() => {
    const targetW = sizeSpec.widthFt * FT_TO_METERS;
    const targetD = sizeSpec.depthFt * FT_TO_METERS;
    const targetH = sizeSpec.peakHeightFt * FT_TO_METERS;

    if (!rig) {
      return {
        scale: [1, 1, 1] as [number, number, number],
        position: [0, 0, 0] as [number, number, number],
        targetW,
        targetD,
        targetH,
        eaveH: targetH * 0.48,
      };
    }

    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rig.rawBox.getSize(rawSize);
    rig.rawBox.getCenter(rawCenter);

    const sx = targetW / Math.max(0.1, rawSize.x);
    const sy = targetH / Math.max(0.1, rawSize.y);
    const sz = targetD / Math.max(0.1, rawSize.z);
    const eaveH = targetH * rig.eaveRatioY;

    const baseOffsetY = -rig.rawBox.min.y * sy;
    const canopyOnlyShiftY = config.setupType === 'canopy-only' ? -(eaveH - 0.18) : 0;

    return {
      scale: [sx, sy, sz] as [number, number, number],
      position: [-rawCenter.x * sx, baseOffsetY + canopyOnlyShiftY, -rawCenter.z * sz] as [
        number,
        number,
        number,
      ],
      targetW,
      targetD,
      targetH,
      eaveH,
    };
  }, [rig, sizeSpec, config.setupType]);

  // Toggle frame visibility for Canopy + Frame vs Canopy Only
  useEffect(() => {
    if (!rig) return;
    const showFrame = config.setupType === 'canopy-frame';
    for (const obj of rig.frameObjects) {
      obj.visible = showFrame;
    }
    if (rig.innerFabricMaterial) {
      rig.innerFabricMaterial.color.set(config.colors.secondary);
      rig.innerFabricMaterial.needsUpdate = true;
    }
  }, [rig, config.setupType, config.colors.secondary]);

  // Synchronize 2D surface designs & colors onto GLB `fabric_Mat` CanvasTexture
  useEffect(() => {
    if (!rig?.fabricMaterial) return;
    let cancelled = false;

    if (!canopyCanvasRef.current) {
      canopyCanvasRef.current = document.createElement('canvas');
    }

    composeCanopyUvCanvas(config, sizeSpec.sourceAssetName, canopyCanvasRef.current, 1024).then(
      (canvas) => {
        if (cancelled || !rig.fabricMaterial) return;
        if (!canopyTextureRef.current) {
          const tex = new THREE.CanvasTexture(canvas);
          tex.flipY = false;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 8;
          canopyTextureRef.current = tex;
        }
        canopyTextureRef.current.needsUpdate = true;
        if (rig.fabricMaterial.map !== canopyTextureRef.current) {
          rig.fabricMaterial.map = canopyTextureRef.current;
          rig.fabricMaterial.needsUpdate = true;
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [rig, config, sizeSpec.sourceAssetName, textureVersion]);

  // Initialize wall texture instances once
  const wallMaterials = useMemo(() => {
    if (!wallTexturesRef.current) {
      const makeEntry = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 700;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        return { canvas, texture };
      };
      wallTexturesRef.current = {
        backWall: makeEntry(),
        leftWall: makeEntry(),
        rightWall: makeEntry(),
        frontWall: makeEntry(),
      };
    }
    const entries = wallTexturesRef.current;
    return {
      backWall: new THREE.MeshStandardMaterial({
        map: entries.backWall.texture,
        roughness: 0.82,
        metalness: 0.02,
        side: THREE.FrontSide,
      }),
      leftWall: new THREE.MeshStandardMaterial({
        map: entries.leftWall.texture,
        roughness: 0.82,
        metalness: 0.02,
        side: THREE.FrontSide,
      }),
      rightWall: new THREE.MeshStandardMaterial({
        map: entries.rightWall.texture,
        roughness: 0.82,
        metalness: 0.02,
        side: THREE.FrontSide,
      }),
      frontWall: new THREE.MeshStandardMaterial({
        map: entries.frontWall.texture,
        roughness: 0.82,
        metalness: 0.02,
        side: THREE.FrontSide,
      }),
      unprintedBacking: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.88,
        metalness: 0,
        side: THREE.FrontSide,
      }),
    };
  }, []);

  // Dispose wall materials on unmount
  useEffect(() => {
    return () => {
      Object.values(wallMaterials).forEach((m) => m.dispose());
    };
  }, [wallMaterials]);

  // Paint wall textures whenever active walls, colors, or wall surfaces change
  useEffect(() => {
    const entries = wallTexturesRef.current;
    if (!entries) return;
    let cancelled = false;

    const activeWalls: Array<{
      id: 'backWall' | 'leftWall' | 'rightWall' | 'frontWall';
      enabled: boolean;
    }> = [
      { id: 'backWall', enabled: config.walls.back !== 'none' },
      { id: 'leftWall', enabled: config.walls.leftSide !== 'none' },
      { id: 'rightWall', enabled: config.walls.rightSide !== 'none' },
      { id: 'frontWall', enabled: config.walls.front !== 'none' },
    ];

    Promise.all(
      activeWalls
        .filter((w) => w.enabled)
        .map(async (w) => {
          await composeWallCanvas(config, w.id, entries[w.id].canvas, 1024, 700);
          if (!cancelled) {
            entries[w.id].texture.needsUpdate = true;
          }
        }),
    );

    return () => {
      cancelled = true;
    };
  }, [config, textureVersion]);

  const wallW = transform.targetW * 0.985;
  const wallD = transform.targetD * 0.985;
  const fullH = Math.max(0.8, transform.eaveH * 1.02);
  const halfH = fullH * 0.48;

  return (
    <group>
      {rig && (
        <primitive object={rig.root} scale={transform.scale} position={transform.position} />
      )}

      {/* Custom Modular Fabric Walls (outer printed face + single-sided blank liner or double-sided print) */}
      {config.setupType === 'canopy-frame' && config.walls.back !== 'none' && (
        <group
          position={[
            0,
            (config.walls.back === 'half' ? halfH : fullH) / 2,
            -transform.targetD / 2 + 0.025,
          ]}
          rotation={[0, Math.PI, 0]}
        >
          <mesh castShadow receiveShadow material={wallMaterials.backWall}>
            <planeGeometry args={[wallW, config.walls.back === 'half' ? halfH : fullH]} />
          </mesh>
          <mesh
            receiveShadow
            position={[0, 0, -0.004]}
            rotation={[0, Math.PI, 0]}
            material={
              config.walls.printType === 'double-sided'
                ? wallMaterials.backWall
                : wallMaterials.unprintedBacking
            }
          >
            <planeGeometry args={[wallW, config.walls.back === 'half' ? halfH : fullH]} />
          </mesh>
        </group>
      )}

      {config.setupType === 'canopy-frame' && config.walls.front !== 'none' && (
        <group
          position={[
            0,
            (config.walls.front === 'half' ? halfH : fullH) / 2,
            transform.targetD / 2 - 0.025,
          ]}
        >
          <mesh castShadow receiveShadow material={wallMaterials.frontWall}>
            <planeGeometry args={[wallW, config.walls.front === 'half' ? halfH : fullH]} />
          </mesh>
          <mesh
            receiveShadow
            position={[0, 0, -0.004]}
            rotation={[0, Math.PI, 0]}
            material={
              config.walls.printType === 'double-sided'
                ? wallMaterials.frontWall
                : wallMaterials.unprintedBacking
            }
          >
            <planeGeometry args={[wallW, config.walls.front === 'half' ? halfH : fullH]} />
          </mesh>
        </group>
      )}

      {config.setupType === 'canopy-frame' && config.walls.leftSide !== 'none' && (
        <group
          position={[
            -transform.targetW / 2 + 0.025,
            (config.walls.leftSide === 'half' ? halfH : fullH) / 2,
            0,
          ]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <mesh castShadow receiveShadow material={wallMaterials.leftWall}>
            <planeGeometry args={[wallD, config.walls.leftSide === 'half' ? halfH : fullH]} />
          </mesh>
          <mesh
            receiveShadow
            position={[0, 0, -0.004]}
            rotation={[0, Math.PI, 0]}
            material={
              config.walls.printType === 'double-sided'
                ? wallMaterials.leftWall
                : wallMaterials.unprintedBacking
            }
          >
            <planeGeometry args={[wallD, config.walls.leftSide === 'half' ? halfH : fullH]} />
          </mesh>
        </group>
      )}

      {config.setupType === 'canopy-frame' && config.walls.rightSide !== 'none' && (
        <group
          position={[
            transform.targetW / 2 - 0.025,
            (config.walls.rightSide === 'half' ? halfH : fullH) / 2,
            0,
          ]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <mesh castShadow receiveShadow material={wallMaterials.rightWall}>
            <planeGeometry args={[wallD, config.walls.rightSide === 'half' ? halfH : fullH]} />
          </mesh>
          <mesh
            receiveShadow
            position={[0, 0, -0.004]}
            rotation={[0, Math.PI, 0]}
            material={
              config.walls.printType === 'double-sided'
                ? wallMaterials.rightWall
                : wallMaterials.unprintedBacking
            }
          >
            <planeGeometry args={[wallD, config.walls.rightSide === 'half' ? halfH : fullH]} />
          </mesh>
        </group>
      )}
    </group>
  );
}
