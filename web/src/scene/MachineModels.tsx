import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { useGameStore } from '../sim/store';
import {
  BALER_POS,
  CRUSHER_POS,
  FOUNDRY_POS,
  MATERIAL_HANDLER_POS,
  WIRE_STRIPPER_POS,
} from '../sim/yardLayout';
import { noRaycast } from './interactPick';

/**
 * Rigged GLB yard machines (original low-poly models, one 2 s looping
 * machine/drive clip each; meshopt-compressed like the human kits, decoded
 * with the MeshoptDecoder already in the bundle).
 *
 * DEFAULT OFF — this is a visual trial, not a swap. The procedural stations
 * carry state-driven animation, control panels, interact/drop-surface
 * meshes, lights and audio cues that the GLBs do not, and the GLB
 * footprints differ from the procedural pads, so replacing them blind
 * would regress gameplay. Flip GLB_MACHINES_ENABLED (or append
 * `?machines=glb` on web) to preview: the procedural stations stay mounted
 * (sim ticks, interact tags and drop surfaces keep working — raycasting
 * ignores `visible`) but are hidden, and each GLB stands at the same
 * position/rotation as its procedural group at native scale. Scale,
 * facing and clip behaviour in that preview are the device-verdict items
 * before any real swap.
 */
export const GLB_MACHINES_ENABLED = false;

export function glbMachinesEnabled(): boolean {
  try {
    if (typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('machines') === 'glb') {
      return true;
    }
  } catch {
    /* fall through to the flag */
  }
  return GLB_MACHINES_ENABLED;
}

const cache = new Map<string, Promise<GLTF>>();

function loadMachine(file: string): Promise<GLTF> {
  let p = cache.get(file);
  if (!p) {
    const base = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(`${base}models/${file}.glb`);
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}

function MachineModel({
  file,
  position,
  rotationY = 0,
  followForklift = false,
}: {
  file: string;
  position: [number, number, number];
  rotationY?: number;
  followForklift?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadMachine(file)
      .then((gltf) => {
        if (cancelled) return;
        const scene = gltf.scene.clone(true);
        scene.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            // Decorative only: picking stays on the procedural station's
            // interact/drop-surface meshes underneath.
            mesh.raycast = noRaycast;
          }
        });
        if (gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(scene);
          mixer.clipAction(gltf.animations[0]).setLoop(THREE.LoopRepeat, Infinity).play();
          mixerRef.current = mixer;
        }
        setModel(scene);
      })
      .catch(() => undefined); // procedural station is the fallback
    return () => {
      cancelled = true;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
    };
  }, [file]);

  useFrame((_, delta) => {
    if (followForklift && groupRef.current) {
      const forklift = useGameStore.getState().forklift;
      groupRef.current.position.set(forklift.position[0], forklift.position[1], forklift.position[2]);
      // GLB forks point -Z; the procedural forklift (and its heading) is +Z.
      groupRef.current.rotation.y = forklift.rotationY + Math.PI;
      // Drive clip (wheels + fork lift) scales with road speed.
      mixerRef.current?.update(delta * Math.min(Math.abs(forklift.speed) / 4, 1.25));
    } else {
      mixerRef.current?.update(delta);
    }
  });

  if (!model) return null;
  return (
    <group
      ref={groupRef}
      name={`glb_${file}`}
      position={position}
      rotation={[0, rotationY, 0]}
      userData={{ noBatch: true }}
    >
      <primitive object={model} />
    </group>
  );
}

/** All six GLB machines at their procedural stations' transforms. */
export function GlbMachines() {
  return (
    <group name="glb_machines">
      <MachineModel file="wire_stripper" position={WIRE_STRIPPER_POS} rotationY={Math.PI / 2} />
      <MachineModel file="hydraulic_baler" position={BALER_POS} rotationY={Math.PI / 2} />
      <MachineModel file="material_handler_crane" position={MATERIAL_HANDLER_POS} />
      <MachineModel file="vehicle_crusher_sc120" position={CRUSHER_POS} rotationY={-Math.PI / 2} />
      <MachineModel file="foundry_furnace" position={FOUNDRY_POS} />
      <MachineModel file="industrial_forklift" position={[0, 0, 0]} followForklift />
    </group>
  );
}
