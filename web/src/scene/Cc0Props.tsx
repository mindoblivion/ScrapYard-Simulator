import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { noRaycast } from './interactPick';

/**
 * KayKit + Quaternius CC0 neighbourhood dressing (Dec 13, 2026), beyond
 * the Kenney set in KenneyProps: city buildings, street lights, parked
 * cars, a north-side train and neighbouring resource stock, all OUTSIDE
 * the yard fence (YARD_EXTENTS x ±29.5, z -21.5..19.5) and clear of the
 * south vehicle gate (x -1.8..9.8), pedestrian gate (x -5.8..-4.2) and
 * customer spawn, so no gameplay, interact, drop-surface or traffic
 * path is touched.
 *
 * Models are curated from KayKit City Builder Bits 1.0 and Resource
 * Bits 1.0 (Kay Lousberg, CC0 — pack page + License.txt verified) and
 * the Quaternius Cars / Public Transport packs (CC0 — pack page License
 * field; Cars License.txt verified; QAL packs are not used). Converted
 * to GLB in Blender, atlas downsampled to 256, meshopt-compressed with
 * the decoder already in the bundle (same path as KenneyProps).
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
  // North: train behind the Kenney industrial skyline (authored origin
  // sits 1.05 m above its wheels, hence the y offset at scale 1.3)
  { file: 'quaternius/train', position: [-4, 1.37, -48], rotationY: Math.PI / 2, scale: 1.3 },
  // East / west city buildings beyond the Kenney lots
  { file: 'kaykit/building-a', position: [42, 0, -12], rotationY: -0.2, scale: 5 },
  { file: 'kaykit/building-c', position: [-42, 0, -24], rotationY: 0.15, scale: 4.5 },
  // West neighbouring resource stock (beyond the Kenney factory lot)
  { file: 'kaykit/iron-stack', position: [-42, 0, -2], scale: 1.8 },
  { file: 'kaykit/copper-stack', position: [-42, 0, 3], scale: 2 },
  { file: 'kaykit/fuel-barrels', position: [-41, 0, 8], rotationY: 0.4, scale: 1.6 },
  // East verge stock
  { file: 'kaykit/planks', position: [40, 0, 2], rotationY: 0.5, scale: 1.8 },
  { file: 'kaykit/iron-stack', position: [40, 0, -18], rotationY: 0.9, scale: 1.5 },
  // South street, clear of both gates and the customer spawn
  { file: 'kaykit/streetlight', position: [-20, 0, 22.5], scale: 5 },
  { file: 'kaykit/streetlight', position: [21, 0, 22.5], scale: 5 },
  { file: 'kaykit/trafficlight', position: [15, 0, 23], scale: 4 },
  { file: 'quaternius/traffic-light', position: [-14, 0, 23], scale: 1.6 },
  { file: 'quaternius/car', position: [-25, 0, 26.5], rotationY: Math.PI / 2, scale: 1 },
  { file: 'quaternius/taxi', position: [27, 0, 26.5], rotationY: Math.PI / 2, scale: 1 },
  { file: 'kaykit/car-hatchback', position: [-34, 0, 24], rotationY: Math.PI / 2, scale: 3.8 },
  { file: 'kaykit/car-stationwagon', position: [34, 0, 26], rotationY: Math.PI / 2, scale: 3.8 },
  { file: 'quaternius/suv', position: [36, 0, 18], rotationY: 0.4, scale: 1 },
];

const cache = new Map<string, Promise<GLTF>>();

function loadProp(file: string): Promise<GLTF> {
  let p = cache.get(file);
  if (!p) {
    const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${base}models/cc0/${file}.glb`);
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

function Cc0Prop({ file, position, rotationY = 0, scale }: Placement) {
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

export function Cc0Props() {
  return (
    <group name="cc0_props">
      {PLACEMENTS.map((p, i) => (
        <Cc0Prop key={`${p.file}-${i}`} {...p} />
      ))}
    </group>
  );
}
