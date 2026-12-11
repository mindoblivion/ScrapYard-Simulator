import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  createSavePayload,
  parseStoredSave,
  pickNewestValidSave,
  type SavePayload,
} from '../saveSystem';
import { buildSaveData, useGameStore } from '../store';
import {
  DEFAULT_SETTINGS,
  DEVICE_PREFS_KEY,
  SETTINGS_SECTIONS,
  formatWeight,
  hapticDuration,
  loadDevicePrefs,
  normalizeSettings,
  resetSection,
  saveDevicePrefs,
  settingsForLoad,
  viewDistanceParams,
} from '../settingsModel';
import { translate, STRINGS } from '../../i18n/strings';
import { sliderToGain } from '../audio';
import { buildStaticBatch } from '../../scene/StaticBatch';
import { resolveBackAction, type BackNavState } from '../backNav';
import { diffJuice, type JuiceSnapshot } from '../juice';
import { ACHIEVEMENTS } from '../progression';

function memStore() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    map: m,
  };
}

function payloadAt(iso: string, cash: number): SavePayload {
  const data = { ...buildSaveData(useGameStore.getState()), cash };
  const p = createSavePayload(data);
  return { ...p, savedAtIso: iso };
}

describe('save recovery', () => {
  it('parseStoredSave never throws on junk and accepts a good copy', () => {
    expect(parseStoredSave('{"cash": 1, "items": [')).toBeNull();
    expect(parseStoredSave('null')).toBeNull();
    expect(parseStoredSave(42)).toBeNull();
    const good = payloadAt('2026-12-01T10:00:00.000Z', 500);
    expect(parseStoredSave(JSON.stringify(good))?.data.cash).toBe(500);
    expect(parseStoredSave(good)?.data.cash).toBe(500);
  });

  it('picks the newest valid copy across IndexedDB and localStorage', () => {
    const older = payloadAt('2026-12-01T10:00:00.000Z', 100);
    const newer = payloadAt('2026-12-01T11:00:00.000Z', 200);
    const pick = pickNewestValidSave([older, JSON.stringify(newer), null, null]);
    expect(pick.payload?.data.cash).toBe(200);
    expect(pick.index).toBe(1);
    // A newer valid copy outside the active slot is still a recovery path.
    expect(pick.usedBackup).toBe(true);
  });

  it('falls back to the backup when the latest copy is truncated', () => {
    const backup = payloadAt('2026-12-01T09:00:00.000Z', 321);
    const latest = JSON.stringify(payloadAt('2026-12-01T12:00:00.000Z', 999));
    const truncated = latest.slice(0, Math.floor(latest.length / 2));
    const pick = pickNewestValidSave([truncated, truncated, null, JSON.stringify(backup)]);
    expect(pick.payload?.data.cash).toBe(321);
    expect(pick.usedBackup).toBe(true);
  });

  it('rejects a copy whose checksum no longer matches (bit rot / hand edit)', () => {
    const p = payloadAt('2026-12-01T12:00:00.000Z', 50);
    const tampered = { ...p, data: { ...p.data, cash: 1e9 } };
    const ok = payloadAt('2026-12-01T08:00:00.000Z', 40);
    const pick = pickNewestValidSave([tampered, null, ok, null]);
    expect(pick.payload?.data.cash).toBe(40);
    expect(pick.usedBackup).toBe(true);
  });

  it('returns null when nothing is readable', () => {
    expect(pickNewestValidSave(['{', null, 'x', undefined]).payload).toBeNull();
    expect(pickNewestValidSave([null, null, null, null]).usedBackup).toBe(false);
  });
});

describe('settings model', () => {
  it('defaults and clamps every field', () => {
    const n = normalizeSettings({
      masterVolume: 9,
      renderScale: 0.1,
      fov: 200,
      units: 'stone' as never,
      autosaveIntervalSec: 7,
      textScale: 3,
      language: 'fr' as never,
      viewDistance: 'galaxy' as never,
      fpsCap: 45 as never,
    });
    expect(n.masterVolume).toBe(1);
    expect(n.renderScale).toBe(0.5);
    expect(n.fov).toBe(85);
    expect(n.units).toBe('kg');
    expect(n.autosaveIntervalSec).toBe(60);
    expect(n.textScale).toBe(1.4);
    expect(n.language).toBe('en');
    expect(n.viewDistance).toBe('far');
    expect(n.fpsCap).toBe(60);
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  it('reset to defaults touches only that tab', () => {
    const changed = normalizeSettings({ invertY: true, lookSensitivityY: 2, masterVolume: 0.3, units: 'lb' });
    const r = resetSection(changed, 'controls');
    expect(r.invertY).toBe(false);
    expect(r.lookSensitivityY).toBe(1);
    expect(r.masterVolume).toBe(0.3);
    expect(r.units).toBe('lb');
    // every tab key exists in the defaults
    for (const keys of Object.values(SETTINGS_SECTIONS)) for (const k of keys) expect(k in DEFAULT_SETTINGS).toBe(true);
  });

  it('device prefs round-trip and win over the copy inside a save', () => {
    const st = memStore();
    saveDevicePrefs(normalizeSettings({ units: 'lb', textScale: 1.2 }), st);
    expect(loadDevicePrefs(st)?.units).toBe('lb');
    const s = settingsForLoad({ ...DEFAULT_SETTINGS, units: 'kg', textScale: 1 }, st);
    expect(s.units).toBe('lb');
    expect(s.textScale).toBe(1.2);
  });

  it('corrupt device prefs are ignored, not fatal', () => {
    const st = memStore();
    st.setItem(DEVICE_PREFS_KEY, '{oops');
    expect(loadDevicePrefs(st)).toBeNull();
    expect(settingsForLoad(undefined, st)).toEqual(DEFAULT_SETTINGS);
    st.setItem(DEVICE_PREFS_KEY, '[1,2]');
    expect(loadDevicePrefs(st)).toBeNull();
  });

  it('formats weight, view distance and haptics', () => {
    expect(formatWeight(10, 'kg')).toBe('10.0 kg');
    expect(formatWeight(10, 'lb')).toBe('22.0 lb');
    expect(viewDistanceParams('near').far).toBeLessThan(viewDistanceParams('far').far);
    expect(hapticDuration(20, { hapticsEnabled: false, hapticStrength: 1 })).toBe(0);
    expect(hapticDuration(20, { hapticsEnabled: true, hapticStrength: 0.5 })).toBe(10);
  });

  it('volume sliders are perceptual', () => {
    expect(sliderToGain(0.5)).toBeCloseTo(0.25);
    expect(sliderToGain(2)).toBe(1);
  });
});

describe('localization', () => {
  it('every Spanish key exists in English, placeholders kept', () => {
    const en = STRINGS.en as Record<string, string>;
    for (const [k, v] of Object.entries(STRINGS.es)) {
      expect(en[k]).toBeDefined();
      const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
      expect(ph(v as string)).toBe(ph(en[k]));
    }
  });
  it('translate fills placeholders and falls back to English', () => {
    expect(translate('es', 'pause.resume')).toBe('Reanudar');
    expect(translate('en', 'title.continue', { day: 3, slot: 1 })).toBe('Continue · Day 3 · Yard 1');
    expect(translate(undefined, 'pause.title')).toBe('PAUSED');
  });
});

describe('back / Esc', () => {
  it('on the pause menu resumes instead of asking to exit', () => {
    const closed = {
      exitConfirmOpen: false, passStoreOpen: false, settingsOpen: false, achievementsOpen: false, helpOpen: false,
      titleScreenOpen: false, initialized: true, forklift: { isMounted: false }, customizerOpen: false,
      foundryModalOpen: false, careerModalOpen: false, vehicleCrusherModalOpen: false, vehicleModalOpen: false,
      balerModalOpen: false, stripperModalOpen: false, negotiationModalOpen: false, endOfDayModalOpen: false,
      ledgerModalOpen: false, pauseMenuOpen: false,
    } satisfies BackNavState;
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true })).toBe('close_pause');
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true, settingsOpen: true })).toBe('close_settings');
  });
});

describe('static batching', () => {
  function scene() {
    const root = new THREE.Group();
    const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 5; i += 1) {
      const m = new THREE.Mesh(box, mat(i % 2 ? '#ff0000' : '#00ff00'));
      m.position.set(i * 2, 0, 0);
      m.castShadow = true;
      root.add(m);
    }
    const tagged = new THREE.Group();
    tagged.userData.interact = { kind: 'x' };
    tagged.add(new THREE.Mesh(box, mat('#0000ff')));
    tagged.add(new THREE.Mesh(box, mat('#0000ff')));
    root.add(tagged);
    const glass = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }));
    root.add(glass);
    return { root, glass };
  }

  it('merges same-look meshes (tint baked into vertex colours), keeps raycastable originals', () => {
    const { root, glass } = scene();
    const { merged, hidden } = buildStaticBatch(root, { pruneSmallShadows: false });
    expect(merged.length).toBe(1);
    expect(hidden.length).toBe(5);
    const g = merged[0].geometry;
    expect(g.attributes.position.count).toBe(5 * 24);
    expect(g.attributes.color).toBeDefined();
    // a red box and a green box both appear in the baked colours
    const col = g.attributes.color.array as Float32Array;
    let red = 0;
    let green = 0;
    for (let i = 0; i < col.length; i += 3) {
      if (col[i] > 0.9 && col[i + 1] < 0.1) red += 1;
      if (col[i + 1] > 0.9 && col[i] < 0.1) green += 1;
    }
    expect(red).toBe(2 * 24);
    expect(green).toBe(3 * 24);
    expect((merged[0].material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
    expect(merged[0].castShadow).toBe(true);
    // merged copies never raycast; interact-tagged and transparent meshes untouched
    const rc = new THREE.Raycaster();
    const hits: THREE.Intersection[] = [];
    merged[0].raycast(rc, hits);
    expect(hits.length).toBe(0);
    expect(hidden.includes(glass)).toBe(false);
    // world-space bounds match the originals
    g.computeBoundingBox();
    expect(g.boundingBox!.min.x).toBeCloseTo(-0.5);
    expect(g.boundingBox!.max.x).toBeCloseTo(8.5);
  });

  it('low tier drops shadows of tiny props in the merged batch', () => {
    const root = new THREE.Group();
    const geo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const m1 = new THREE.MeshStandardMaterial();
    for (let i = 0; i < 3; i += 1) {
      const m = new THREE.Mesh(geo, m1);
      m.position.x = i;
      m.castShadow = true;
      root.add(m);
    }
    const { merged } = buildStaticBatch(root, { pruneSmallShadows: true });
    expect(merged.length).toBe(1);
    expect(merged[0].castShadow).toBe(false);
  });
});

describe('juice events', () => {
  const base = (): JuiceSnapshot => ({
    initialized: true,
    titleScreenOpen: false,
    saveSlot: 1,
    playerTeleportSeq: 3,
    cash: 1000,
    xp: 0,
    dayNumber: 1,
    progression: { dailyJobs: { day: 1, jobs: [] }, achievements: [] },
  });
  it('a payout pops cash; loading a yard does not', () => {
    expect(diffJuice(base(), { ...base(), cash: 1071.49 })).toEqual([{ kind: 'cash', amount: 71.49 }]);
    expect(diffJuice({ ...base(), titleScreenOpen: true }, { ...base(), cash: 5000 })).toEqual([]);
    expect(diffJuice(base(), { ...base(), cash: 5000, playerTeleportSeq: 4 })).toEqual([]);
    expect(diffJuice(base(), { ...base(), cash: 900 })).toEqual([]);
  });
  it('level up, achievements and jobs fire once', () => {
    const a = ACHIEVEMENTS[0];
    const next: JuiceSnapshot = {
      ...base(),
      xp: 100000,
      progression: {
        dailyJobs: {
          day: 1,
          jobs: [{ id: 'j1', kind: 'k', metric: 'salesCount', label: 'Sell 3 loads', hint: '', target: 3, baseline: 0, rewardCash: 40, rewardXp: 20, completed: true }],
        },
        achievements: [{ id: a.id, day: 1 }],
      },
    };
    const ev = diffJuice(base(), next);
    expect(ev.map((e) => e.kind).sort()).toEqual(['achievement', 'job', 'levelup']);
    expect(diffJuice(next, { ...next })).toEqual([]);
  });
});
