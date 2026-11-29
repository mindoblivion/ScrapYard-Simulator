import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import {
  adaptiveDprStep,
  detectDeviceTier,
  resolveGraphicsProfile,
} from '../sim/quality';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';
import { Atmosphere } from './Atmosphere';
import { PostFX } from './PostFX';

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

/**
 * Drives the render loop on demand at the player's frame cap. `frameloop`
 * "demand" leaves the GPU idle between frames, which is the biggest battery and
 * heat win on low-end phones — a 30 FPS cap really renders 30 frames a second
 * instead of drawing every display refresh.
 */
function FramePacer({ fps, paused }: { fps: number; paused: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (paused) return;
    const interval = Math.max(8, 1000 / fps - 1);
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last >= interval) {
        last = now;
        invalidate();
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fps, paused, invalidate]);

  return null;
}

/**
 * Steps the render resolution down when frames stop fitting the budget. It only
 * ever lowers the ratio, so a slow device settles on a stable resolution
 * instead of oscillating between sharp and soft every few seconds.
 */
function AdaptiveResolution({
  minDpr,
  targetFps,
}: {
  minDpr: number;
  targetFps: number;
}) {
  const setDpr = useThree((state) => state.setDpr);
  const gl = useThree((state) => state.gl);
  const windowRef = useRef({ elapsedMs: 0, frames: 0, slowWindows: 0 });

  useFrame((_, delta) => {
    const w = windowRef.current;
    w.elapsedMs += delta * 1000;
    w.frames += 1;
    if (w.elapsedMs < 1200 || w.frames < 10) return;

    const average = w.elapsedMs / w.frames;
    w.elapsedMs = 0;
    w.frames = 0;

    const current = gl.getPixelRatio();
    const next = adaptiveDprStep(current, average, targetFps, minDpr);
    if (next >= current - 0.001) {
      w.slowWindows = 0;
      return;
    }

    // Two consecutive slow windows before dropping resolution: a single window
    // can just be a texture upload or a level-up hitch.
    w.slowWindows += 1;
    if (w.slowWindows >= 2) {
      w.slowWindows = 0;
      setDpr(next);
    }
  });

  return null;
}

/**
 * Watches the live WebGL context so a GPU reset (common on low-end Android when
 * memory is tight) shows the restoring overlay instead of a frozen picture. The
 * listeners belong to this canvas only — a quality change mounts a new one.
 */
function ContextRecovery({
  onLost,
  onRestored,
}: {
  onLost: () => void;
  onRestored: () => void;
}) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    const handleRestored = () => onRestored();
    canvas.addEventListener('webglcontextlost', handleLost, false);
    canvas.addEventListener('webglcontextrestored', handleRestored, false);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost, false);
      canvas.removeEventListener('webglcontextrestored', handleRestored, false);
    };
  }, [gl, onLost, onRestored]);

  return null;
}

export function GameCanvas({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const fpsCap = useGameStore((s) => s.settings.fpsCap);
  const graphicsQuality = useGameStore(
    (s) => s.settings.graphicsQuality ?? 'auto'
  );
  const [hostPaused, setHostPaused] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const detectedTier = useMemo(() => detectDeviceTier(), []);
  const profile = useMemo(
    () => resolveGraphicsProfile(graphicsQuality, detectedTier),
    [graphicsQuality, detectedTier]
  );
  // A new renderer is needed when the profile changes antialias/precision, so
  // the Canvas is remounted per tier instead of patched in place.
  const glConfig = useMemo(
    () => ({
      antialias: profile.antialias,
      powerPreference: profile.powerPreference,
      precision: profile.precision,
      stencil: false,
      toneMapping: THREE.ACESFilmicToneMapping,
      toneMappingExposure: 1.0,
    }),
    [profile]
  );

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

  // The canvas stays mounted while the context is restored; replacing it would
  // make the restore event impossible to receive.
  const handleContextLost = useCallback(() => {
    setContextLost(true);
    void useGameStore.getState().persistNow();
  }, []);
  const handleContextRestored = useCallback(() => setContextLost(false), []);

  return (
    <>
      <Canvas
        key={profile.tier}
        shadows={profile.shadows}
        dpr={profile.dpr}
        frameloop={hostPaused ? 'never' : 'demand'}
        camera={{ fov: 64, near: 0.1, far: 110, position: [0, 1.65, 5.5] }}
        gl={glConfig}
      >
        <ContextRecovery
          onLost={handleContextLost}
          onRestored={handleContextRestored}
        />
        <FramePacer fps={fpsCap} paused={hostPaused} />
        <AdaptiveResolution minDpr={profile.minDpr} targetFps={fpsCap} />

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
          shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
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

        <Atmosphere ibl={profile.environmentLighting} />
        <YardWorld />
        <ScrapObjects />
        <PlayerRig dropPointRef={dropPointRef} />
        <DropPreviewMarker dropPointRef={dropPointRef} />
        {profile.postProcessing && (
          <PostFX blur={profile.postBlur} samples={profile.postSamples} />
        )}
      </Canvas>

      {contextLost && (
        <div className="context-lost-banner overlay">
          Restoring 3D Scrapyard Graphics...
        </div>
      )}
    </>
  );
}
