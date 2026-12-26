import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { useGameStore } from '../sim/store';
import {
  AUTO_SORT_CONVEYOR_POS,
  BALER_POS,
  CRUSHER_POS,
  DISMANTLING_BAY_POS,
  FOUNDRY_POS,
  MATERIAL_HANDLER_POS,
  WEIGHBRIDGE,
  WIRE_STRIPPER_POS,
  type Vec3,
} from '../sim/yardLayout';
import {
  EQUIPMENT_STATIONS,
  equipmentFileFor,
  equipmentFitScale,
  equipmentVisible,
  type EquipmentStation,
  type EquipmentStationId,
} from '../sim/equipmentModels';
import { noRaycast } from './interactPick';
import { useGfxTier } from './quality';

/**
 * Blender equipment in the yard (Walter approved wiring Dec 26, 2026).
 * Original models from assets/blender-equipment/, copied to
 * web/public/models/blender-equipment/ so Vite/Android ship them.
 *
 * Fallback contract: a procedural station is hidden ONLY after its GLB
 * has loaded and fitted successfully (see useEquipmentLoaded). While
 * loading, on a 404, or on degenerate bounds, the procedural station
 * stays fully visible and interactive — the game never shows a hole.
 * Tier swaps keep the old model mounted until the new variant loads.
 * `?machines=procedural` forces the old procedural-only yard.
 */
export const GLB_MACHINES_ENABLED = true;

export function glbMachinesEnabled(): boolean {
  try {
    if (typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('machines') === 'procedural') {
      return false;
    }
  } catch {
    /* fall through to the flag */
  }
  return GLB_MACHINES_ENABLED;
}

/* Per-station loaded registry: YardWorld hides a procedural station
   only when its replacement is actually on screen. */
const loadedStations = new Set<EquipmentStationId>();
const loadedListeners = new Set<() => void>();
function setStationLoaded(id: EquipmentStationId, loaded: boolean) {
  const had = loadedStations.has(id);
  if (loaded === had) return;
  if (loaded) loadedStations.add(id);
  else loadedStations.delete(id);
  loadedListeners.forEach((fn) => fn());
}
export function useEquipmentLoaded(id: EquipmentStationId): boolean {
  return useSyncExternalStore(
    (fn) => {
      loadedListeners.add(fn);
      return () => loadedListeners.delete(fn);
    },
    () => loadedStations.has(id),
    () => false
  );
}

const cache = new Map<string, Promise<GLTF>>();

function loadMachine(file: string): Promise<GLTF> {
  let p = cache.get(file);
  if (!p) {
    const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${base}models/blender-equipment/${file}.glb`);
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

const STATION_POS: Record<EquipmentStationId, Vec3> = {
  stripper: WIRE_STRIPPER_POS,
  baler: BALER_POS,
  crane: MATERIAL_HANDLER_POS,
  crusher: CRUSHER_POS,
  foundry: FOUNDRY_POS,
  forklift: [0, 0, 0], // follows the driven forklift
  conveyor: AUTO_SORT_CONVEYOR_POS,
  weighbridge: [(WEIGHBRIDGE.minX + WEIGHBRIDGE.maxX) / 2, 0, (WEIGHBRIDGE.minZ + WEIGHBRIDGE.maxZ) / 2],
  // North edge of the dismantling bay, clear of the car/fluid station.
  shear: [DISMANTLING_BAY_POS[0] + 1.2, 0, DISMANTLING_BAY_POS[2] - 4.6],
};

function EquipmentModel({ station, delayMs }: { station: EquipmentStation; delayMs: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);
  const level = useGameStore((s) =>
    station.upgradeId ? (s.upgrades[station.upgradeId] ?? 0) : 0
  );
  const file = equipmentFileFor(station, level);
  const followForklift = station.id === 'forklift';

  useEffect(() => {
    let cancelled = false;
    // Stagger loads so first paint / first shift never waits on 6 MB of
    // GLBs; procedural stations cover the gap.
    const timer = setTimeout(() => {
      loadMachine(file)
        .then((gltf) => {
          if (cancelled) return;
          const scene = gltf.scene.clone(true);
          scene.traverse((node) => {
            const mesh = node as THREE.Mesh;
            if (mesh.isMesh) {
              mesh.castShadow = true;
              mesh.receiveShadow = false; // mobile: one shadow pass is enough
              mesh.raycast = noRaycast; // picking stays on procedural meshes
            }
          });
          // Scale pass: fit rotated XZ bounds into the station footprint,
          // centre on the station, ground at y=0.
          scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(scene);
          const size = box.getSize(new THREE.Vector3());
          const c = Math.abs(Math.cos(station.rotationY));
          const s = Math.abs(Math.sin(station.rotationY));
          const scale = equipmentFitScale(
            size.x * c + size.z * s,
            size.x * s + size.z * c,
            station.footprint
          );
          if (scale === null) return; // fallback: procedural stays
          const centre = box.getCenter(new THREE.Vector3());
          scene.position.set(-centre.x, -box.min.y, -centre.z);
          const holder = new THREE.Group();
          holder.rotation.y = station.rotationY;
          holder.add(scene);
          const fitted = new THREE.Group();
          fitted.scale.setScalar(scale);
          fitted.add(holder);
          setModel(fitted);
          setStationLoaded(station.id, true);
        })
        .catch(() => undefined); // fallback: procedural station stays
    }, delayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, station.id]);

  useEffect(
    () => () => setStationLoaded(station.id, false),
    [station.id]
  );

  useFrame(() => {
    if (followForklift && groupRef.current) {
      const forklift = useGameStore.getState().forklift;
      groupRef.current.position.set(forklift.position[0], forklift.position[1], forklift.position[2]);
      groupRef.current.rotation.y = forklift.rotationY;
    }
  });

  if (!model) return null;
  return (
    <group
      ref={groupRef}
      name={`equipment_${station.id}`}
      position={STATION_POS[station.id]}
      userData={{ noBatch: true }}
    >
      <primitive object={model} />
    </group>
  );
}

/** All Blender equipment stations (core first, dressing staggered). */
export function GlbMachines() {
  const gfxTier = useGfxTier();
  const upgrades = useGameStore((s) => s.upgrades);
  return (
    <group name="blender_equipment">
      {EQUIPMENT_STATIONS.filter((station) =>
        equipmentVisible(
          station,
          station.upgradeId ? (upgrades[station.upgradeId] ?? 0) : 0,
          gfxTier
        )
      ).map((station, i) => (
        <EquipmentModel key={station.id} station={station} delayMs={i * 120} />
      ))}
    </group>
  );
}
