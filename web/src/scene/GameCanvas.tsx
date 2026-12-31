import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../sim/store';
import { YardWorld } from './YardWorld';
import { ScrapObjects } from './ScrapObjects';
import { PlayerRig } from './PlayerRig';
import { ParticleEffects } from './ParticleEffects';
import { WeatherLayer } from './WeatherLayer';
import { Atmosphere } from './Atmosphere';
import { PostFX } from './PostFX';
import { SHIFT_DURATION_SECONDS } from '../sim/simulatorSystems';
import { getSkyPreset, getSunDirection, useEffectiveGraphics, useGfxTier } from './quality';
import { weatherDef } from '../sim/weather';
import { SKY_PALETTES } from './surfaces';
import { SHADOW_PRUNE_RADIUS, shouldPruneShadowCaster } from './shadowPrune';
import { viewDistanceParams } from '../sim/settingsModel';
import { renderStats } from './renderStats';
import { shouldRemountContext } from './bootWatchdog';
import { tx, useLang } from '../i18n/strings';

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
      // Gentle pulse so the drop target reads at a glance in bright sun.
      const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.12;
      mesh.scale.set(pulse, pulse, 1);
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
  const weather = useGameStore((s) => s.weather);
  const weatherKind = weather?.kind ?? 'clear';
  // Rain/overcast days swap to the flat cloud-deck sky; the day arc below still
  // runs on clear days so the shift reads as morning -> afternoon -> dusk.
  const preset = useMemo(
    () => (weatherDef(weather).overcast ? 'overcast' : getSkyPreset()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weatherKind]
  );
  const sun = useMemo(() => getSunDirection(preset), [preset]);
  // Sun arc: higher and a little further east at the opening bell, settling to
  // the preset's late-afternoon angle by mid-shift. Overcast stays flat.
  const sunArc = useMemo<[number, number, number]>(() => {
    if (preset === 'overcast') return sun;
    const morning = Math.max(0, Math.min(1, ratio));
    const lift = morning * 0.5;
    const swing = morning * 0.35;
    const x = sun[0] * Math.cos(swing) - sun[2] * Math.sin(swing);
    const z = sun[0] * Math.sin(swing) + sun[2] * Math.cos(swing);
    const len = Math.hypot(x, sun[1] + lift, z) || 1;
    return [x / len, (sun[1] + lift) / len, z / len];
  }, [preset, ratio, sun]);
  const overcast = preset === 'overcast';
  // Dusk used to snap on at ratio < 0.25 (sun colour, intensity and fill all
  // jumping in one frame). It now eases in over the last ~35% of the shift:
  // 0 = full afternoon, 1 = last light. Overcast stays flat by design.
  const duskT = overcast ? 0 : THREE.MathUtils.smoothstep(0.35 - ratio, 0, 0.27);

  const lightRef = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((st) => st.scene);
  const hazeColor = useMemo(() => {
    const c = new THREE.Color(SKY_PALETTES[preset].haze);
    if (duskT > 0) c.lerp(new THREE.Color('#C98F5F'), duskT * 0.55);
    return `#${c.getHexString()}`;
  }, [preset, duskT]);

  const sunColor = useMemo(() => {
    if (overcast) return '#E9ECEF';
    const c = new THREE.Color('#FFD9A6').lerp(new THREE.Color('#FF9E57'), duskT);
    return `#${c.getHexString()}`;
  }, [overcast, duskT]);
  const sunIntensity = overcast ? 1.1 : THREE.MathUtils.lerp(3.3, 2.35, duskT);
  const hemiIntensity = overcast ? 0.85 : THREE.MathUtils.lerp(0.6, 0.46, duskT);

  // Dim the sky/IBL with the sun so metals and wet ground don't keep
  // reflecting full-afternoon sky after the light has dropped. Atmosphere
  // sets the base values on mount; this effect only runs as duskT changes.
  useEffect(() => {
    if (overcast) return;
    scene.environmentIntensity = THREE.MathUtils.lerp(0.95, 0.68, duskT);
    scene.backgroundIntensity = THREE.MathUtils.lerp(1, 0.82, duskT);
  }, [scene, overcast, duskT]);
  const shadowSize = tier === 'high' ? 2048 : 1024;
  const viewDistance = useGameStore((s) => s.settings.viewDistance);
  const shadowsOn = useEffectiveGraphics().shadowsEnabled;
  const vd = viewDistanceParams(viewDistance);
  const fogScale = vd.fogFar / 185;
  const dist = 70;

  // Shadow frustum follows the player (snapped to a 1 m grid so shadow
  // edges don't shimmer while walking). That lets the ortho box shrink
  // from +/-40 m to +/-32 m at the same map size: ~20% smaller shadow
  // texels (2048: 3.9 -> 3.1 cm) where the player is actually looking,
  // at zero extra GPU cost. The far corner of the yard can fall outside
  // the box when the player is at the opposite fence; distance haze
  // covers that, and shadows pop back in long before they are readable.
  useFrame(() => {
    const l = lightRef.current;
    if (!l) return;
    const pos = useGameStore.getState().playerPosition;
    const tx = Math.round(pos[0]);
    const tz = Math.round(pos[2]);
    if (l.target.position.x !== tx || l.target.position.z !== tz) {
      l.target.position.set(tx, 0, tz);
      l.target.updateMatrixWorld();
      l.position.set(sunArc[0] * dist + tx, sunArc[1] * dist, sunArc[2] * dist + tz);
    }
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
        position={[sunArc[0] * dist, sunArc[1] * dist - 1, sunArc[2] * dist - 1]}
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
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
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
        // Accumulate the schedule instead of snapping to t, which drifted
        // a 30 fps cap down to ~28 fps on 60 Hz panels.
        last = Math.max(last + interval, t - interval);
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
 * machine trim) from rendering into the shadow map. At 1024 px over the 80 m
 * sun frustum a shadow texel is ~8 cm, so casters under ~0.8 m leave only a
 * small soft blob, yet each one is a full extra draw call in the shadow pass. Research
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
  const shadowsOn = useEffectiveGraphics().shadowsEnabled;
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

let assetHookInstalled = false;
function installAssetHook() {
  if (assetHookInstalled) return;
  assetHookInstalled = true;
  const mgr = THREE.DefaultLoadingManager;
  mgr.onStart = () => { renderStats.assetsDone = false; };
  mgr.onProgress = (_url, loaded, total) => {
    renderStats.assetsProgress = total ? loaded / total : 1;
  };
  mgr.onLoad = () => { renderStats.assetsProgress = 1; renderStats.assetsDone = true; };
  mgr.onError = () => { /* a failed model must not wedge the boot bar */ renderStats.assetsDone = true; };
}

export function GameCanvas({
  dropPointRef,
}: {
  dropPointRef: React.MutableRefObject<[number, number, number] | null>;
}) {
  useLang();
  const tier = useGfxTier();
  // Battery saver folds into these (30 fps, lower pixel ratio); see effectiveGraphics.
  const { fpsCap, renderScale } = useEffectiveGraphics();
  const fov = useGameStore((s) => s.settings.fov ?? 64);
  const [hostPaused, setHostPaused] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  // Bumped to remount <Canvas> with a fresh WebGL context when the old one is
  // lost and the browser does not hand it back on its own.
  const [canvasKey, setCanvasKey] = useState(0);
  const restoreTimer = useRef<number | null>(null);
  const remounts = useRef(0);
  useEffect(installAssetHook, []);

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

  const maxDpr = (tier === 'low' ? 1 : tier === 'medium' ? 1.25 : 1.5) * renderScale;
  const dpr: [number, number] = [Math.min(1, maxDpr), maxDpr];
  if (DEBUG_HOOKS && typeof window !== 'undefined') {
    // `?debug` only: what the settings probe reads back (frame cap / DPR range).
    (window as unknown as { __scrapyardRender?: unknown }).__scrapyardRender = { fpsCap, dpr, tier };
  }

  return (
    <>
    <Canvas
      key={canvasKey}
      shadows
      dpr={dpr}
      frameloop={hostPaused ? 'never' : fpsCap === 30 ? 'demand' : 'always'}
      camera={{ fov, near: 0.1, far: 220, position: [-3.5, 1.65, 13] }}
      gl={{
        // MSAA at DPR 1 is the low tier's biggest fill cost; tier is read at
        // mount (changing tier in Settings applies AA on next launch).
        antialias: tier !== 'low',
        // Nothing in the scene (incl. the GTAO/grade post chain) uses the
        // stencil buffer; skipping it saves framebuffer memory/bandwidth
        // on mobile tile-based GPUs.
        stencil: false,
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
          if (!shouldRemountContext(remounts.current)) return; // banner stays; no remount loop
          restoreTimer.current = window.setTimeout(() => {
            restoreTimer.current = null;
            remounts.current += 1;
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
      <LowTierShadowPruner enabled={tier === 'low'} />
      {fpsCap === 30 && !hostPaused && <FrameLimiter fps={30} />}
      <ShiftAtmosphere />
      <Atmosphere />
      <YardWorld />
      <ScrapObjects />
      <ParticleEffects />
      <WeatherLayer />
      <PlayerRig dropPointRef={dropPointRef} />
      <DropPreviewMarker dropPointRef={dropPointRef} />
      {tier !== 'low' && <PostFX tier={tier} />}
      <CameraFov fov={fov} />
      <FrameCount />
    </Canvas>
    {contextLost && (
      <div className="context-lost-banner" role="status" data-testid="context-lost">
        <strong>{tx("Graphics paused")}</strong>
        <span>{tx("Your phone reset the 3D view. Your yard is saved; restoring now…")}</span>
      </div>
    )}
    </>
  );
}
