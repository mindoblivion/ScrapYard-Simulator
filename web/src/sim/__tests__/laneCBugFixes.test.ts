import { beforeEach, describe, expect, it } from 'vitest';
import { MATERIAL_LIST, type MetalGradeId } from '../materials';
import { normalizeBulkLot, bulkLotForDay } from '../yardOffice';
import { dailyJobProgress, normalizeProgression, type ProgressMetrics } from '../progression';
import {
  applySaleToContracts,
  effectiveContractBonusPct,
  settleExpiredContracts,
  type MillContract,
} from '../simulatorSystems';
import { dailyChallengeFor } from '../dailyChallenge';
import { normalizeWeather, weatherForDay } from '../weather';
import { SCALE_ZONE, buildSaveData, estimateScalePayout, useGameStore } from '../store';
import { sanitizeSaveData } from '../saveSystem';
import { createInitialPrestige } from '../prestige';

const MULT = Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, 1])) as Record<MetalGradeId, number>;
const METRICS: ProgressMetrics = {
  kgSold: 0, salesCount: 0, copperKgSold: 0, aluminumKgSold: 0, ferrousKgSold: 0,
  wireStrippedKg: 0, balesMade: 0, shellsCrushed: 0, foundryBatches: 0, lotsBought: 0,
  carsBought: 0, partsPulled: 0, millContractsDone: 0, dailyJobsDone: 0, dayNumber: 3,
  cash: 1200, careerLevel: 1, upgradeLevels: 0,
};
const contract = (over: Partial<MillContract> = {}): MillContract => ({
  id: 'c1', buyerName: 'Mill', title: 'Copper order', targetGrade: 'bare_bright_copper',
  targetKg: 10, deliveredKg: 0, bonusPct: 28, repReward: 8, daysLeft: 1, completed: false, ...over,
});
const scaleItem = (id: string, grade: MetalGradeId, weightKg: number) => ({
  id, grade, weightKg,
  position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]] as [number, number, number],
  rotationY: 0, zone: 'scale' as const, sortedBonus: false, owner: 'player' as const, contaminationRate: 0,
});

describe('lane C bug fixes', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame({ eraseStored: false });
  });

  it('B3: bulk lot with negative price or unknown grade is rejected', () => {
    const good = bulkLotForDay(3, 10);
    expect(normalizeBulkLot(good)?.price).toBe(good.price);
    expect(normalizeBulkLot({ ...good, price: -500 })).toBeNull();
    expect(normalizeBulkLot({ ...good, pieces: [{ grade: 'unobtanium', weightKg: 5, contaminationRate: 0 }] })).toBeNull();
    expect(normalizeBulkLot({ ...good, totalWeightKg: 99999 })?.totalWeightKg).toBe(good.totalWeightKg);
  });

  it('B4: daily job with unknown metric is regenerated, never NaN-pays', () => {
    const bad = {
      dailyJobs: { day: 3, jobs: [{ id: 'x', kind: 'sell_kg', metric: 'nope', label: 'x', hint: 'x', target: 1, baseline: 0, rewardCash: 1000, rewardXp: 500, completed: false }] },
      achievements: [],
    };
    const norm = normalizeProgression(bad, METRICS);
    expect(norm.dailyJobs.jobs.every((j) => j.id !== 'x')).toBe(true);
    expect(dailyJobProgress({ ...norm.dailyJobs.jobs[0], metric: 'nope' as never }, METRICS)).toBe(0);
  });

  it('B5: over-delivery earns proportional bonus; expiry pays partial credit', () => {
    const over = applySaleToContracts([contract()], [scaleItem('a', 'bare_bright_copper', 20)] as never, MULT, 0);
    const exact = applySaleToContracts([contract()], [scaleItem('b', 'bare_bright_copper', 10)] as never, MULT, 0);
    expect(over.bonusCash).toBeCloseTo(exact.bonusCash * 2, 2);
    const partial = settleExpiredContracts([contract({ deliveredKg: 9 })], MULT, 0);
    expect(partial.bonusCash).toBeCloseTo(exact.bonusCash * 0.9, 2);
    expect(settleExpiredContracts([contract({ deliveredKg: 0 })], MULT, 0).bonusCash).toBe(0);
  });

  it('B6: printed scale estimate equals actual payout; contract % is effective', () => {
    const s = useGameStore.getState();
    useGameStore.setState({
      items: [scaleItem('est1', 'bare_bright_copper', 12)],
      contracts: [contract()], xp: 5000,
      prestige: { level: 2, legacyStars: 40, runs: 2, lastPrestigeDay: 9 },
    });
    const st = useGameStore.getState();
    const estimate = estimateScalePayout({
      items: st.items, marketMultipliers: st.marketMultipliers, contracts: st.contracts,
      marketingLevel: st.upgrades.yard_marketing ?? 0, totalStars: st.yardRank.totalStars,
      prestigeLevel: st.prestige.level, xp: st.xp,
      dailyChallenge: st.dailyChallenge, dailyChallengeMeta: st.dailyChallengeMeta,
    });
    st.sellScaleLoad();
    expect(useGameStore.getState().lastSaleReceipt!.payout).toBeCloseTo(estimate, 2);
    expect(effectiveContractBonusPct(28, 2, 20)).toBe(39);
    expect(s.cash).toBeGreaterThan(0);
  });

  it('B8: shift clock auto-ends after the 60s grace', () => {
    useGameStore.setState({ shiftTimeRemainingSec: 1, shiftEndedDay: null, endOfDaySummary: null, titleScreenOpen: false, pauseMenuOpen: false, endOfDayModalOpen: false });
    useGameStore.getState().tickShiftClock(2);
    expect(useGameStore.getState().endOfDaySummary).toBeNull();
    useGameStore.getState().tickShiftClock(60);
    expect(useGameStore.getState().endOfDaySummary).not.toBeNull();
  });

  it('B10: daily challenge scaling caps at day 30', () => {
    for (const date of ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30']) {
      const d30 = dailyChallengeFor(date, 30);
      const d90 = dailyChallengeFor(date, 90);
      expect(d90.target).toBe(d30.target);
      expect(d90.rewardCash).toBe(d30.rewardCash);
    }
  });

  it('B12: stale-day weather re-rolls instead of re-stamping', () => {
    const stale = { day: 2, kind: 'rain' as const };
    expect(normalizeWeather(stale, 5)).toEqual(weatherForDay(5));
    expect(normalizeWeather({ day: 5, kind: 'rain' }, 5)).toEqual({ day: 5, kind: 'rain' });
  });

  it('B13: prestige keeps lifetime-metric objectives claimed, replays run ones', async () => {
    const s = useGameStore.getState();
    useGameStore.setState({
      prestige: createInitialPrestige(),
      yardRank: { ...s.yardRank, totalStars: 20 },
      claimedObjectives: [
        { id: 'obj_first_lot', day: 2 },
        { id: 'obj_first_sale', day: 1 },
        { id: 'obj_mill_2', day: 4 },
      ],
    });
    expect(await useGameStore.getState().prestigeReset()).toBe(true);
    const ids = useGameStore.getState().claimedObjectives.map((c) => c.id);
    expect(ids).toContain('obj_first_lot');
    expect(ids).toContain('obj_mill_2');
    expect(ids).not.toContain('obj_first_sale');
    expect(useGameStore.getState().prestige.level).toBe(1);
    expect(createInitialPrestige().level).toBe(0);
  });

  it('B1: foundry power/flux cost reaches the shift ledger exactly once', () => {
    const cu = { ...scaleItem('cu_b1', 'bare_bright_copper', 20), zone: 'yard' as const };
    useGameStore.setState({ items: [cu] });
    expect(useGameStore.getState().loadFeedstockIntoFoundry('cu_b1')).toBe(true);
    useGameStore.getState().toggleFoundryPower();
    expect(useGameStore.getState().toggleFoundryHatch()).toBe(true);
    expect(useGameStore.getState().toggleFoundryLock()).toBe(true);
    const cashBefore = useGameStore.getState().cash;
    const opexBefore = useGameStore.getState().dailyStats.operatingExpenses;
    expect(useGameStore.getState().startFoundryHeating()).toBe(true);
    const charged = Math.round((cashBefore - useGameStore.getState().cash) * 100) / 100;
    expect(charged).toBeGreaterThan(0);
    expect(useGameStore.getState().dailyStats.operatingExpenses).toBeCloseTo(opexBefore + charged, 2);
  });

  it('B2: EOD sanitizer keeps crew wage, loan payment and challenge rows', () => {
    const data = buildSaveData(useGameStore.getState());
    const withSummary = {
      ...data,
      endOfDaySummary: {
        dayCompleted: 2, grossSales: 500, scrapPurchases: 100, vehiclePurchases: 0,
        operatingExpenses: 20, capitalInvestments: 0, upkeepCharged: 28,
        crewWage: 55, loanPayment: 112, netProfit: 185, kgSold: 80,
        contractsCompleted: 1, challengeTitle: 'Copper rally', challengeCash: 156,
        challengeStreak: 3, forecast: [],
      },
    };
    const clean = sanitizeSaveData(withSummary as never);
    expect(clean?.endOfDaySummary?.crewWage).toBe(55);
    expect(clean?.endOfDaySummary?.loanPayment).toBe(112);
    expect(clean?.endOfDaySummary?.challengeTitle).toBe('Copper rally');
    expect(clean?.endOfDaySummary?.challengeCash).toBe(156);
    expect(clean?.endOfDaySummary?.challengeStreak).toBe(3);
  });
});
