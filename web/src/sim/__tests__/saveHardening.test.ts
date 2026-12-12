import { afterEach, describe, expect, it } from 'vitest';
import {
  clearSaveSlot,
  computeSaveChecksum,
  createSavePayload,
  loadLatestSave,
  pickNewestValidSave,
  saveToStorage,
  validateSavePayload,
  type SaveDataV11,
  type ScrapItemState,
  type SavePayload,
} from '../saveSystem';
import { buildSaveData, useGameStore } from '../store';
import { applyBillingUpdate, type EntitlementState } from '../entitlements';
import { normalizeDailyStreak } from '../yardRank';

function baseData(patch: Partial<SaveDataV11> = {}): SaveDataV11 {
  return { ...buildSaveData(useGameStore.getState()), ...patch };
}
function payloadAt(iso: string, cash: number): SavePayload {
  return { ...createSavePayload(baseData({ cash })), savedAtIso: iso };
}
function crafted(data: unknown, schemaVersion = 11): SavePayload {
  return {
    schemaVersion,
    savedAtIso: '2026-12-01T10:00:00.000Z',
    checksum: computeSaveChecksum(data),
    data: data as SaveDataV11,
  };
}

describe('save sanitizing (checksum-valid but malformed)', () => {
  it('returns a well-formed save untouched (same data, same checksum)', () => {
    const data = baseData({ cash: 4321 });
    data.foundry = { ...data.foundry, stream: 'copper' };
    const p = createSavePayload(data);
    const roundTripped = validateSavePayload(JSON.parse(JSON.stringify(p)));
    expect(roundTripped?.checksum).toBe(p.checksum);
    expect(roundTripped?.data).toEqual(p.data);
    // In-memory (IndexedDB-style) copy: identical object back.
    expect(validateSavePayload(p)?.data).toBe(p.data);
    expect(validateSavePayload(p)?.data.foundry.stream).toBe('copper');
  });

  it('repairs NaN/Infinity fields instead of poisoning the yard', () => {
    const good: ScrapItemState = {
      id: 'item-good', grade: 'ferrous_steel', weightKg: 10,
      position: [0, 0, 0], rotationY: 0, zone: 'yard', sortedBonus: false,
    };
    const data = baseData({
      xp: Number.POSITIVE_INFINITY,
      dayNumber: Number.NaN,
      heldItemId: 'item-gone',
      marketMultipliers: { ferrous_steel: null } as never,
      items: [
        good,
        { ...good }, // duplicate id
        { ...good, id: 'item-nan', weightKg: Number.NaN },
        { ...good, id: 'item-grade', grade: 'unobtainium' as never },
        null as never,
      ],
    });
    const v = validateSavePayload(crafted(data));
    expect(v).not.toBeNull();
    expect(v!.data.xp).toBe(0);
    expect(v!.data.dayNumber).toBe(1);
    expect(v!.data.heldItemId).toBeNull();
    expect(v!.data.marketMultipliers.ferrous_steel).toBe(1);
    expect(v!.data.marketMultipliers.copper_pipe).toBe(1);
    expect(v!.data.items.map((i) => i.id)).toEqual(['item-good']);
    // The repaired payload is self-consistent for the next save/load cycle.
    expect(validateSavePayload(JSON.parse(JSON.stringify(v)))?.data).toEqual(v!.data);
  });

  it('rejects non-finite cash so the backup copy wins', () => {
    const data = baseData({ cash: Number.POSITIVE_INFINITY });
    expect(validateSavePayload(crafted(data))).toBeNull();
  });

  it('migrates a partial v8 save missing settings and market multipliers', () => {
    const v8 = {
      cash: 777, reputation: 12, xp: 40, dayNumber: 3,
      totalKgSold: 0, totalSalesCount: 0,
      playerPosition: [0, 0, 0], playerYaw: 0, playerPitch: 0,
      cameraMode: 'fps', equippedTool: 'hands', heldItemId: null,
      items: [], activeCustomer: null, purchaseHistory: [],
      // settings and marketMultipliers absent (partial/hand-built save)
    };
    const v = validateSavePayload(crafted(v8, 8));
    expect(v?.schemaVersion).toBe(11);
    expect(v?.data.cash).toBe(777);
    expect(v?.data.marketMultipliers.ferrous_steel).toBe(1);
    expect(v?.data.settings).toBeTypeOf('object');
    expect(v?.data.wireStripper.status).toBe('idle');
  });
});

describe('clock handling when picking the newest copy', () => {
  const now = Date.parse('2026-12-11T12:00:00.000Z');

  it('a future-dated copy does not beat a normally-dated newer save', () => {
    const future = payloadAt('2027-12-11T12:00:00.000Z', 999);
    const real = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const pick = pickNewestValidSave([future, JSON.stringify(real), null, null], now);
    expect(pick.payload?.data.cash).toBe(200);
  });

  it('a future-dated copy still loads when it is the only readable one', () => {
    const future = payloadAt('2027-12-11T12:00:00.000Z', 999);
    const pick = pickNewestValidSave([future, null, null, null], now);
    expect(pick.payload?.data.cash).toBe(999);
  });

  it('small clock skew is still trusted', () => {
    const skewed = payloadAt('2026-12-11T12:00:30.000Z', 300);
    const older = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const pick = pickNewestValidSave([older, JSON.stringify(skewed), null, null], now);
    expect(pick.payload?.data.cash).toBe(300);
  });

  it('reports backup use only when a backup copy was picked', () => {
    const latest = payloadAt('2026-12-11T11:00:00.000Z', 200);
    const backup = payloadAt('2026-12-11T10:00:00.000Z', 100);
    expect(pickNewestValidSave([latest, '{corrupt', backup, null], now).usedBackup).toBe(false);
    expect(pickNewestValidSave(['{corrupt', null, backup, null], now).usedBackup).toBe(true);
  });
});

describe('storage write ordering', () => {
  const store = new Map<string, string>();
  const fakeLocalStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  afterEach(() => {
    store.clear();
    delete (globalThis as { localStorage?: unknown }).localStorage;
    delete (globalThis as { indexedDB?: unknown }).indexedDB;
  });

  it('concurrent save/clear/save land in call order', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    const a = saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 111), 1);
    const b = clearSaveSlot(1);
    const c = saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 222), 1);
    await Promise.all([a, b, c]);
    expect((await loadLatestSave(1))?.data.cash).toBe(222);
    // An erase queued after a save is not undone by that save landing late.
    const d = saveToStorage(payloadAt('2026-12-11T12:00:00.000Z', 333), 1);
    const e = clearSaveSlot(1);
    await Promise.all([d, e]);
    expect(await loadLatestSave(1)).toBeNull();
  });

  it('explicit reset erases the stored backups, not just the newest copy', async () => {
    (globalThis as { localStorage?: unknown }).localStorage = fakeLocalStorage;
    await saveToStorage(payloadAt('2026-12-11T10:00:00.000Z', 5555), 1);
    await saveToStorage(payloadAt('2026-12-11T11:00:00.000Z', 6666), 1);
    expect(store.has('scrapyard_sim_fallback_v1_prev')).toBe(true);
    useGameStore.setState({ saveSlot: 1 });
    await useGameStore.getState().resetNewGame();
    expect(store.has('scrapyard_sim_fallback_v1_prev')).toBe(false);
    expect((await loadLatestSave(1))?.data.cash).toBe(1200);
  });

  it('loads IndexedDB saves when localStorage access is blocked', async () => {
    const saved = payloadAt('2026-12-11T12:00:00.000Z', 909);
    const values = new Map<string, unknown>([['autosave_a', saved]]);
    const fakeDb = {
      transaction: () => ({
        objectStore: () => ({
          get: (key: string) => {
            const request: { result?: unknown; onsuccess?: () => void; onerror?: () => void } = {};
            queueMicrotask(() => {
              request.result = values.get(key);
              request.onsuccess?.();
            });
            return request;
          },
        }),
      }),
      close: () => undefined,
    };
    (globalThis as { indexedDB?: unknown }).indexedDB = {
      open: () => {
        const request: { result?: unknown; onsuccess?: () => void; onerror?: () => void } = {
          result: fakeDb,
        };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      },
    };
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => { throw new Error('localStorage blocked'); },
      setItem: () => { throw new Error('localStorage blocked'); },
      removeItem: () => { throw new Error('localStorage blocked'); },
    };
    expect((await loadLatestSave(1))?.data.cash).toBe(909);
  });

  it('reports a failed save when both durable storage paths fail', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => null,
      setItem: () => { throw new Error('storage blocked'); },
      removeItem: () => { throw new Error('storage blocked'); },
    };
    expect(await saveToStorage(payloadAt('2026-12-11T12:00:00.000Z', 777), 1)).toBe(false);
  });

  it('reports slot deletion failure when storage refuses removal', async () => {
    delete (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => 'still-present',
      setItem: () => undefined,
      removeItem: () => { throw new Error('storage blocked'); },
    };
    expect(await clearSaveSlot(1)).toBe(false);
  });
});

describe('entitlement + streak guards', () => {
  const owned: EntitlementState = {
    ownsPass: true, pending: false, storeAvailable: true, price: '$4.99',
    source: 'play', platform: 'android', mock: null, busy: false, message: null, messageKey: null,
  };

  it('a billing update for another product cannot revoke the pass', () => {
    const next = applyBillingUpdate(owned, {
      event: 'restore', productId: 'some_other_product',
      owned: false, pending: false, available: true,
    });
    expect(next.ownsPass).toBe(true);
  });

  it('impossible streak dates are discarded', () => {
    expect(normalizeDailyStreak({ lastClaimDate: '2026-02-31', streak: 3, best: 3 }).lastClaimDate).toBeNull();
    expect(normalizeDailyStreak({ lastClaimDate: '2026-02-28', streak: 3, best: 3 }).lastClaimDate).toBe('2026-02-28');
  });
});
