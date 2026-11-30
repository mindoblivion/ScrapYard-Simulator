import { useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';
import { ParticleEffects } from './ParticleEffects';
import { Atmosphere } from './Atmosphere';
import { PostFX } from './PostFX';
import { SHIFT_DURATION_SECONDS } from '../sim/simulatorSystems';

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

function ShiftAtmosphere() {
  const remaining = useGameStore((s) => s.shiftTimeRemainingSec);
  const ratio = Math.max(0, Math.min(1, remaining / SHIFT_DURATION_SECONDS));

  // Morning (#9FB3C6) -> Midday (#A9C4DC) -> Dusk (#C58C68)
  const skyColor =
    ratio < 0.25
      ? '#BA8B6E'
      : ratio < 0.55
        ? '#B3B8BF'
        : '#9FB3C6';
  const sunColor = ratio < 0.25 ? '#FFD4A8' : '#FFF5E4';
  const sunIntensity = ratio < 0.25 ? 1.45 : 1.75;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 46, 132]} />
      <hemisphereLight args={['#DDEBF7', '#5E5346', ratio < 0.25 ? 0.72 : 0.85]} />
      <directionalLight
        position={[26, 40, 22]}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-near={2}
        shadow-camera-far={130}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
      />
    </>
  );
}

export function GameCanvas({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const fpsCap = useGameStore((s) => s.settings.fpsCap);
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
      shadows
      dpr={fpsCap === 30 ? [1, 1] : [1, 1.5]}
      frameloop={hostPaused ? 'never' : 'always'}
      camera={{ fov: 64, near: 0.1, far: 220, position: [-3.5, 1.65, 13] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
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
      <ShiftAtmosphere />
      <Atmosphere />
      <YardWorld />
      <ScrapObjects />
      <ParticleEffects />
      <PlayerRig dropPointRef={dropPointRef} />
      <DropPreviewMarker dropPointRef={dropPointRef} />
      <PostFX />
    </Canvas>
  );
}
