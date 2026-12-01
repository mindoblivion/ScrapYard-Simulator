import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  ONE_SHOT_CLIPS,
  type CharacterAppearance,
  type HumanClip,
} from '../../sim/characterAppearance';
import { useGfxTier } from '../quality';
import {
  buildHuman,
  createHumanMaterial,
  createPaletteTexture,
  loadHumanKit,
  updatePaletteTexture,
} from './humanKit';
import { partNamesFor } from './palette';

export interface HumanAnimState {
  clip: HumanClip;
  timeScale: number;
}

export interface HumanModelProps {
  appearance: CharacterAppearance;
  /** Declarative clip (NPCs). Ignored when animRef is given. */
  clip?: HumanClip;
  /** Per-frame clip + playback rate (player), read every frame without re-render. */
  animRef?: MutableRefObject<HumanAnimState>;
  /** Play a one-shot (Wave / Interact) whenever `key` changes, then return to the base clip. */
  oneShot?: { clip: HumanClip; key: number } | null;
  /** Force LOD choice; defaults to the low tier on 'low' graphics. */
  lowTier?: boolean;
  highlight?: boolean;
  /** Shown while the kit loads, or forever if it fails (the old box figure). */
  fallback?: ReactNode;
  /** Attached to the right wrist bone (clipboard, title papers...). */
  handProp?: ReactNode;
  visible?: boolean;
  castShadow?: boolean;
  /** Freeze animation (e.g. while a modal pauses the yard). */
  paused?: boolean;
}

const FADE = 0.25;

/**
 * A skinned, palette-coloured worker / customer. The kit faces +Z.
 */
export function HumanModel({
  appearance,
  clip = 'Idle',
  animRef,
  oneShot,
  lowTier,
  highlight = false,
  fallback = null,
  handProp,
  visible = true,
  castShadow = true,
  paused = false,
}: HumanModelProps) {
  const tier = useGfxTier();
  const low = lowTier ?? tier === 'low';
  const [kit, setKit] = useState<{ body: string; gltf: GLTF } | null>(null);
  const gltf = kit && kit.body === appearance.body ? kit.gltf : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const body = appearance.body;
    loadHumanKit(body)
      .then((g) => alive && setKit({ body, gltf: g }))
      .catch((e) => {
        if (alive) setFailed(true);
        console.warn('[humans] kit failed to load, using box figure', e);
      });
    return () => {
      alive = false;
    };
  }, [appearance.body]);

  // palette texture + material live as long as the component
  const paletteTex = useMemo(() => createPaletteTexture(appearance), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { material, uniforms } = useMemo(() => createHumanMaterial(paletteTex, appearance.grime), [paletteTex]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    updatePaletteTexture(paletteTex, appearance);
    uniforms.uGrime.value = appearance.grime;
  }, [appearance, paletteTex, uniforms]);
  useEffect(() => {
    material.emissive.set(highlight ? '#F59E0B' : '#000000');
    material.emissiveIntensity = highlight ? 0.28 : 0;
  }, [highlight, material]);
  useEffect(
    () => () => {
      material.dispose();
      paletteTex.dispose();
    },
    [material, paletteTex]
  );

  // structure only changes when the part list / patch / LOD changes
  const structureKey = `${appearance.body}|${partNamesFor(appearance).join(',')}|${low}|${appearance.namePatch ? appearance.nameText : '-'}|${appearance.vest}|${appearance.coveralls}`;
  const built = useMemo(() => {
    if (!gltf || gltf.scene === undefined) return null;
    return buildHuman(gltf, appearance, low, material, uniforms);
  }, [gltf, structureKey, material]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => built?.dispose(), [built]);
  useEffect(() => {
    built?.meshes.forEach((m) => (m.castShadow = castShadow));
  }, [built, castShadow]);

  const mixer = useMemo(() => (built ? new THREE.AnimationMixer(built.root) : null), [built]);
  const actions = useMemo(() => {
    const map = new Map<string, THREE.AnimationAction>();
    if (!mixer || !gltf) return map;
    for (const c of gltf.animations) {
      const act = mixer.clipAction(c);
      if (ONE_SHOT_CLIPS.has(c.name as HumanClip)) {
        act.setLoop(THREE.LoopOnce, 1);
        act.clampWhenFinished = true;
      }
      map.set(c.name, act);
    }
    return map;
  }, [mixer, gltf]);
  useEffect(() => () => {
    mixer?.stopAllAction();
  }, [mixer]);

  const current = useRef<{ name: string; action: THREE.AnimationAction } | null>(null);
  const oneShotActive = useRef<string | null>(null);
  const lastOneShotKey = useRef<number | null>(null);

  const play = (name: string, fade = FADE) => {
    const next = actions.get(name) ?? actions.get('Idle');
    if (!next) return;
    const prev = current.current;
    if (prev && prev.action === next) return;
    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.play();
    if (prev) next.crossFadeFrom(prev.action, fade, false);
    current.current = { name, action: next };
  };

  useEffect(() => {
    current.current = null;
    oneShotActive.current = null;
    if (!mixer) return;
    const onFinished = (e: { action: THREE.AnimationAction }) => {
      if (oneShotActive.current && e.action === actions.get(oneShotActive.current)) {
        oneShotActive.current = null;
      }
    };
    mixer.addEventListener('finished', onFinished as never);
    return () => mixer.removeEventListener('finished', onFinished as never);
  }, [mixer, actions]);

  useFrame((_, delta) => {
    if (!mixer) return;
    if (oneShot && oneShot.key !== lastOneShotKey.current) {
      lastOneShotKey.current = oneShot.key;
      if (actions.has(oneShot.clip)) {
        oneShotActive.current = oneShot.clip;
        play(oneShot.clip, 0.2);
      }
    }
    const want = animRef ? animRef.current.clip : clip;
    if (!oneShotActive.current) play(want);
    if (current.current && animRef && current.current.name === want) {
      current.current.action.setEffectiveTimeScale(animRef.current.timeScale);
    }
    if (!paused) mixer.update(Math.min(delta, 0.1));
  });

  const hand = built?.bones.get('Wrist.R');

  if (!built || failed) return <>{fallback}</>;
  return (
    <group visible={visible}>
      <primitive object={built.root} />
      {hand && handProp ? createPortal(handProp, hand) : null}
    </group>
  );
}
