import { beforeEach, describe, expect, it } from 'vitest';
import { normalizeProgression, computeMetrics, createInitialLifetimeStats } from '../progression';
import { buildSaveData, calculateScaleSummary, stateFromSaveData, useGameStore } from '../store';
import { shiftQuotaTargets } from '../yardRank';

describe('gameplay audit fixes', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  });

  it('ending the same shift twice (close report, re-tap, reload) pays stars/bonus once', () => {
    const [, , three] = shiftQuotaTargets(1);
    useGameStore.setState((s) => ({
      cash: 1000,
      dailyStats: { ...s.dailyStats, grossSales: three },
    }));
    useGameStore.getState().endCurrentShift();
    const paid = useGameStore.getState();
    const cashAfterBell = paid.cash;
    const xpAfterBell = paid.xp;
    expect(paid.yardRank.totalStars).toBe(3);
    expect(paid.shiftEndedDay).toBe(1);

    // Close the report and tap END SHIFT again: reopens, does not re-pay.
    paid.setEndOfDayModalOpen(false);
    useGameStore.getState().endCurrentShift();
    let s = useGameStore.getState();
    expect(s.endOfDayModalOpen).toBe(true);
    expect(s.cash).toBe(cashAfterBell);
    expect(s.xp).toBe(xpAfterBell);
    expect(s.yardRank.totalStars).toBe(3);

    // Save/reload round-trip keeps the paid report and still cannot re-pay.
    const data = JSON.parse(JSON.stringify(buildSaveData(s)));
    const back = stateFromSaveData(data);
    expect(back.shiftEndedDay).toBe(1);
    expect(back.endOfDaySummary?.stars).toBe(3);
    expect(back.endOfDayModalOpen).toBe(true);
    useGameStore.setState(back);
    useGameStore.getState().endCurrentShift();
    s = useGameStore.getState();
    expect(s.cash).toBe(cashAfterBell);
    expect(s.yardRank.totalStars).toBe(3);

    // Starting the next shift works once; a second call cannot skip a day.
    s.startNextShift();
    expect(useGameStore.getState().dayNumber).toBe(2);
    expect(useGameStore.getState().shiftEndedDay).toBeNull();
    useGameStore.getState().startNextShift();
    expect(useGameStore.getState().dayNumber).toBe(2);
  });

  it('a customer lot left on the scale does not credit XP or kg-sold on a player sale', () => {
    const s0 = useGameStore.getState();
    const playerItem = { ...s0.items[0], id: 'audit_player', zone: 'scale' as const, owner: 'player' as const, weightKg: 2 };
    const customerItem = {
      ...s0.items[0],
      id: 'audit_customer',
      zone: 'scale' as const,
      owner: 'customer_offer' as const,
      weightKg: 100,
    };
    useGameStore.setState({ items: [playerItem, customerItem], xp: 0, totalKgSold: 0, contracts: [] });
    const summary = calculateScaleSummary(
      useGameStore.getState().items,
      useGameStore.getState().marketMultipliers
    );
    expect(summary.totalWeightKg).toBe(102);
    expect(summary.playerWeightKg).toBe(2);

    useGameStore.getState().sellScaleLoad();
    const s = useGameStore.getState();
    expect(s.totalKgSold).toBe(2);
    expect(s.dailyStats.kgSold).toBe(2);
    // Sale XP is max(5, 2kg*2)=5 plus small objective/achievement payouts via
    // the store subscription; crucially not 204 from the customer's 100 kg.
    expect(s.xp).toBeLessThan(60);
    expect(s.items.some((i) => i.id === 'audit_customer')).toBe(true);
  });

  it('corrupt save scalars are clamped instead of poisoning cash/upgrades', () => {
    const data = JSON.parse(JSON.stringify(buildSaveData(useGameStore.getState())));
    data.cash = Number.POSITIVE_INFINITY;
    data.xp = -50;
    data.dayNumber = 0;
    data.upgrades = { ...data.upgrades, yard_marketing: 99, stripper_motor: -3 };
    data.marketMultipliers = { ...data.marketMultipliers, copper_pipe: 500 };
    data.items = data.items.map((i: object) => ({ ...i, weightKg: -10 }));
    const back = stateFromSaveData(data);
    expect(back.cash).toBe(0);
    expect(back.xp).toBe(0);
    expect(back.dayNumber).toBe(1);
    expect(back.upgrades?.yard_marketing).toBe(3);
    expect(back.upgrades?.stripper_motor).toBe(0);
    expect(back.marketMultipliers?.copper_pipe).toBe(1.48);
    expect(back.items?.every((i) => i.weightKg >= 0)).toBe(true);
  });

  it('a daily job with a NaN/huge reward is regenerated, not paid', () => {
    const metrics = computeMetrics({
      totalKgSold: 0,
      totalSalesCount: 0,
      dayNumber: 1,
      cash: 1200,
      xp: 0,
      wireStripper: { totalProcessedKg: 0 },
      hydraulicBaler: { totalBalesProduced: 0 },
      vehicleCrusher: { totalShellsCrushed: 0 },
      foundry: { totalBatchesCompleted: 0 },
      upgrades: {},
      lifetimeStats: createInitialLifetimeStats(),
    });
    const prog = normalizeProgression(
      {
        dailyJobs: {
          day: 1,
          jobs: [
            {
              id: 'bad', kind: 'sales', metric: 'salesCount', label: 'x', hint: 'y',
              target: 1, baseline: 0, rewardCash: Number.NaN, rewardXp: 1e9, completed: false,
            },
          ],
        },
        achievements: [],
      },
      metrics
    );
    expect(prog.dailyJobs.jobs).toHaveLength(3);
    expect(prog.dailyJobs.jobs.every((j) => Number.isFinite(j.rewardCash) && j.rewardCash <= 1000)).toBe(true);
  });
});
