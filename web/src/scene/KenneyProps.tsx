import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { noRaycast } from './interactPick';

/**
 * Kenney CC0 neighbourhood dressing (Dec 13, 2026): industrial skyline,
 * neighbouring factory lot, street vehicles/barriers and trees, all
 * OUTSIDE the yard fence (YARD_EXTENTS x ±29.5, z -21.5..19.5) so no
 * gameplay, interact, drop-surface or traffic path is touched.
 *
 * Models are curated from the official Kenney Factory / City Kit
 * Industrial / City Kit Roads / Car / Nature kits (CC0, License.txt
 * verified in each zip; see docs/LICENSE-LEDGER.md), meshopt-compressed
 * with the decoder already in the bundle (same path as MachineModels).
 * Decorative only: raycast disabled, castShadow off (outside the yard
 * shadow focus), and a failed load simply leaves the spot empty.
 * Scale/facing are first-pass from model bounds — device verdict item.
 */

type Placement = {
  file: string;
  position: [number, number, number];
  rotationY?: number;
  scale: number;
};

const PLACEMENTS: Placement[] = [
  // North industrial skyline
  { file: 'industrial/building-a', position: [-24, 0, -38], scale: 7 },
  { file: 'industrial/building-c', position: [-6, 0, -41], rotationY: 0.15, scale: 7 },
  { file: 'industrial/chimney-large', position: [8, 0, -37], scale: 6 },
  { file: 'industrial/water-tower', position: [20, 0, -36], scale: 5 },
  { file: 'industrial/detail-tank-large', position: [31, 0, -34], scale: 4 },
  // West neighbouring factory lot
  { file: 'factory/conveyor-long', position: [-38, 0, -8], rotationY: Math.PI / 2, scale: 3 },
  { file: 'factory/machine', position: [-38, 0, -1], rotationY: Math.PI / 2, scale: 2.5 },
  { file: 'factory/hopper-square', position: [-37, 0, 5], scale: 2.5 },
  { file: 'factory/robot-arm-a', position: [-38, 0, 11], rotationY: -Math.PI / 2, scale: 2.5 },
  { file: 'factory/crane-magnet', position: [-36, 0, -14], scale: 3 },
  // East container + trees/rocks
  { file: 'industrial/shipping-container-a', position: [37, 0, -6], rotationY: 0.4, scale: 7 },
  { file: 'nature/tree_oak', position: [35, 0, 10], scale: 4 },
  { file: 'nature/tree_pineTallA', position: [36, 0, 16], scale: 4 },
  { file: 'nature/rock_largeA', position: [34, 0, -16], rotationY: 0.7, scale: 3 },
  { file: 'nature/tree_oak', position: [-35, 0, 18], rotationY: 1.2, scale: 3.5 },
  { file: 'nature/rock_largeA', position: [-34, 0, -20], rotationY: -0.5, scale: 2.5 },
  // South street (clear of the vehicle/pedestrian gates)
  { file: 'car/garbage-truck', position: [17, 0.51, 27], rotationY: Math.PI / 2, scale: 1.7 },
  { file: 'car/sedan', position: [-16, 0.51, 26], rotationY: Math.PI / 2, scale: 1.7 },
  { file: 'roads/dumpster', position: [25, 0, 23], rotationY: -0.3, scale: 5 },
  { file: 'roads/construction-barrier', position: [11, 0, 22.5], scale: 7 },
  { file: 'roads/construction-barrier', position: [13, 0, 22.5], scale: 7 },
  { file: 'roads/construction-cone', position: [10, 0, 21.5], scale: 8 },
  { file: 'roads/construction-cone', position: [14, 0, 21.5], scale: 8 },
];

const cache = new Map<string, Promise<GLTF>>();

function loadProp(file: string): Promise<GLTF> {
  let p = cache.get(file);
  if (!p) {
    const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${base}models/kenney/${file}.glb`);
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

function KenneyProp({ file, position, rotationY = 0, scale }: Placement) {
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadProp(file)
      .then((gltf) => {
        if (cancelled) return;
        const scene = gltf.scene.clone(true);
        scene.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            mesh.raycast = noRaycast;
          }
        });
        setModel(scene);
      })
      .catch(() => undefined); // dressing only; absence is the fallback
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (!model) return null;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

export function KenneyProps() {
  return (
    <group name="kenney_props">
      {PLACEMENTS.map((p, i) => (
        <KenneyProp key={`${p.file}-${i}`} {...p} />
      ))}
    </group>
  );
}
