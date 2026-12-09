import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';
import { ParticleEffects } from './ParticleEffects';
import { Atmosphere } from './Atmosphere';
import { PostFX } from './PostFX';
import { SHIFT_DURATION_SECONDS } from '../sim/simulatorSystems';
import { getSkyPreset, getSunDirection, useGfxTier } from './quality';
import { SKY_PALETTES } from './surfaces';
import { SHADOW_PRUNE_RADIUS, shouldPruneShadowCaster } from './shadowPrune';
import { viewDistanceParams } from '../sim/settingsModel';
import { renderStats } from './renderStats';

function DropPreviewMarker({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const heldItemId = useGameStore((s) => s.heldItemId);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (!heldItemId) {
      mesh.visible = false;
      return;
    }
    const p = dropPointRef.current;
    if (p) {
      mesh.visible = true;
      mesh.position.set(p[0], p[1] + 0.03, p[2]);
    } else {
      mesh.visible = false;
    }
  });

  if (!heldItemId) return null;

  return (
    <mesh ref={meshRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <ringGeometry args={[0.22, 0.3, 24]} />
      <meshBasicMaterial color="#F59E0B" transparent opacity={0.85} />
    </mesh>
  );
}

/** Half-width of the sun's shadow box, in metres, centred on the player. */
const SHADOW_BOX_HALF = 18;

/**
 * Sun, sky fill and distance haze. Default preset is a warm late-afternoon sun
 * low in the sky (long, soft shadows); the optional overcast preset (code flag,
 * see quality.ts) swaps to a soft, high diffuse key under a cloud deck.
 * The light still warms and dims toward the end of the shift as before.
 * Shadow resolution / filtering is gated by the graphics tier.
 */
function ShiftAtmosphere() {
  const remaining = useGameStore((s) => s.shiftTimeRemainingSec);
  const ratio = Math.max(0, Math.min(1, remaining / SHIFT_DURATION_SECONDS));
  const tier = useGfxTier();
  const preset = useMemo(() => getSkyPreset(), []);
  const sun = useMemo(() => getSunDirection(preset), [preset]);
  const overcast = preset === 'overcast';
  const dusk = ratio < 0.25;

  const lightRef = useRef<THREE.DirectionalLight>(null);
  const hazeColor = SKY_PALETTES[preset].haze;

  const sunColor = overcast ? '#E9ECEF' : dusk ? '#FFB879' : '#FFD9A6';
  const sunIntensity = overcast ? 1.1 : dusk ? 2.6 : 3.3;
  const hemiIntensity = overcast ? 0.85 : dusk ? 0.5 : 0.6;
  const shadowSize = tier === 'high' ? 2048 : 1024;
  const viewDistance = useGameStore((s) => s.settings.viewDistance);
  const shadowsOn = useGameStore((s) => s.settings.shadowsEnabled !== false);
  const vd = viewDistanceParams(viewDistance);
  const fogScale = vd.fogFar / 185;
  const dist = 70;
  const camera = useThree((s) => s.camera);

  // The shadow map covers a box around the player instead of the whole yard:
  // the same 1024 px then spans ~36 m instead of 80 m, so contact shadows are
  // roughly twice as sharp for exactly the same per-frame cost. The box centre
  // is snapped to the shadow texel grid, otherwise the edges of every shadow
  // crawl as the player walks.
  const shadowTexel = (SHADOW_BOX_HALF * 2) / shadowSize;
  useFrame(() => {
    const l = lightRef.current;
    if (!l) return;
    const cx = Math.round(camera.position.x / shadowTexel) * shadowTexel;
    const cz = Math.round(camera.position.z / shadowTexel) * shadowTexel;
    l.target.position.set(cx, 0, cz);
    l.target.updateMatrixWorld();
    l.position.set(cx + sun[0] * dist, sun[1] * dist - 1, cz + sun[2] * dist - 1);
  });

  return (
    <>
      <fog attach="fog" args={[hazeColor, (overcast ? 26 : 34) * fogScale, (overcast ? 150 : 185) * fogScale]} />
      <hemisphereLight
        args={[overcast ? '#D7DCE0' : '#D6DCE4', overcast ? '#5B5852' : '#7A6450', hemiIntensity]}
      />
      <directionalLight
        key={`sun-${tier}`}
        ref={lightRef}
        position={[sun[0] * dist, sun[1] * dist - 1, sun[2] * dist - 1]}
        intensity={sunIntensity}
        color={sunColor}
        castShadow={shadowsOn}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.00035}
        shadow-normalBias={0.025}
        shadow-radius={overcast ? 6 : 3}
        shadow-blurSamples={tier === 'high' ? 12 : 8}
        shadow-camera-near={2}
        shadow-camera-far={150}
        shadow-camera-left={-SHADOW_BOX_HALF}
        shadow-camera-right={SHADOW_BOX_HALF}
        shadow-camera-top={SHADOW_BOX_HALF}
        shadow-camera-bottom={-SHADOW_BOX_HALF}
      />
    </>
  );
}

/**
 * The existing "30 fps" setting previously only lowered the pixel ratio; with
 * the heavier visuals it now also paces rendering to ~30 Hz (frameloop
 * 'demand' + invalidate) to save battery and heat on low-end phones. All
 * per-frame logic is delta-time based, so behaviour is unchanged.
 */
function FrameLimiter({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const interval = 1000 / fps;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      if (t - last >= interval - 2) {
        last = t;
        invalidate();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fps, invalidate]);
  return null;
}

/**
 * Low tier only: stop small meshes (bolts, cans, knobs, small scrap pieces,
 * machine trim) from rendering into the shadow map. At 1024 px over the 36 m
 * player-following sun box a shadow texel is ~3.5 cm, so casters under ~0.5 m
 * leave only a small soft blob, yet each one is a full extra draw call in the
 * shadow pass. Research
 * (Firecrawl run 46553391137: digitalstrategyforce.com, threejsroadmap.com
 * "Draw Calls: The Silent Killer") ranks draw-call count as the main mobile
 * WebGL cost. Large casters (sheds, stacks, machines, forklift, people) keep
 * their shadows. Re-scans every 1.5 s so newly spawned scrap is covered, and
 * restores everything if the tier leaves 'low'.
 */
const DEBUG_HOOKS = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');
const SHADOW_PRUNE_RADIUS_M = SHADOW_PRUNE_RADIUS;
function LowTierShadowPruner({ enabled }: { enabled: boolean }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pruned = new Set<THREE.Mesh>();
    const sphere = new THREE.Sphere();
    const scale = new THREE.Vector3();
    const scan = () => {
      scene.updateMatrixWorld();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.castShadow || pruned.has(m) || !m.geometry) return;
        if (shouldPruneShadowCaster(m, sphere, scale, SHADOW_PRUNE_RADIUS_M)) {
          m.castShadow = false;
          pruned.add(m);
        }
      });
    };
    if (!enabled) return undefined;
    scan();
    const id = window.setInterval(scan, 1500);
    return () => {
      window.clearInterval(id);
      for (const m of pruned) m.castShadow = true;
      pruned.clear();
    };
  }, [scene, enabled]);
  return null;
}

/**
 * Trades resolution for smoothness on phones that cannot hold 60 fps: after a
 * slow 2 s window the render scale steps down (never below 0.75), and it creeps
 * back up once frames are fast again. Only runs in the 60 fps mode — the 30 fps
 * mode is paced deliberately and must not be mistaken for a slow GPU.
 */
function AdaptiveResolution({
  enabled,
  onScale,
}: {
  enabled: boolean;
  onScale: (scale: number) => void;
}) {
  const acc = useRef({ time: 0, frames: 0, scale: 1, emitted: 1 });
  useFrame((_, delta) => {
    const s = acc.current;
    if (!enabled) {
      if (s.scale !== 1) {
        s.scale = 1;
        s.emitted = 1;
        onScale(1);
      }
      return;
    }
    s.time += delta;
    s.frames += 1;
    if (s.time < 2) return;
    const avg = s.time / s.frames;
    s.time = 0;
    s.frames = 0;
    const next =
      avg > 0.021 ? Math.max(0.75, s.scale - 0.12) : avg < 0.0175 ? Math.min(1, s.scale + 0.06) : s.scale;
    s.scale = next;
    if (Math.abs(next - s.emitted) > 0.001) {
      s.emitted = next;
      onScale(next);
    }
  });
  return null;
}

/** Counts rendered frames for the optional FPS overlay. */
function FrameCount() {
  useFrame(() => {
    renderStats.frames += 1;
  });
  return null;
}

/** Live field-of-view setting (the Canvas camera prop only applies on mount). */
function CameraFov({ fov }: { fov: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, fov]);
  return null;
}

/** Applies tier-dependent renderer settings (exposure, shadow filter). */
function RendererTuning() {
  const { gl, camera } = useThree();
  const tier = useGfxTier();
  const preset = useMemo(() => getSkyPreset(), []);
  const brightness = useGameStore((s) => s.settings.brightness ?? 1);
  const shadowsOn = useGameStore((s) => s.settings.shadowsEnabled !== false);
  const viewDistance = useGameStore((s) => s.settings.viewDistance);
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.far = viewDistanceParams(viewDistance).far;
    cam.updateProjectionMatrix();
  }, [camera, viewDistance]);
  useEffect(() => {
    if (gl.shadowMap.enabled !== shadowsOn) {
      gl.shadowMap.enabled = shadowsOn;
      gl.shadowMap.needsUpdate = true;
    }
  }, [gl, shadowsOn]);
  useEffect(() => {
    gl.toneMappingExposure = (preset === 'overcast' ? 1.12 : 1.0) * brightness;
    const nextType = tier === 'low' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    if (gl.shadowMap.type !== nextType) {
      gl.shadowMap.type = nextType;
      gl.shadowMap.needsUpdate = true;
    }
  }, [gl, tier, preset, brightness]);
  return null;
}

export function GameCanvas({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  const tier = useGfxTier();
  const fpsCap = useGameStore((s) => s.settings.fpsCap);
  const renderScale = useGameStore((s) => s.settings.renderScale ?? 1);
  const fov = useGameStore((s) => s.settings.fov ?? 64);
  const [hostPaused, setHostPaused] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  // Bumped to remount <Canvas> with a fresh WebGL context when the old one is
  // lost and the browser does not hand it back on its own.
  const [canvasKey, setCanvasKey] = useState(0);
  const restoreTimer = useRef<number | null>(null);

  // The host lifecycle (autosave, pause menu, audio) is owned by App; the canvas
  // only stops rendering while the app is in the background.
  useEffect(() => {
    const onPause = () => setHostPaused(true);
    const onResume = () => setHostPaused(false);
    window.addEventListener('scrapyard:hostpause', onPause);
    window.addEventListener('scrapyard:hostresume', onResume);
    return () => {
      window.removeEventListener('scrapyard:hostpause', onPause);
      window.removeEventListener('scrapyard:hostresume', onResume);
      if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
    };
  }, []);

  const [autoScale, setAutoScale] = useState(1);
  const maxDpr = (tier === 'low' ? 1 : tier === 'medium' ? 1.25 : 1.5) * renderScale * autoScale;
  const dpr: [number, number] = [Math.min(1, maxDpr), maxDpr];

  return (
    <>
    <Canvas
      key={canvasKey}
      shadows
      dpr={dpr}
      frameloop={hostPaused ? 'never' : fpsCap === 30 ? 'demand' : 'always'}
      camera={{ fov, near: 0.1, far: 220, position: [-3.5, 1.65, 13] }}
      gl={{
        // Medium/high render through the post chain's own multisampled target,
        // so a multisampled default framebuffer would be pure overhead there.
        antialias: tier === 'low',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
      onCreated={({ gl, scene }) => {
        const canvas = gl.domElement;
        if (DEBUG_HOOKS) {
          // `?debug` only: lets the perf harness read renderer.info and walk the scene.
          const w = window as unknown as { __scrapyardGl?: THREE.WebGLRenderer; __scrapyardScene?: THREE.Scene };
          w.__scrapyardGl = gl;
          w.__scrapyardScene = scene;
        }
        const handleLost = (e: Event) => {
          // preventDefault tells the browser we can restore; save first so nothing is lost.
          e.preventDefault();
          setContextLost(true);
          void useGameStore.getState().persistNow();
          // If the GPU does not give the context back within a few seconds,
          // rebuild the canvas (fresh context; textures and meshes re-upload).
          if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
          restoreTimer.current = window.setTimeout(() => {
            restoreTimer.current = null;
            setCanvasKey((k) => k + 1);
            setContextLost(false);
          }, 2500);
        };
        const handleRestored = () => {
          if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
          restoreTimer.current = null;
          setContextLost(false);
        };
        canvas.addEventListener('webglcontextlost', handleLost, false);
        canvas.addEventListener('webglcontextrestored', handleRestored, false);
      }}
    >
      <RendererTuning />
      <AdaptiveResolution enabled={fpsCap === 60 && tier !== 'low' && !hostPaused} onScale={setAutoScale} />
      <LowTierShadowPruner enabled={tier === 'low'} />
      {fpsCap === 30 && !hostPaused && <FrameLimiter fps={30} />}
      <ShiftAtmosphere />
      <Atmosphere />
      <YardWorld />
      <ScrapObjects />
      <ParticleEffects />
      <PlayerRig dropPointRef={dropPointRef} />
      <DropPreviewMarker dropPointRef={dropPointRef} />
      {tier !== 'low' && <PostFX tier={tier} />}
      <CameraFov fov={fov} />
      <FrameCount />
    </Canvas>
    {contextLost && (
      <div className="context-lost-banner" role="status" data-testid="context-lost">
        <strong>Graphics paused</strong>
        <span>Your phone reset the 3D view. Your yard is saved; restoring now…</span>
      </div>
    )}
    </>
  );
}
