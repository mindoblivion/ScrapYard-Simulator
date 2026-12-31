import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  drainPendingParticleBursts,
  type ParticleBurstKind,
} from '../sim/particleEvents';
import { noRaycast } from './interactPick';
import { useGameStore } from '../sim/store';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  color: THREE.Color;
}

const MAX_PARTICLES = 64;

const BURST_COLORS: Record<ParticleBurstKind, THREE.Color[]> = {
  sparks: [new THREE.Color('#FDE047'), new THREE.Color('#FB923C'), new THREE.Color('#FFFFFF')],
  embers: [new THREE.Color('#F97316'), new THREE.Color('#EF4444'), new THREE.Color('#FACC15')],
  dust: [new THREE.Color('#9CA3AF'), new THREE.Color('#78716C')],
  cash: [new THREE.Color('#4ADE80'), new THREE.Color('#FBBF24')],
};

export function ParticleEffects() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const cursorRef = useRef(0);
  const slotsRef = useRef<ParticleSlot[]>(
    Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      life: 0,
      maxLife: 0.6,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      scale: 0.08,
      color: new THREE.Color('#FBBF24'),
    }))
  );

  const geom = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false,
      }),
    []
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (mesh) {
      dummy.position.set(0, -100, 0);
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = 0; i < MAX_PARTICLES; i += 1) {
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, slotsRef.current[i].color);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    return () => {
      geom.dispose();
      mat.dispose();
    };
  }, [geom, mat, dummy]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    const slots = slotsRef.current;

    const drained = drainPendingParticleBursts();
    // Particles & effects off (or Battery saver): drop new bursts; live ones fade out.
    // (Same rule as effectiveGraphics, read without allocating every frame.)
    const st = useGameStore.getState().settings;
    const incoming = st.effectsEnabled !== false && !st.batterySaver ? drained : [];
    for (const req of incoming) {
      const palette = BURST_COLORS[req.kind];
      for (let i = 0; i < req.count; i += 1) {
        const slot = slots[cursorRef.current];
        cursorRef.current = (cursorRef.current + 1) % MAX_PARTICLES;

        const angle = Math.random() * Math.PI * 2;
        const horiz = req.kind === 'dust' ? 0.8 + Math.random() * 1.4 : 1.0 + Math.random() * 2.4;
        slot.active = true;
        slot.life = 0;
        slot.maxLife = req.kind === 'embers' ? 0.9 + Math.random() * 0.5 : 0.45 + Math.random() * 0.35;
        slot.x = req.origin[0] + (Math.random() - 0.5) * 0.35;
        slot.y = req.origin[1] + 0.15 + Math.random() * 0.25;
        slot.z = req.origin[2] + (Math.random() - 0.5) * 0.35;
        slot.vx = Math.cos(angle) * horiz;
        slot.vz = Math.sin(angle) * horiz;
        slot.vy =
          req.kind === 'embers' || req.kind === 'cash'
            ? 1.8 + Math.random() * 1.8
            : req.kind === 'dust'
              ? 0.5 + Math.random() * 0.7
              : 2.2 + Math.random() * 2.4;
        slot.scale = req.kind === 'dust' ? 0.16 : 0.075;
        slot.color = palette[i % palette.length];
      }
    }

    let anyActive = false;
    for (let i = 0; i < MAX_PARTICLES; i += 1) {
      const p = slots[i];
      if (!p.active) continue;

      anyActive = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      p.vy -= 5.8 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.03, p.y + p.vy * dt);
      p.z += p.vz * dt;

      const fade = 1 - p.life / p.maxLife;
      const s = p.scale * fade;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.life * 4, p.life * 3, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, p.color);
    }

    if (anyActive || incoming.length > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geom, mat, MAX_PARTICLES]}
      frustumCulled={false}
      raycast={noRaycast}
    />
  );
}
