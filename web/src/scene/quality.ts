import { useMemo } from 'react';
import { useGameStore } from '../sim/store';
import { effectiveGraphics, type EffectiveGraphics } from '../sim/settingsModel';

/**
 * Graphics quality tiers for the visual layer only.
 *
 * There is no dedicated graphics option in the game's settings, so the tier is
 * derived from the EXISTING `fpsCap` setting (30 fps = battery / low-end mode)
 * plus a device-capability heuristic. Nothing here touches gameplay state; the
 * store is only read.
 *
 *  - low:    30 fps mode, or a weak phone (<=4 cores / <=3 GB RAM / tiny GPU
 *            budget). No post chain, small textures, 1024 PCF shadows.
 *  - medium: typical Android phones at 60 fps. Grade pass, 1024 soft shadows,
 *            medium textures, dust motes.
 *  - high:   desktop-class / flagship. Adds GTAO ambient occlusion, 2048
 *            shadows, larger textures and more dust.
 *
 * `?gfx=low|medium|high` in the URL forces a tier (debug / screenshot use).
 */
export type GfxTier = 'low' | 'medium' | 'high';

/**
 * Sky preset. 'sunset' = warm late-afternoon sun with long soft shadows
 * (default). 'overcast' = soft diffuse light under a cloud deck.
 *
 * The game has no sky / weather setting in its UI, so the overcast preset is a
 * default-off code flag. Flip OVERCAST_SKY_ENABLED to true to ship it, or
 * append `?sky=overcast` to the URL to preview it. No UI is added for it.
 */
export type SkyPreset = 'sunset' | 'overcast';
export const OVERCAST_SKY_ENABLED = false;

function urlParam(name: string): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

let deviceTier: GfxTier | null = null;

/** Static capability tier of the device (cached). */
export function getDeviceTier(): GfxTier {
  if (deviceTier) return deviceTier;
  const forced = urlParam('gfx');
  if (forced === 'low' || forced === 'medium' || forced === 'high') {
    deviceTier = forced;
    return deviceTier;
  }
  if (typeof navigator === 'undefined') {
    deviceTier = 'medium';
    return deviceTier;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 4;
  const ua = nav.userAgent || '';
  const mobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  if (cores <= 4 || mem <= 3) deviceTier = 'low';
  else if (mobile) deviceTier = cores >= 8 && mem >= 8 ? 'high' : 'medium';
  else deviceTier = 'high';
  return deviceTier;
}

/**
 * Graphics setting from the settings screen ('auto' = device heuristic).
 * Pure so it can be unit-tested: URL override > explicit setting > 30 fps
 * battery mode (low) > device heuristic.
 */
export function resolveGfxTier(opts: {
  forced: string | null;
  setting: 'auto' | GfxTier | undefined;
  fpsCap: 30 | 60;
  device: GfxTier;
}): GfxTier {
  if (opts.forced === 'low' || opts.forced === 'medium' || opts.forced === 'high') return opts.forced;
  if (opts.setting && opts.setting !== 'auto') return opts.setting;
  return opts.fpsCap === 30 ? 'low' : opts.device;
}

/** Effective tier for the renderer (shadows, post FX, DPR). Live: follows the setting. */
export function useGfxTier(): GfxTier {
  const g = useEffectiveGraphics();
  return resolveGfxTier({ forced: urlParam('gfx'), setting: g.gfxTier, fpsCap: g.fpsCap, device: getDeviceTier() });
}

/** Graphics the renderer uses after Battery saver (sim/settingsModel effectiveGraphics). Live. */
export function useEffectiveGraphics(): EffectiveGraphics {
  const settings = useGameStore((s) => s.settings);
  return useMemo(() => effectiveGraphics(settings), [settings]);
}

/** Tier used when procedural textures are baked (read at bake time; cached afterwards). */
function textureTier(): GfxTier {
  const g = effectiveGraphics(useGameStore.getState().settings);
  return resolveGfxTier({ forced: urlParam('gfx'), setting: g.gfxTier, fpsCap: 60, device: getDeviceTier() });
}

export function getSkyPreset(): SkyPreset {
  const p = urlParam('sky');
  if (p === 'overcast' || p === 'sunset') return p;
  return OVERCAST_SKY_ENABLED ? 'overcast' : 'sunset';
}

/** Texture edge length for a procedural map, capped per device tier. */
export function texSize(base: number): number {
  const tier = textureTier();
  if (tier === 'low') return Math.max(128, base >> 1);
  if (tier === 'high') return Math.min(1024, base * 2);
  return base;
}

/** World-space sun direction per preset (shared by light, sky and dust). */
export function getSunDirection(preset: SkyPreset): [number, number, number] {
  // late-afternoon: low (~24 deg) sun from the south-west for long shadows.
  // overcast: higher, diffuse key just to keep some modelling.
  const elev = preset === 'overcast' ? 0.95 : 0.42;
  const azim = preset === 'overcast' ? 0.9 : -0.5; // radians from +X toward +Z
  const c = Math.cos(elev);
  return [Math.cos(azim) * c, Math.sin(elev), Math.sin(azim) * c];
}
