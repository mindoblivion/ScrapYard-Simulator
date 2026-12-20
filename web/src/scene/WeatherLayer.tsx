import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { weatherDef } from '../sim/weather';

/**
 * Rain for wet shift days (sim/weather.ts). A cheap point cloud that follows
 * the player and wraps vertically, so it reads as weather without any
 * per-drop collision or lighting work. Purely visual; the market/foundry
 * effect of rain lives in the sim.
 */
const COUNT = 900;
const SPAN = 34;
const HEIGHT = 16;

export function WeatherLayer() {
  const weather = useGameStore((s) => s.weather);
  const rain = weatherDef(weather).rain;
  return rain ? <Rain /> : null;
}

function Rain() {
  const pointsRef = useRef<THREE.Points>(null);
  const groupRef = useRef<THREE.Group>(null);
  const drops = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * SPAN;
      positions[i * 3 + 1] = Math.random() * HEIGHT;
      positions[i * 3 + 2] = (Math.random() - 0.5) * SPAN;
    }
    return positions;
  }, []);

  useFrame((_, dt) => {
    const points = pointsRef.current;
    const group = groupRef.current;
    if (!points || !group) return;
    const player = useGameStore.getState().playerPosition;
    // Snap the cloud to the player so the rain follows the yard walk.
    group.position.set(Math.round(player[0]), 0, Math.round(player[2]));
    const attr = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const fall = Math.min(0.25, dt) * 14;
    for (let i = 1; i < arr.length; i += 3) {
      arr[i] -= fall;
      if (arr[i] < 0) arr[i] += HEIGHT;
    }
    attr.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <points ref={pointsRef} frustumCulled={false} raycast={() => null}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[drops, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#BFD7EA"
          size={0.07}
          sizeAttenuation
          transparent
          opacity={0.65}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
