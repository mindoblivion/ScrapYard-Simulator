import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { noRaycast } from './interactPick';

/**
 * Original Blender hero props (Dec 13 + wave-2 Dec 18 + wave-3 Dec 19, 2026): floodlight towers, a
 * strapped scrap-bale stack, a horizontal oil tank and a roofed tire
 * rack filling the neighbourhood gaps the Kenney/KayKit/Quaternius
 * dressing left at the yard corners. All OUTSIDE the yard fence
 * (YARD_EXTENTS x ±29.5, z -21.5..19.5) and clear of the south gates,
 * so no gameplay, interact, drop-surface or traffic path is touched.
 * The GLB machine trial (MachineModels, default off) is untouched.
 *
 * Original geometry built in Blender 5.2.3 (scripted primitives, flat
 * PBR palette, ground origin, authored at real-world scale so
 * scale: 1), meshopt-compressed with the decoder already in the
 * bundle (same path as KenneyProps/Cc0Props). Decorative only:
 * raycast disabled, castShadow off, failed load leaves the spot
 * empty. Facing is first-pass — device verdict item.
 */

type Placement = {
  file: string;
  position: [number, number, number];
  rotationY?: number;
  scale: number;
};

const PLACEMENTS: Placement[] = [
  // NW / NE corners: floodlight towers watching the yard (lamp faces
  // authored toward +Z in glTF space after Blender Y-up export, so
  // rotationY turns them back toward the fence)
  { file: 'floodlight_tower', position: [-32.5, 0, -26], rotationY: Math.PI * 0.85, scale: 1 },
  { file: 'floodlight_tower', position: [32.5, 0, -26], rotationY: Math.PI * 1.15, scale: 1 },
  // West verge, south of the Kenney factory lot
  { file: 'oil_tank', position: [-32, 0, 12], rotationY: Math.PI / 2, scale: 1 },
  // East verge, south of the container/trees
  { file: 'scrap_bale_stack', position: [32, 0, 11], rotationY: -0.35, scale: 1 },
  { file: 'tire_rack', position: [32.5, 0, -20.5], rotationY: Math.PI / 2, scale: 1 },
  // Wave-2 (Dec 18): water tower west verge, container stack east verge,
  // weighbridge north verge, pipe bundle south-west corner. All outside
  // the fence, clear of the Dec 13 spots above; verify against
  // Cc0Props/KenneyProps spots on current main before placing.
  { file: 'water_tower_w2', position: [-37, 0, -12], rotationY: Math.PI / 2, scale: 1 },
  { file: 'container_stack_w2', position: [36.5, 0, -3], rotationY: Math.PI / 2, scale: 1 },
  { file: 'weighbridge_w2', position: [0, 0, -28.5], rotationY: 0, scale: 1 },
  { file: 'pipe_bundle_w2', position: [-35, 0, 23], rotationY: 0.4, scale: 1 },
  // Wave-3 (Dec 19): textured originals — yard worker figures, office
  // trailer (north-west corner), stacked cars (north-east verge),
  // billboard (north verge, face toward the yard). All outside the
  // fence, clear of the Dec 13 / wave-2 spots above, the south gates,
  // and the Cc0Props/KenneyProps spots on main (verified Dec 20: the
  // first-pass trailer spot overlapped Kenney factory/machine + hopper
  // and the car stack overlapped the Cc0 SUV, so both moved, same
  // rotation); facing/scale are first-pass, Walter device verdict.
  // GLB machine trial untouched.
  { file: 'office_trailer_w3', position: [-37, 0, -29], rotationY: Math.PI / 2, scale: 1 },
  { file: 'car_stack_w3', position: [38, 0, -27], rotationY: -0.5, scale: 1 },
  { file: 'billboard_sign_w3', position: [16, 0, -29.5], rotationY: Math.PI, scale: 1 },
  { file: 'yard_worker_w3', position: [-31.5, 0, 5.5], rotationY: Math.PI / 2, scale: 1 },
  { file: 'yard_worker_w3', position: [33.5, 0, 15.5], rotationY: -Math.PI / 2, scale: 1 },
  { file: 'yard_worker_w3', position: [-5, 0, -25.5], rotationY: 0.4, scale: 1 },
];

const cache = new Map<string, Promise<GLTF>>();

function loadProp(file: string): Promise<GLTF> {
  let p = cache.get(file);
  if (!p) {
    const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${base}models/blender/${file}.glb`);
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

function BlenderProp({ file, position, rotationY = 0, scale }: Placement) {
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

export function BlenderProps() {
  return (
    <group name="blender_props">
      {PLACEMENTS.map((p, i) => (
        <BlenderProp key={`${p.file}-${i}`} {...p} />
      ))}
    </group>
  );
}
