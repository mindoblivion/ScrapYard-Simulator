import { describe, expect, it } from 'vitest';
import {
  BATTERY_SAVER_RENDER_SCALE,
  BIG_SPEND_THRESHOLD,
  DEFAULT_SETTINGS,
  DEVICE_PREFS_KEY,
  SETTINGS_SECTIONS,
  SETTINGS_VERSION,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  effectiveGraphics,
  loadDevicePrefs,
  migrateSettings,
  needsSpendConfirm,
  normalizeSettings,
  resetAllSettings,
  resetSection,
  saveDevicePrefs,
  settingsForLoad,
} from '../settingsModel';
import { resolveGfxTier } from '../../scene/quality';
import { parseBridgeVersion } from '../appVersion';
import { STRINGS } from '../../i18n/strings';

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

/** The settings object as v1 (polish pass, before Dec 31 2026) stored it. */
const V1_PREFS = {
  fpsCap: 30,
  soundEnabled: false,
  hapticsEnabled: true,
  lookSensitivity: 1.4,
  musicVolume: 0.2,
  sfxVolume: 0.7,
  gfxTier: 'low',
  masterVolume: 0.8,
  ambientVolume: 0.5,
  muteInBackground: false,
  renderScale: 0.8,
  shadowsEnabled: false,
  viewDistance: 'near',
  showFps: true,
  textScale: 1.2,
  reduceMotion: true,
  language: 'es',
  units: 'lb',
  autosaveIntervalSec: 120,
  someRetiredKey: 'x',
};

describe('settings v2: defaults', () => {
  it('ships the new controls with safe defaults and the current version', () => {
    expect(DEFAULT_SETTINGS.settingsVersion).toBe(SETTINGS_VERSION);
    expect(DEFAULT_SETTINGS.effectsEnabled).toBe(true);
    expect(DEFAULT_SETTINGS.batterySaver).toBe(false);
    expect(DEFAULT_SETTINGS.uiScale).toBe(1);
    expect(DEFAULT_SETTINGS.hydraulicsInput).toBe('hold');
    expect(DEFAULT_SETTINGS.confirmBigSpends).toBe(true);
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('every setting belongs to exactly one tab reset (except the Owner Pass helpers + version)', () => {
    const inTabs = Object.values(SETTINGS_SECTIONS).flat();
    expect(new Set(inTabs).size).toBe(inTabs.length);
    const notInTabs = Object.keys(DEFAULT_SETTINGS).filter((k) => !inTabs.includes(k as never));
    expect(notInTabs.sort()).toEqual(['autoSort', 'doubleSpeed', 'settingsVersion']);
  });

  it('clamps the new values', () => {
    const n = normalizeSettings({
      uiScale: 9,
      hydraulicsInput: 'sideways' as never,
      batterySaver: 'yes' as never,
      effectsEnabled: 0 as never,
    });
    expect(n.uiScale).toBe(UI_SCALE_MAX);
    expect(normalizeSettings({ uiScale: 0.5 }).uiScale).toBe(UI_SCALE_MIN);
    expect(UI_SCALE_MIN * 48).toBeGreaterThanOrEqual(44); // 48 px HUD buttons stay >= 44 px
    expect(n.hydraulicsInput).toBe('hold');
    expect(n.batterySaver).toBe(false);
    expect(n.effectsEnabled).toBe(true);
  });
});

describe('settings v2: persistence', () => {
  it('round-trips every value through device prefs', () => {
    const st = memStore();
    const s = normalizeSettings({
      ...DEFAULT_SETTINGS,
      batterySaver: true,
      effectsEnabled: false,
      uiScale: 1.2,
      hydraulicsInput: 'tap',
      confirmBigSpends: false,
      textScale: 1.3,
      language: 'es',
    });
    saveDevicePrefs(s, st);
    expect(loadDevicePrefs(st)).toEqual(s);
    expect(settingsForLoad(undefined, st)).toEqual(s);
  });

  it('device prefs win over the copy inside a save', () => {
    const st = memStore();
    saveDevicePrefs(normalizeSettings({ uiScale: 1.25 }), st);
    expect(settingsForLoad({ uiScale: 1, fpsCap: 30 } as never, st).uiScale).toBe(1.25);
    expect(settingsForLoad({ uiScale: 1.1 } as never, memStore()).uiScale).toBe(1.1);
  });
});

describe('settings v2: migration from the v1 shape', () => {
  it('keeps every v1 value, adds v2 defaults, drops retired keys, stamps the version', () => {
    const m = migrateSettings(V1_PREFS);
    expect(m.settingsVersion).toBe(SETTINGS_VERSION);
    expect(m.fpsCap).toBe(30);
    expect(m.soundEnabled).toBe(false);
    expect(m.gfxTier).toBe('low');
    expect(m.renderScale).toBe(0.8);
    expect(m.shadowsEnabled).toBe(false);
    expect(m.textScale).toBe(1.2);
    expect(m.language).toBe('es');
    expect(m.units).toBe('lb');
    expect(m.batterySaver).toBe(false);
    expect(m.effectsEnabled).toBe(true);
    expect(m.uiScale).toBe(1);
    expect(m.hydraulicsInput).toBe('hold');
    expect(m.confirmBigSpends).toBe(true);
    expect('someRetiredKey' in m).toBe(false);
  });

  it('reads stored v1 device prefs through the migration', () => {
    const st = memStore();
    st.setItem(DEVICE_PREFS_KEY, JSON.stringify(V1_PREFS));
    const loaded = loadDevicePrefs(st)!;
    expect(loaded.settingsVersion).toBe(SETTINGS_VERSION);
    expect(loaded.musicVolume).toBe(0.2);
    expect(loaded.confirmBigSpends).toBe(true);
  });

  it('turns garbage into defaults and is idempotent', () => {
    expect(migrateSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(migrateSettings([1, 2])).toEqual(DEFAULT_SETTINGS);
    expect(migrateSettings('x')).toEqual(DEFAULT_SETTINGS);
    const once = migrateSettings(V1_PREFS);
    expect(migrateSettings(once)).toEqual(once);
  });
});

describe('settings v2: reset to defaults', () => {
  it('reset all restores every default but keeps the Owner Pass helpers', () => {
    const changed = normalizeSettings({
      ...V1_PREFS,
      batterySaver: true,
      uiScale: 1.2,
      doubleSpeed: true,
      autoSort: true,
    } as never);
    const r = resetAllSettings(changed);
    expect({ ...r, doubleSpeed: false, autoSort: false }).toEqual(DEFAULT_SETTINGS);
    expect(r.doubleSpeed).toBe(true);
    expect(r.autoSort).toBe(true);
  });

  it('per-tab reset covers the new keys', () => {
    const s = normalizeSettings({ batterySaver: true, effectsEnabled: false, uiScale: 1.2, hydraulicsInput: 'tap', confirmBigSpends: false });
    const g = resetSection(s, 'graphics');
    expect(g.batterySaver).toBe(false);
    expect(g.effectsEnabled).toBe(true);
    expect(g.uiScale).toBe(1.2); // other tabs untouched
    const c = resetSection(s, 'controls');
    expect(c.uiScale).toBe(1);
    expect(c.hydraulicsInput).toBe('hold');
    expect(resetSection(s, 'gameplay').confirmBigSpends).toBe(true);
  });
});

describe('settings v2: fps cap + battery saver mapping', () => {
  it('without battery saver the renderer follows each setting', () => {
    expect(effectiveGraphics({ fpsCap: 60, gfxTier: 'high', renderScale: 0.9, effectsEnabled: true })).toEqual({
      fpsCap: 60,
      gfxTier: 'high',
      renderScale: 0.9,
      effectsEnabled: true,
      shadowsEnabled: true,
    });
    expect(effectiveGraphics({ fpsCap: 30 }).fpsCap).toBe(30);
    expect(effectiveGraphics({ effectsEnabled: false }).effectsEnabled).toBe(false);
  });

  it('battery saver forces 30 fps, Low, no effects/shadows and caps the pixel ratio', () => {
    const e = effectiveGraphics({ batterySaver: true, fpsCap: 60, gfxTier: 'high', renderScale: 1, effectsEnabled: true });
    expect(e).toEqual({
      fpsCap: 30,
      gfxTier: 'low',
      renderScale: BATTERY_SAVER_RENDER_SCALE,
      effectsEnabled: false,
      shadowsEnabled: false,
    });
    // A lower render scale the player picked is kept.
    expect(effectiveGraphics({ batterySaver: true, renderScale: 0.6 }).renderScale).toBe(0.6);
    // Tier resolution: saver beats a High pick and the device heuristic.
    expect(resolveGfxTier({ forced: null, setting: e.gfxTier, fpsCap: e.fpsCap, device: 'high' })).toBe('low');
  });

  it('turning battery saver off restores the player\'s own picks', () => {
    const s = normalizeSettings({ fpsCap: 60, gfxTier: 'high', batterySaver: true });
    const off = normalizeSettings({ ...s, batterySaver: false });
    expect(effectiveGraphics(off).fpsCap).toBe(60);
    expect(effectiveGraphics(off).gfxTier).toBe('high');
  });
});

describe('settings v2: big-spend confirm threshold', () => {
  it('asks at or above $500, below it never', () => {
    expect(BIG_SPEND_THRESHOLD).toBe(500);
    const on = { confirmBigSpends: true };
    expect(needsSpendConfirm(499.99, 'other', on)).toBe(false);
    expect(needsSpendConfirm(500, 'other', on)).toBe(true);
    expect(needsSpendConfirm(2400, 'other', on)).toBe(true);
  });

  it('always asks for vehicles and machine upgrades, whatever the price', () => {
    const on = { confirmBigSpends: true };
    expect(needsSpendConfirm(40, 'vehicle', on)).toBe(true);
    expect(needsSpendConfirm(150, 'machine', on)).toBe(true);
  });

  it('never asks when the setting is off or the amount is not a spend', () => {
    expect(needsSpendConfirm(9999, 'vehicle', { confirmBigSpends: false })).toBe(false);
    expect(needsSpendConfirm(0, 'vehicle', { confirmBigSpends: true })).toBe(false);
    expect(needsSpendConfirm(Number.NaN, 'other', { confirmBigSpends: true })).toBe(false);
  });
});

describe('settings v2: version + build', () => {
  it('parses the BuildConfig bridge string and rejects junk', () => {
    expect(parseBridgeVersion('2.0|200')).toEqual({ name: '2.0', build: '200' });
    expect(parseBridgeVersion('2.0')).toBeNull();
    expect(parseBridgeVersion('2.0|abc')).toBeNull();
    expect(parseBridgeVersion(undefined)).toBeNull();
  });
});

describe('settings v2: strings', () => {
  it('every new settings string exists in English and Spanish', () => {
    const keys = Object.keys(STRINGS.en).filter((k) =>
      /^(set\.(mute|effects|batterySaver|batterySaverOn|uiScale|hydraulics|hydro\.|confirmSpends|resetAll)|spend\.|tab\.account|data\.(purchases|restoreNote)|about\.(privacyOpen|privacyRead|build|fullLicenses))/.test(k),
    );
    expect(keys.length).toBeGreaterThanOrEqual(30);
    const es = STRINGS.es as Record<string, string>;
    for (const k of keys) expect(es[k], k).toBeTruthy();
  });
});
