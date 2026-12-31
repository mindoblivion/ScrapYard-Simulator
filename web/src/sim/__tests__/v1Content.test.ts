import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateCustomerDelivery } from '../customers';
import { diffJuice, type JuiceSnapshot } from '../juice';
import { MATERIAL_REGISTRY, isItemMagnetic } from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  migrateV10ToV11,
  validateSavePayload,
  type SaveDataV10,
} from '../saveSystem';
import { buildSaveData, nextScaleSlot, SCALE_ZONE, stateFromSaveData, useGameStore } from '../store';
import {
  VEHICLE_VARIANTS,
  computeRemainingShellState,
  generateIncomingVehicle,
  pickVehicleVariant,
} from '../vehicles';
import {
  YARD_RANKS,
  applyShiftStars,
  bigSaleTier,
  claimDailyBonus,
  createInitialDailyStreak,
  createInitialYardRank,
  normalizeDailyStreak,
  normalizeYardRank,
  shiftQuotaTargets,
  shiftStarBonus,
  shiftStars,
  yardRankFor,
} from '../yardRank';

const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h, 0, 0);

describe('shift quota stars', () => {
  it('targets rise with the day and stars follow gross sales', () => {
    const d1 = shiftQuotaTargets(1);
    const d10 = shiftQuotaTargets(10);
    expect(d1[0]).toBeLessThan(d1[1]);
    expect(d1[1]).toBeLessThan(d1[2]);
    expect(d10[0]).toBeGreaterThan(d1[0]);
    expect(shiftQuotaTargets(500)).toEqual(shiftQuotaTargets(30)); // capped
    expect(shiftStars(0, 1)).toBe(0);
    expect(shiftStars(d1[0], 1)).toBe(1);
    expect(shiftStars(d1[1] + 1, 1)).toBe(2);
    expect(shiftStars(d1[2], 1)).toBe(3);
  });

  it('bonus grows with stars, third star is worth the most', () => {
    expect(shiftStarBonus(0, 5)).toEqual({ cash: 0, xp: 0 });
    const one = shiftStarBonus(1, 5).cash;
    const two = shiftStarBonus(2, 5).cash;
    const three = shiftStarBonus(3, 5).cash;
    expect(two - one).toBeLessThan(three - two);
  });
});

describe('yard rank ladder', () => {
  it('pays each rank exactly once as stars accumulate', () => {
    let st = createInitialYardRank();
    const paid: string[] = [];
    for (let i = 0; i < 30; i += 1) {
      const r = applyShiftStars(st, 3);
      paid.push(...r.newRanks.map((x) => x.id));
      st = r.state;
    }
    expect(st.totalStars).toBe(90);
    expect(paid).toEqual(YARD_RANKS.slice(1).map((r) => r.id));
    expect(new Set(paid).size).toBe(paid.length);
    expect(yardRankFor(90).rank.id).toBe('empire');
    expect(yardRankFor(90).next).toBeNull();
    expect(yardRankFor(7).rank.id).toBe('neighborhood');
    expect(yardRankFor(7).next?.id).toBe('licensed');
  });

  it('normalizes junk from old or hand-edited saves', () => {
    expect(normalizeYardRank(undefined)).toEqual(createInitialYardRank());
    const n = normalizeYardRank({ totalStars: -4, claimed: ['county', 7], lastShiftStars: 9 });
    expect(n.totalStars).toBe(0);
    expect(n.claimed).toEqual(['backlot', 'county']);
    expect(n.lastShiftStars).toBe(3);
  });
});

describe('daily bonus streak', () => {
  it('counts consecutive calendar days, caps the reward at day 7, resets after a gap', () => {
    let st = createInitialDailyStreak();
    const cash: number[] = [];
    for (let d = 1; d <= 9; d += 1) {
      const r = claimDailyBonus(st, at(2026, 12, d))!;
      cash.push(r.cash);
      st = r.state;
    }
    expect(st.streak).toBe(9);
    expect(cash).toEqual([50, 75, 100, 125, 150, 200, 300, 300, 300]);
    // Same day again: nothing.
    expect(claimDailyBonus(st, at(2026, 12, 9, 23))).toBeNull();
    // Skip a day: streak restarts at 1, best is kept.
    const r = claimDailyBonus(st, at(2026, 12, 11))!;
    expect(r.streak).toBe(1);
    expect(r.cash).toBe(50);
    expect(r.state.best).toBe(9);
  });

  it('crosses month/year boundaries and ignores a clock set backwards', () => {
    const a = claimDailyBonus(createInitialDailyStreak(), at(2026, 12, 31))!;
    const b = claimDailyBonus(a.state, at(2027, 1, 1))!;
    expect(b.streak).toBe(2);
    expect(claimDailyBonus(b.state, at(2026, 12, 30))).toBeNull();
  });

  it('normalizes a malformed save', () => {
    expect(normalizeDailyStreak({ lastClaimDate: 'yesterday', streak: 'x' })).toEqual({ lastClaimDate: null, streak: 0, best: 0 });
  });
});

describe('big sale feedback', () => {
  const base: JuiceSnapshot = {
    initialized: true,
    titleScreenOpen: false,
    saveSlot: 1,
    playerTeleportSeq: 0,
    cash: 1000,
    xp: 0,
    dayNumber: 1,
    progression: useGameStore.getState().progression,
    lastSaleReceipt: null,
  };

  it('tiers by payout', () => {
    expect(bigSaleTier(249.99)).toBe(0);
    expect(bigSaleTier(250)).toBe(1);
    expect(bigSaleTier(1200)).toBe(2);
    expect(bigSaleTier(9000)).toBe(3);
  });

  it('fires one banner per new receipt, none for small sales', () => {
    const small = diffJuice(base, { ...base, cash: 1040, lastSaleReceipt: { id: 1, payout: 40, weightKg: 12 } });
    expect(small.some((e) => e.kind === 'bigsale')).toBe(false);
    const big = { ...base, cash: 2300, lastSaleReceipt: { id: 2, payout: 1300, weightKg: 520 } };
    const ev = diffJuice(base, big).find((e) => e.kind === 'bigsale');
    expect(ev).toMatchObject({ kind: 'bigsale', tier: 2, label: 'HUGE HAUL', amount: 1300 });
    // Same receipt again (any other store change) does not re-fire.
    expect(diffJuice(big, { ...big, xp: 10 }).some((e) => e.kind === 'bigsale')).toBe(false);
  });
});

describe('new scrap at the gate', () => {
  afterEach(() => vi.restoreAllMocks());

  it('stainless is non-magnetic and unsortable; radiators sit between brass and copper', () => {
    expect(isItemMagnetic('stainless_steel')).toBe(false);
    expect(MATERIAL_REGISTRY.stainless_steel.canEarnSortBonus).toBe(false);
    const rad = MATERIAL_REGISTRY.copper_radiator.basePricePerKg;
    expect(rad).toBeLessThan(MATERIAL_REGISTRY.copper_pipe.basePricePerKg);
    expect(rad).toBeLessThan(MATERIAL_REGISTRY.brass_valve.basePricePerKg);
    expect(MATERIAL_REGISTRY.stainless_steel.basePricePerKg).toBeGreaterThan(MATERIAL_REGISTRY.ferrous_steel.basePricePerKg);
  });

  it('only shows up once the yard is established', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const seen = (day: number) => {
      const g = new Set<string>();
      for (let i = 0; i < 160; i += 1) for (const it of generateCustomerDelivery(day, 10, mults).worldItems) g.add(it.grade);
      return g;
    };
    const d1 = seen(1);
    expect(d1.has('stainless_steel')).toBe(false);
    expect(d1.has('copper_radiator')).toBe(false);
    const d3 = seen(3);
    expect(d3.has('stainless_steel')).toBe(true);
    expect(d3.has('copper_radiator')).toBe(false);
    const d6 = seen(6);
    expect(d6.has('copper_radiator')).toBe(true);
  });
});

describe('vehicle variants', () => {
  it('day 1-2 always sedans (seeded rolls unchanged); later days roll pickups and vans', () => {
    const mults = useGameStore.getState().marketMultipliers;
    expect(generateIncomingVehicle(2, 10, mults, { seed: 42 }).variant).toBeUndefined();
    expect(pickVehicleVariant(2, 0.99)).toBe('sedan');
    expect(pickVehicleVariant(3, 0.99)).toBe('pickup');
    expect(pickVehicleVariant(4, 0.1)).toBe('sedan');
    expect(pickVehicleVariant(6, 0.1)).toBe('van');
  });

  it('a pickup is a heavier car with bigger parts and a heavier shell, priced accordingly', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const opts = { seed: 7, forcedPersonality: 'regular_owner' as const, forcedConditionPct: 70, missingCat: false };
    const sedan = generateIncomingVehicle(8, 10, mults, { ...opts, variant: 'sedan' });
    const truck = generateIncomingVehicle(8, 10, mults, { ...opts, variant: 'pickup' });
    const van = generateIncomingVehicle(8, 10, mults, { ...opts, variant: 'van' });
    expect(truck.modelName).toContain(VEHICLE_VARIANTS.pickup.model);
    expect(truck.shellRemainingWeightKg).toBeGreaterThan(sedan.shellRemainingWeightKg * 1.25);
    const eng = (v: typeof sedan) => v.components.find((c) => c.id === 'engine')!.weightKg;
    expect(eng(truck)).toBeGreaterThan(eng(sedan));
    expect(truck.estimatedTrueRecoveryValue).toBeGreaterThan(sedan.estimatedTrueRecoveryValue);
    const loom = (v: typeof sedan) => v.components.find((c) => c.id === 'copper_wiring')!.weightKg;
    expect(loom(van)).toBeGreaterThan(loom(truck));
  });

  it('cars saved before variants keep sedan shell math', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const v = generateIncomingVehicle(1, 10, mults, { seed: 3 });
    const legacy = { ...v } as typeof v;
    delete legacy.variant;
    expect(computeRemainingShellState(legacy).shellRemainingWeightKg).toBe(v.shellRemainingWeightKg);
  });
});

describe('store integration', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  beforeEach(async () => {
    // Pin the calendar: the daily challenge is keyed to the local date, and on
    // some days (e.g. Dec 31, 2026) its reward lands at END SHIFT and moves cash.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 12, 0, 0));
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  });

  it('END SHIFT grades the quota, pays the bell bonus and the first yard rank', () => {
    const [, , three] = shiftQuotaTargets(1);
    // Close today's daily challenge so its date-seeded reward (e.g. a gross target
    // the synthetic shift happens to clear on some calendar days) cannot leak in.
    useGameStore.setState((s) => ({
      cash: 1000,
      dailyStats: { ...s.dailyStats, grossSales: three },
      dailyChallengeMeta: { ...s.dailyChallengeMeta, completedDate: s.dailyChallenge?.date ?? null },
    }));
    useGameStore.getState().endCurrentShift();
    const s = useGameStore.getState();
    const sum = s.endOfDaySummary!;
    expect(sum.stars).toBe(3);
    expect(sum.newYardRanks?.map((r) => r.title)).toEqual(['Neighborhood Yard']);
    const upkeep = sum.upkeepCharged;
    expect(s.cash).toBeCloseTo(1000 - upkeep + shiftStarBonus(3, 1).cash + YARD_RANKS[1].rewardCash, 2);
    expect(s.yardRank.totalStars).toBe(3);
    // Next shift: same stars do not re-pay the rank.
    s.startNextShift();
    useGameStore.setState((st) => ({ dailyStats: { ...st.dailyStats, grossSales: 0 } }));
    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().endOfDaySummary!.stars).toBe(0);
    expect(useGameStore.getState().endOfDaySummary!.newYardRanks).toEqual([]);
  });

  it('daily bonus pays once per day and survives a save round-trip', () => {
    const c0 = useGameStore.getState().cash;
    expect(useGameStore.getState().claimDailyBonus(at(2026, 12, 6))).toBe(true);
    expect(useGameStore.getState().claimDailyBonus(at(2026, 12, 6, 22))).toBe(false);
    expect(useGameStore.getState().cash).toBe(c0 + 50);
    const data = JSON.parse(JSON.stringify(buildSaveData(useGameStore.getState())));
    const back = stateFromSaveData(data);
    expect(back.dailyStreak).toEqual({ lastClaimDate: '2026-12-06', streak: 1, best: 1 });
    useGameStore.setState(back);
    expect(useGameStore.getState().claimDailyBonus(at(2026, 12, 7))).toBe(true);
    expect(useGameStore.getState().dailyStreak.streak).toBe(2);
    expect(useGameStore.getState().dailyBonusClaim?.cash).toBe(75);
  });

  it('selling the crushed cube credits the car deal ledger and pays for compression quality', () => {
    const rec = {
      id: 'vrec_x', vehicleId: 'veh_x', dayNumber: 1, modelName: 'Test', sellerName: 'S', personality: 'regular_owner' as const,
      overallConditionPct: 60, purchasePrice: 300, estimatedRecoveryValue: 600, dismantlingExpenses: 20, disposalExpenses: 18,
      crushingExpenses: 12, recoveredPartsCount: 10, revenueFromSoldParts: 400, projectedProfit: 300, realizedProfit: 50,
      outcome: 'purchased' as const, shellCompleted: true,
    };
    const cube = (id: string, q: number) => ({
      id, grade: 'crushed_vehicle_shell' as const, weightKg: 680, position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]] as [number, number, number],
      rotationY: 0, zone: 'scale' as const, sortedBonus: false, owner: 'player' as const, contaminationRate: 0,
      crushedShellMeta: { vehicleId: 'veh_x', compressionQualityPct: q } as never,
    });
    // No mill contracts, a fixed XP and the same market: a random contract bonus, the
    // career payout uplift from the first sale's XP or a price nudge would skew the second payout.
    const market = useGameStore.getState().marketMultipliers; // a sale can nudge prices: price both at the same market
    useGameStore.setState({ items: [cube('c_hi', 95)], vehicleHistory: [rec], contracts: [], xp: 0 });
    useGameStore.getState().sellScaleLoad();
    const hi = useGameStore.getState().lastSaleReceipt!.payout;
    const r = useGameStore.getState().vehicleHistory[0];
    expect(r.revenueFromSoldParts).toBeGreaterThan(400);
    expect(r.realizedProfit).toBeCloseTo(r.revenueFromSoldParts - 300 - 20 - 18 - 12, 2);
    useGameStore.setState({ items: [cube('c_lo', 40)], contracts: [], xp: 0, marketMultipliers: market });
    useGameStore.getState().sellScaleLoad();
    const lo = useGameStore.getState().lastSaleReceipt!.payout;
    expect(hi).toBeGreaterThan(lo * 1.2); // slab (+4%) vs low-compaction bale (-20%)
  });

  it('dropped scrap gets distinct deck slots inside the scale zone', () => {
    const taken: Array<[number, number]> = [];
    for (let i = 0; i < 12; i += 1) {
      const p = nextScaleSlot(taken);
      expect(Math.abs(p[0] - SCALE_ZONE.center[0])).toBeLessThanOrEqual(SCALE_ZONE.halfW);
      expect(Math.abs(p[2] - SCALE_ZONE.center[2])).toBeLessThanOrEqual(SCALE_ZONE.halfD);
      taken.push([p[0], p[2]]);
    }
    // 9 floor slots, then the 10th stacks on the first one, a layer up.
    expect(new Set(taken.slice(0, 9).map((t) => t.join(','))).size).toBe(9);
    expect(nextScaleSlot(taken.slice(0, 9))[1]).toBeGreaterThan(nextScaleSlot([])[1]);
  });
});

describe('save v11 migration', () => {
  it('a v10 save loads: XP baseline, empty ladder and streak, new grades at par', () => {
    const live = buildSaveData(useGameStore.getState());
    const v10 = JSON.parse(JSON.stringify(live)) as SaveDataV10 & Record<string, unknown>;
    delete v10.shiftStartXp;
    delete v10.yardRank;
    delete v10.dailyStreak;
    const mults = v10.marketMultipliers as Record<string, number>;
    delete mults.stainless_steel;
    delete mults.copper_radiator;
    v10.xp = 777;
    const payload = { schemaVersion: 10, savedAtIso: '2026-12-01T00:00:00.000Z', checksum: computeSaveChecksum(v10), data: v10 };
    const out = validateSavePayload(JSON.parse(JSON.stringify(payload)))!;
    expect(SAVE_SCHEMA_VERSION).toBe(11);
    expect(out.schemaVersion).toBe(11);
    expect(out.data.shiftStartXp).toBe(777);
    expect(out.data.yardRank).toEqual(createInitialYardRank());
    expect(out.data.dailyStreak).toEqual(createInitialDailyStreak());
    expect(out.data.marketMultipliers.stainless_steel).toBe(1);
    expect(out.data.marketMultipliers.copper_radiator).toBe(1);
    expect(out.checksum).toBe(computeSaveChecksum(out.data));
    // And the live state built from it is complete.
    const st = stateFromSaveData(out.data);
    expect(st.shiftStartXp).toBe(777);
    expect(migrateV10ToV11(v10).yardRank?.claimed).toEqual(['backlot']);
  });

  it('a v11 save round-trips unchanged', () => {
    useGameStore.setState({ yardRank: { totalStars: 11, claimed: ['backlot', 'neighborhood', 'licensed'], lastShiftStars: 2, bestShiftStars: 3 } });
    const data = buildSaveData(useGameStore.getState());
    const payload = { schemaVersion: 11, savedAtIso: 'x', checksum: computeSaveChecksum(data), data };
    const out = validateSavePayload(JSON.parse(JSON.stringify(payload)))!;
    expect(out.data.yardRank).toEqual(useGameStore.getState().yardRank);
  });
});
