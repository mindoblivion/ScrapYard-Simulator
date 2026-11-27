import { useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';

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
      camera={{ fov: 64, near: 0.1, far: 110, position: [0, 1.65, 5.5] }}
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
      <color attach="background" args={['#9FB3C6']} />
      <fog attach="fog" args={['#9FB3C6', 24, 62]} />

      <hemisphereLight args={['#DDEBF7', '#5E5346', 0.85]} />
      <directionalLight
        position={[14, 22, 12]}
        intensity={1.75}
        color="#FFF5E4"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={2}
        shadow-camera-far={60}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />

      <YardWorld />
      <ScrapObjects />
      <PlayerRig dropPointRef={dropPointRef} />
      <DropPreviewMarker dropPointRef={dropPointRef} />
    </Canvas>
  );
}
