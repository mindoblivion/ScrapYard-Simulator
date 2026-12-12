import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  DAILY_JOBS_PER_DAY,
  addSoldKg,
  computeMetrics,
  createInitialLifetimeStats,
  dailyJobProgress,
  generateDailyJobs,
  materialFamily,
  normalizeLifetimeStats,
  syncProgression,
  type ProgressMetrics,
} from '../progression';
import {
  applyBillingUpdate,
  autoSortActive,
  canUseSaveSlot,
  effectiveSimSpeed,
  parseMockMode,
  useEntitlements,
  type EntitlementState,
} from '../entitlements';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  createSavePayload,
  migrateV9ToV10,
  validateSavePayload,
  type SaveDataV9,
} from '../saveSystem';
import {
  DEFAULT_SETTINGS,
  buildSaveData,
  normalizeSettings,
  stateFromSaveData,
  useGameStore,
} from '../store';
import { resolveBackAction, type BackNavState } from '../backNav';
import {
  DEFAULT_PLAYER_APPEARANCE,
  OWNER_GOLD,
  applyOwnerSet,
  stripPremiumCosmetics,
  usesPremiumCosmetics,
} from '../characterAppearance';
import { resolveGfxTier } from '../../scene/quality';
import { BALER_POS, MATERIAL_HANDLER_POS } from '../yardLayout';

function metrics(over: Partial<ProgressMetrics> = {}): ProgressMetrics {
  return {
    kgSold: 0,
    salesCount: 0,
    copperKgSold: 0,
    aluminumKgSold: 0,
    ferrousKgSold: 0,
    wireStrippedKg: 0,
    balesMade: 0,
    shellsCrushed: 0,
    foundryBatches: 0,
    lotsBought: 0,
    carsBought: 0,
    partsPulled: 0,
    millContractsDone: 0,
    dailyJobsDone: 0,
    dayNumber: 1,
    cash: 1200,
    careerLevel: 1,
    upgradeLevels: 0,
    ...over,
  };
}

describe('daily jobs', () => {
  it('issues 3 distinct, deterministic jobs per day; day 1 starts with an easy sales job', () => {
    const a = generateDailyJobs(1, metrics());
    const b = generateDailyJobs(1, metrics());
    expect(a.jobs).toHaveLength(DAILY_JOBS_PER_DAY);
    expect(a).toEqual(b);
    expect(new Set(a.jobs.map((j) => j.kind)).size).toBe(3);
    expect(a.jobs[0].kind).toBe('sales');
    expect(generateDailyJobs(2, metrics({ dayNumber: 2 })).jobs.map((j) => j.id)).not.toEqual(a.jobs.map((j) => j.id));
  });

  it('only offers machines the player can reach (crusher / foundry / parts gated)', () => {
    for (let d = 1; d < 40; d += 1) {
      const kinds = generateDailyJobs(d, metrics({ dayNumber: d })).jobs.map((j) => j.kind);
      expect(kinds).not.toContain('crush');
      expect(kinds).not.toContain('smelt');
      expect(kinds).not.toContain('parts');
    }
    const seen = new Set<string>();
    for (let d = 1; d < 60; d += 1) {
      generateDailyJobs(d, metrics({ dayNumber: d, careerLevel: 12, carsBought: 1 })).jobs.forEach((j) => seen.add(j.kind));
    }
    expect(seen.has('crush') || seen.has('smelt') || seen.has('parts')).toBe(true);
  });

  it('progress counts only what happened after the job was issued, and pays once', () => {
    const m0 = metrics({ salesCount: 5 });
    const prog = { dailyJobs: generateDailyJobs(1, m0), achievements: [] };
    const job = prog.dailyJobs.jobs[0];
    expect(dailyJobProgress(job, m0)).toBe(0);
    const m1 = { ...m0, salesCount: 5 + job.target };
    const r = syncProgression(prog, m1);
    expect(r.newlyCompletedJobs.map((j) => j.id)).toContain(job.id);
    expect(r.cashReward).toBeGreaterThanOrEqual(job.rewardCash);
    const again = syncProgression(r.progression, m1);
    expect(again.newlyCompletedJobs).toHaveLength(0);
    expect(again.cashReward).toBe(0);
  });

  it('a new day replaces the jobs', () => {
    const prog = { dailyJobs: generateDailyJobs(1, metrics()), achievements: [] };
    const r = syncProgression(prog, metrics({ dayNumber: 2 }));
    expect(r.changed).toBe(true);
    expect(r.progression.dailyJobs.day).toBe(2);
  });
});

describe('achievements', () => {
  it('has about 20 unique achievements', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(18);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it('unlock once with XP; finishing daily jobs counts toward the jobs achievement', () => {
    const prog = { dailyJobs: { day: 1, jobs: [] }, achievements: [] };
    const r = syncProgression(prog, metrics({ salesCount: 1 }));
    expect(r.newlyUnlocked.map((a) => a.id)).toContain('first_sale');
    expect(r.xpReward).toBeGreaterThan(0);
    const r2 = syncProgression(r.progression, metrics({ salesCount: 2 }));
    expect(r2.newlyUnlocked).toHaveLength(0);
  });
});

describe('lifetime stats', () => {
  it('groups sold weight by material family', () => {
    expect(materialFamily('bare_bright_copper')).toBe('copper');
    expect(materialFamily('aluminum_bale')).toBe('aluminum');
    const s = addSoldKg(createInitialLifetimeStats(), [
      { grade: 'copper_pipe', weightKg: 3.2 },
      { grade: 'copper_ingot', weightKg: 10 },
      { grade: 'aluminum_can', weightKg: 1.1 },
    ]);
    expect(s.kgSoldByFamily.copper).toBeCloseTo(13.2);
    expect(s.kgSoldByFamily.aluminum).toBeCloseTo(1.1);
  });

  it('normalizes junk', () => {
    expect(normalizeLifetimeStats({ lotsBought: -3, kgSoldByFamily: { copper: 'x' } }).lotsBought).toBe(0);
  });
});

describe('save schema v10', () => {
  function v9Data(): SaveDataV9 {
    const fresh = buildSaveData(useGameStore.getState());
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { lifetimeStats, progression, ...v9 } = fresh;
    return {
      ...v9,
      totalSalesCount: 30,
      totalKgSold: 600,
      purchaseHistory: [{ outcome: 'purchased' }, { outcome: 'rejected' }] as unknown as SaveDataV9['purchaseHistory'],
    };
  }

  it('migrates a v9 save: lifetime seeded from ledgers, met achievements marked without payout', () => {
    const v9 = v9Data();
    const migrated = validateSavePayload({ schemaVersion: 9, savedAtIso: 'x', checksum: computeSaveChecksum(v9), data: v9 });
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.lifetimeStats?.lotsBought).toBe(1);
    const ids = migrated?.data.progression?.achievements.map((a) => a.id) ?? [];
    expect(ids).toContain('first_sale');
    expect(ids).toContain('sales_25');
    expect(ids).toContain('kg_500');
    expect(migrated?.data.progression?.achievements.every((a) => a.day === 0)).toBe(true);
    expect(migrated?.data.cash).toBe(v9.cash);
  });

  it('migrateV9ToV10 issues today\'s jobs against current totals (no instant completion)', () => {
    const v10 = migrateV9ToV10(v9Data());
    const m = computeMetrics({ ...v10, lifetimeStats: v10.lifetimeStats! } as Parameters<typeof computeMetrics>[0]);
    for (const j of v10.progression!.dailyJobs.jobs) expect(dailyJobProgress(j, m)).toBe(0);
  });

  it('round trips progression, lifetime stats and new settings', () => {
    const s = useGameStore.getState();
    const data = buildSaveData({
      ...s,
      lifetimeStats: { ...createInitialLifetimeStats(), lotsBought: 4 },
      settings: { ...s.settings, musicVolume: 0.2, gfxTier: 'low' },
    });
    const payload = validateSavePayload(JSON.parse(JSON.stringify(createSavePayload(data))));
    const restored = stateFromSaveData(payload!.data);
    expect(restored.lifetimeStats?.lotsBought).toBe(4);
    expect(restored.settings?.musicVolume).toBeCloseTo(0.2);
    expect(restored.settings?.gfxTier).toBe('low');
  });

  it('normalizeSettings defaults the new fields and clamps volumes', () => {
    const n = normalizeSettings({ fpsCap: 30, soundEnabled: true, hapticsEnabled: false, lookSensitivity: 1, musicVolume: 7 });
    expect(n.musicVolume).toBe(1);
    expect(n.sfxVolume).toBe(DEFAULT_SETTINGS.sfxVolume);
    expect(n.gfxTier).toBe('auto');
  });
});

describe('store integration', () => {
  beforeEach(async () => {
    useEntitlements.setState({ ownsPass: false });
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false, passStoreOpen: false });
  });

  it('selling copper feeds lifetime stats, and the progression sync pays a finished daily job', () => {
    const s = useGameStore.getState();
    const pipe = s.items.find((i) => i.grade === 'copper_pipe')!;
    useGameStore.setState({
      items: s.items.map((i) => (i.id === pipe.id ? { ...i, zone: 'scale' as const } : i)),
    });
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().lifetimeStats.kgSoldByFamily.copper).toBeCloseTo(pipe.weightKg, 1);
    // Force a "1 sale" job that the sale above already satisfies
    const job = { ...useGameStore.getState().progression.dailyJobs.jobs[0], metric: 'salesCount' as const, target: 1, baseline: 0, completed: false };
    useGameStore.setState({ progression: { ...useGameStore.getState().progression, dailyJobs: { day: 1, jobs: [job] } } });
    const cash0 = useGameStore.getState().cash;
    useGameStore.getState().syncProgression();
    const after = useGameStore.getState();
    // The same sync also banks any finished objectives (e.g. "first sale"),
    // so cash rises by at least the daily-job reward — assert the floor, not an
    // exact total, so adding objectives never re-breaks this test.
    expect(after.cash).toBeGreaterThanOrEqual(cash0 + job.rewardCash - 0.005);
    expect(after.progression.dailyJobs.jobs[0].completed).toBe(true);
    expect(after.lifetimeStats.dailyJobsDone).toBe(1);
    expect(after.progression.achievements.map((a) => a.id)).toContain('first_sale');
  });

  it('slot 2 needs the pass: without it the title opens the pass card instead', async () => {
    const ok = await useGameStore.getState().startFromTitle(2, true);
    expect(ok).toBe(false);
    expect(useGameStore.getState().passStoreOpen).toBe(true);
  });

  it('material handler: locked without the pass, grapples aluminum into an open baler with it', () => {
    expect(useGameStore.getState().operateMaterialHandler()).toBe(0);
    expect(useGameStore.getState().passStoreOpen).toBe(true);

    useEntitlements.setState({ ownsPass: true });
    const hb = useGameStore.getState().hydraulicBaler;
    useGameStore.setState({ hydraulicBaler: { ...hb, doorState: 'open', doorLocked: false, ramPosition: 0 }, handlerBusy: false });
    const alu = useGameStore.getState().items.filter((i) => i.grade === 'aluminum_can' || i.grade === 'aluminum_sheet');
    expect(alu.length).toBeGreaterThan(0);
    const moved = useGameStore.getState().operateMaterialHandler();
    expect(moved).toBeGreaterThan(0);
    expect(useGameStore.getState().hydraulicBaler.loadedItems.length).toBe(moved);
    expect(useGameStore.getState().lifetimeStats.handlerCycles).toBe(1);
  });

  it('material handler magnet lifts nearby steel onto the scale deck', () => {
    useEntitlements.setState({ ownsPass: true });
    const items = useGameStore.getState().items;
    const steel = { ...items.find((i) => i.grade === 'ferrous_steel')!, position: [MATERIAL_HANDLER_POS[0] + 3, 0.18, MATERIAL_HANDLER_POS[2]] as [number, number, number] };
    useGameStore.setState({ items: items.map((i) => (i.id === steel.id ? steel : i)), handlerMode: 'magnet', handlerBusy: false });
    expect(useGameStore.getState().operateMaterialHandler()).toBeGreaterThan(0);
    expect(useGameStore.getState().items.find((i) => i.id === steel.id)?.zone).toBe('scale');
  });

  it('auto-sort conveyor sorts one loose clean piece per interval, only with the pass and the setting', () => {
    useGameStore.getState().tickAutoSort(10);
    expect(useGameStore.getState().items.some((i) => i.zone === 'bin')).toBe(false);
    useEntitlements.setState({ ownsPass: true });
    useGameStore.getState().updateSettings({ autoSort: true });
    useGameStore.getState().tickAutoSort(10);
    const inBin = useGameStore.getState().items.filter((i) => i.zone === 'bin');
    expect(inBin).toHaveLength(1);
    expect(inBin[0].sortedBonus).toBe(true);
  });

  it('auto-sort conveyor stops while the game is paused', () => {
    useEntitlements.setState({ ownsPass: true });
    useGameStore.getState().updateSettings({ autoSort: true });
    useGameStore.getState().setPauseMenuOpen(true);
    useGameStore.getState().tickAutoSort(10);
    expect(useGameStore.getState().items.some((i) => i.zone === 'bin')).toBe(false);
    useGameStore.getState().setPauseMenuOpen(false);
    useGameStore.getState().tickAutoSort(10);
    expect(useGameStore.getState().items.filter((i) => i.zone === 'bin')).toHaveLength(1);
  });

  it('crane sits on the baler pad, clear of the baler', () => {
    expect(Math.hypot(MATERIAL_HANDLER_POS[0] - BALER_POS[0], MATERIAL_HANDLER_POS[2] - BALER_POS[2])).toBeGreaterThan(3);
  });
});

describe('entitlements', () => {
  const base: EntitlementState = {
    ownsPass: false,
    pending: false,
    storeAvailable: false,
    price: null,
    source: 'none',
    platform: 'android',
    mock: null,
    busy: false,
    message: null,
    messageKey: null,
  };

  it('a successful Play restore is the source of truth (grants and revokes)', () => {
    const owned = applyBillingUpdate(base, { event: 'restore', owned: true, pending: false, available: true, authoritative: true, price: '$4.99' });
    expect(owned.ownsPass).toBe(true);
    expect(owned.source).toBe('play');
    expect(owned.price).toBe('$4.99');
    const refunded = applyBillingUpdate({ ...owned, source: 'cache' }, { event: 'restore', owned: false, pending: false, available: true, authoritative: true });
    expect(refunded.ownsPass).toBe(false);
  });

  it('store unavailable / errors keep the cached entitlement', () => {
    const cached = { ...base, ownsPass: true, source: 'cache' as const };
    expect(applyBillingUpdate(cached, { event: 'unavailable', owned: false, pending: false, available: false }).ownsPass).toBe(true);
    expect(applyBillingUpdate(cached, { event: 'state', owned: false, pending: false, available: false }).ownsPass).toBe(true);
  });

  it('pending payments never unlock; cancel shows a message', () => {
    const pending = applyBillingUpdate(base, { event: 'purchase', owned: false, pending: true, available: true });
    expect(pending.ownsPass).toBe(false);
    expect(pending.pending).toBe(true);
    expect(pending.message).toMatch(/pending/i);
    expect(applyBillingUpdate(base, { event: 'cancelled', owned: false, pending: false, available: true }).message).toMatch(/cancel/i);
  });

  it('explicit null price clears a stale price; other products are ignored', () => {
    const priced = { ...base, price: '$4.99' };
    expect(applyBillingUpdate(priced, { event: 'product', owned: false, pending: false, available: true, price: null }).price).toBeNull();
    // Absent price field (old payloads) keeps the last known price.
    expect(applyBillingUpdate(priced, { event: 'state', owned: false, pending: false, available: true }).price).toBe('$4.99');
    const other = applyBillingUpdate(priced, { event: 'restore', productId: 'some_other_product', owned: true, pending: false, available: true, price: '$0.99' });
    expect(other.ownsPass).toBe(false);
    expect(other.price).toBe('$4.99');
  });

  it('store errors are generic and localized, never raw Play debug text', () => {
    const err = applyBillingUpdate({ ...base, busy: true }, { event: 'purchase_error', owned: false, pending: false, available: true, message: 'Billing service unavailable on device.' });
    expect(err.message).toBe('Store error. Please try again.');
    expect(err.messageKey).toBe('pass.msg.storeError');
    expect(applyBillingUpdate(base, { event: 'cancelled', owned: false, pending: false, available: true }).messageKey).toBe('pass.msg.cancelled');
  });

  it('browser mock flags', () => {
    expect(parseMockMode('?premium=1')).toBe('owned');
    expect(parseMockMode('?debug&premium=0')).toBe('not_owned');
    expect(parseMockMode('?premium=store')).toBe('store');
    expect(parseMockMode('?debug')).toBeNull();
  });

  it('gates', () => {
    expect(canUseSaveSlot(1, false)).toBe(true);
    expect(canUseSaveSlot(2, false)).toBe(false);
    expect(canUseSaveSlot(2, true)).toBe(true);
    expect(effectiveSimSpeed({ doubleSpeed: true }, false)).toBe(1);
    expect(effectiveSimSpeed({ doubleSpeed: true }, true)).toBe(2);
    expect(autoSortActive({ autoSort: true }, false)).toBe(false);
  });
});

describe('owner cosmetics', () => {
  it("owner's set uses owner colours; losing the pass strips them back to defaults", () => {
    const owner = applyOwnerSet(DEFAULT_PLAYER_APPEARANCE);
    expect(owner.headwearColor).toBe(OWNER_GOLD);
    expect(usesPremiumCosmetics(owner)).toBe(true);
    const stripped = stripPremiumCosmetics(owner);
    expect(usesPremiumCosmetics(stripped)).toBe(false);
    expect(stripped.headwearColor).toBe(DEFAULT_PLAYER_APPEARANCE.headwearColor);
    expect(stripped.headwear).toBe('hard_hat');
  });
});

describe('hardware back', () => {
  const closed: BackNavState = {
    exitConfirmOpen: false,
    passStoreOpen: false,
    settingsOpen: false,
    achievementsOpen: false,
    helpOpen: false,
    titleScreenOpen: false,
    initialized: true,
    forklift: { isMounted: false },
    customizerOpen: false,
    foundryModalOpen: false,
    careerModalOpen: false,
    vehicleCrusherModalOpen: false,
    vehicleModalOpen: false,
    balerModalOpen: false,
    stripperModalOpen: false,
    negotiationModalOpen: false,
    endOfDayModalOpen: false,
    ledgerModalOpen: false,
    pauseMenuOpen: false,
  };
  it('closes the top sheet, otherwise opens pause; pause then back asks before exiting', () => {
    expect(resolveBackAction(closed)).toBe('open_pause');
    expect(resolveBackAction({ ...closed, balerModalOpen: true })).toBe('close_baler');
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true })).toBe('close_pause');
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true, settingsOpen: true })).toBe('close_settings');
    expect(resolveBackAction({ ...closed, pauseMenuOpen: true, exitConfirmOpen: true })).toBe('close_exit_confirm');
    expect(resolveBackAction({ ...closed, titleScreenOpen: true })).toBe('ask_exit');
    expect(resolveBackAction({ ...closed, titleScreenOpen: true, passStoreOpen: true })).toBe('close_pass_store');
    expect(resolveBackAction({ ...closed, forklift: { isMounted: true } })).toBe('dismount_forklift');
  });
});

describe('graphics setting', () => {
  it('URL > explicit setting > 30 fps battery mode > device', () => {
    expect(resolveGfxTier({ forced: 'high', setting: 'low', fpsCap: 60, device: 'medium' })).toBe('high');
    expect(resolveGfxTier({ forced: null, setting: 'low', fpsCap: 60, device: 'high' })).toBe('low');
    expect(resolveGfxTier({ forced: null, setting: 'auto', fpsCap: 30, device: 'high' })).toBe('low');
    expect(resolveGfxTier({ forced: null, setting: 'auto', fpsCap: 60, device: 'medium' })).toBe('medium');
  });
});
