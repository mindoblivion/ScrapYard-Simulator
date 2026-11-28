import { useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';
import { Atmosphere } from './Atmosphere';
import { PostFX } from './PostFX';
import { resolveQuality } from '../sim/quality';

function DropPreviewMarker({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const heldItemId = useGameStore((s) => s.heldItemId);
  const [pos, setPos] = useState<[number, number, number] | null>(null);

  useFrame(() => {
    if (!heldItemId) {
      if (pos !== null) setPos(null);
      return;
    }
    const p = dropPointRef.current;
    if (p) {
      setPos([p[0], p[1] + 0.03, p[2]]);
    } else if (pos !== null) {
      setPos(null);
    }
  });

  if (!heldItemId || !pos) return null;

  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.22, 0.3, 24]} />
      <meshBasicMaterial color="#F59E0B" transparent opacity={0.85} />
    </mesh>
  );
}

export function GameCanvas({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const fpsCap = useGameStore((s) => s.settings.fpsCap);
  const qualityTier = useGameStore((s) => s.settings.graphicsQuality);
  const quality = resolveQuality(qualityTier, fpsCap);
  const [hostPaused, setHostPaused] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onPause = () => {
      setHostPaused(true);
      void useGameStore.getState().persistNow();
    };
    const onResume = () => {
      setHostPaused(false);
    };
    const onVisibility = () => {
      if (document.hidden) {
        onPause();
      } else {
        onResume();
      }
    };

    window.__onHostPause = onPause;
    window.__onHostResume = onResume;
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.__onHostPause = undefined;
      window.__onHostResume = undefined;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (contextLost) {
    return (
      <div className="context-lost-banner">
        Restoring 3D Scrapyard Graphics...
      </div>
    );
  }

  return (
    <Canvas
      key={qualityTier}
      shadows={quality.shadows}
      dpr={[1, quality.maxDpr]}
      frameloop={hostPaused ? 'never' : 'always'}
      camera={{ fov: 64, near: 0.1, far: 110, position: [0, 1.65, 5.5] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (e: Event) => {
          e.preventDefault();
          setContextLost(true);
          void useGameStore.getState().persistNow();
        };
        const handleRestored = () => {
          setContextLost(false);
        };
        canvas.addEventListener('webglcontextlost', handleLost, false);
        canvas.addEventListener('webglcontextrestored', handleRestored, false);
      }}
    >
      <color attach="background" args={['#b0aa9e']} />
      <fog attach="fog" args={['#b3ada1', 20, 78]} />

      {/* Overcast late-afternoon light: warm low sun, cool sky fill */}
      <hemisphereLight args={['#c3d1e0', '#4b4136', 0.55]} />
      <ambientLight color="#7c8794" intensity={0.28} />
      <directionalLight
        position={[18, 24, 10]}
        intensity={2.35}
        color="#ffd9b0"
        castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
        shadow-camera-near={2}
        shadow-camera-far={72}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <directionalLight
        position={[-14, 9, -12]}
        intensity={0.32}
        color="#a7bccf"
      />

      <Atmosphere />
      <YardWorld />
      <ScrapObjects />
      <PlayerRig dropPointRef={dropPointRef} />
      <DropPreviewMarker dropPointRef={dropPointRef} />
      {quality.postFx && <PostFX />}
    </Canvas>
  );
}
