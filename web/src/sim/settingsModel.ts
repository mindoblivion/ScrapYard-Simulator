import type { GameSettings, GfxSetting, LanguageCode, ViewDistance, WeightUnit } from './saveSystem';

/**
 * Settings model for the v1.0 settings menu: defaults, clamping, the per-tab
 * section map used by "Reset to defaults", and device-wide persistence.
 *
 * Settings are device preferences, not part of one yard: they are stored in
 * localStorage (on the device only, never sent anywhere) so they also apply on
 * the title screen and across save slots. Saves still carry a copy for
 * backwards compatibility; the device copy wins when a yard loads.
 */
export const DEFAULT_SETTINGS: GameSettings = {
  fpsCap: 60,
  soundEnabled: true,
  hapticsEnabled: true,
  lookSensitivity: 1.0,
  invertY: false,
  leftHandedHud: false,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  gfxTier: 'auto',
  doubleSpeed: false,
  autoSort: false,
  masterVolume: 1,
  ambientVolume: 0.6,
  muteInBackground: true,
  renderScale: 1,
  shadowsEnabled: true,
  viewDistance: 'far',
  showFps: false,
  brightness: 1,
  lookSensitivityY: 1,
  joystickSize: 1,
  joystickOpacity: 0.85,
  hapticStrength: 1,
  showHints: true,
  headBob: false,
  fov: 64,
  units: 'kg',
  autosaveIntervalSec: 60,
  textScale: 1,
  colorblindCues: true,
  reduceMotion: false,
  highContrastHud: false,
  language: 'en',
};

export type SettingsSection =
  | 'audio'
  | 'graphics'
  | 'controls'
  | 'gameplay'
  | 'accessibility'
  | 'language';

/** Keys each settings tab resets. Owner Pass helpers are not "settings" a reset should touch. */
export const SETTINGS_SECTIONS: Record<SettingsSection, Array<keyof GameSettings>> = {
  audio: ['soundEnabled', 'masterVolume', 'musicVolume', 'sfxVolume', 'ambientVolume', 'muteInBackground'],
  graphics: ['gfxTier', 'renderScale', 'shadowsEnabled', 'viewDistance', 'fpsCap', 'showFps', 'brightness'],
  controls: [
    'lookSensitivity',
    'lookSensitivityY',
    'invertY',
    'joystickSize',
    'joystickOpacity',
    'leftHandedHud',
    'hapticsEnabled',
    'hapticStrength',
  ],
  gameplay: ['showHints', 'headBob', 'fov', 'units', 'autosaveIntervalSec'],
  accessibility: ['textScale', 'colorblindCues', 'reduceMotion', 'highContrastHud'],
  language: ['language'],
};

export const AUTOSAVE_INTERVALS = [0, 30, 60, 120, 300] as const;

const clamp = (v: unknown, lo: number, hi: number, fb: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fb;
const bool = (v: unknown, fb: boolean) => (typeof v === 'boolean' ? v : fb);
function oneOf<T extends string | number>(v: unknown, allowed: readonly T[], fb: T): T {
  return allowed.includes(v as T) ? (v as T) : fb;
}

/** Settings from a save or device prefs, with every newer field defaulted and ranges clamped. */
export function normalizeSettings(raw: Partial<GameSettings> | undefined | null): GameSettings {
  const d = DEFAULT_SETTINGS;
  const m = { ...d, ...(raw ?? {}) } as GameSettings;
  return {
    ...m,
    fpsCap: oneOf(m.fpsCap, [30, 60] as const, 60),
    soundEnabled: bool(m.soundEnabled, true),
    hapticsEnabled: bool(m.hapticsEnabled, true),
    lookSensitivity: clamp(m.lookSensitivity, 0.3, 2.5, 1),
    invertY: bool(m.invertY, false),
    leftHandedHud: bool(m.leftHandedHud, false),
    musicVolume: clamp(m.musicVolume, 0, 1, d.musicVolume!),
    sfxVolume: clamp(m.sfxVolume, 0, 1, d.sfxVolume!),
    gfxTier: oneOf<GfxSetting>(m.gfxTier, ['auto', 'low', 'medium', 'high'], 'auto'),
    doubleSpeed: bool(m.doubleSpeed, false),
    autoSort: bool(m.autoSort, false),
    masterVolume: clamp(m.masterVolume, 0, 1, d.masterVolume!),
    ambientVolume: clamp(m.ambientVolume, 0, 1, d.ambientVolume!),
    muteInBackground: bool(m.muteInBackground, true),
    renderScale: clamp(m.renderScale, 0.5, 1, 1),
    shadowsEnabled: bool(m.shadowsEnabled, true),
    viewDistance: oneOf<ViewDistance>(m.viewDistance, ['near', 'medium', 'far'], 'far'),
    showFps: bool(m.showFps, false),
    brightness: clamp(m.brightness, 0.7, 1.4, 1),
    lookSensitivityY: clamp(m.lookSensitivityY, 0.3, 2.5, 1),
    joystickSize: clamp(m.joystickSize, 0.8, 1.3, 1),
    joystickOpacity: clamp(m.joystickOpacity, 0.3, 1, d.joystickOpacity!),
    hapticStrength: clamp(m.hapticStrength, 0.25, 1.5, 1),
    showHints: bool(m.showHints, true),
    headBob: bool(m.headBob, false),
    fov: clamp(m.fov, 55, 85, d.fov!),
    units: oneOf<WeightUnit>(m.units, ['kg', 'lb'], 'kg'),
    autosaveIntervalSec: oneOf(m.autosaveIntervalSec ?? d.autosaveIntervalSec, AUTOSAVE_INTERVALS, 60),
    textScale: clamp(m.textScale, 0.85, 1.4, 1),
    colorblindCues: bool(m.colorblindCues, true),
    reduceMotion: bool(m.reduceMotion, false),
    highContrastHud: bool(m.highContrastHud, false),
    language: oneOf<LanguageCode>(m.language, ['en', 'es'], 'en'),
  };
}

/** The settings with one tab's keys put back to their defaults. */
export function resetSection(settings: GameSettings, section: SettingsSection): GameSettings {
  const next = { ...settings } as Record<string, unknown>;
  for (const k of SETTINGS_SECTIONS[section]) next[k] = DEFAULT_SETTINGS[k];
  return normalizeSettings(next as Partial<GameSettings>);
}

/* ---------------- device-wide persistence ---------------- */

export const DEVICE_PREFS_KEY = 'scrapyard_prefs_v1';

type KV = Pick<Storage, 'getItem' | 'setItem'>;
function storage(): KV | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Device prefs, or null when none were saved yet / the stored JSON is unreadable. */
export function loadDevicePrefs(store: KV | null = storage()): Partial<GameSettings> | null {
  if (!store) return null;
  try {
    const raw = store.getItem(DEVICE_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Partial<GameSettings>) : null;
  } catch {
    return null;
  }
}

export function saveDevicePrefs(settings: GameSettings, store: KV | null = storage()): void {
  if (!store) return;
  try {
    store.setItem(DEVICE_PREFS_KEY, JSON.stringify(settings));
  } catch {
    // Storage full / disabled: settings still apply for this session.
  }
}

/** Settings a loading yard should use: the device prefs win over the copy inside the save. */
export function settingsForLoad(fromSave: Partial<GameSettings> | undefined, store: KV | null = storage()): GameSettings {
  const prefs = loadDevicePrefs(store);
  return normalizeSettings({ ...(fromSave ?? {}), ...(prefs ?? {}) });
}

/* ---------------- derived values used by the renderer / HUD ---------------- */

export const KG_PER_LB = 0.45359237;

/** "12.4 kg" or "27.3 lb". */
export function formatWeight(kg: number, units: WeightUnit | undefined, digits = 1): string {
  if (units === 'lb') return `${(kg / KG_PER_LB).toFixed(digits)} lb`;
  return `${kg.toFixed(digits)} kg`;
}

/** Camera far plane + fog distances for a view-distance setting. */
export function viewDistanceParams(v: ViewDistance | undefined): { far: number; fogNear: number; fogFar: number } {
  if (v === 'near') return { far: 90, fogNear: 18, fogFar: 85 };
  if (v === 'medium') return { far: 150, fogNear: 26, fogFar: 135 };
  return { far: 220, fogNear: 34, fogFar: 185 };
}

/** Vibration length after the haptics switch and strength slider (0 = no vibration). */
export function hapticDuration(ms: number, s: Pick<GameSettings, 'hapticsEnabled' | 'hapticStrength'>): number {
  if (!s.hapticsEnabled) return 0;
  return Math.round(ms * (s.hapticStrength ?? 1));
}
