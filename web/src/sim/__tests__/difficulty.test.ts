import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DIFFICULTIES,
  applyCost,
  applyPayout,
  awardXp,
  difficultyDef,
  difficultyLine,
  difficultyPayoutBonus,
  normalizeDifficulty,
} from '../difficulty';
import { SCALE_ZONE, buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { sanitizeSaveData } from '../saveSystem';
import { createInitialPrestige } from '../prestige';
import { createInitialChallengeMeta } from '../dailyChallenge';
import { DAILY_JOB_TEMPLATES, generateDailyJobs, computeMetrics } from '../progression';
import { createInitialLifetimeStats } from '../progression';
import { simulateEconomy } from '../economySim';
import { UPGRADE_SPECS, getUpgradeCost } from '../simulatorSystems';

describe('difficulty tiers (printed table)', () => {
  it('pins the printed multipliers for every tier', () => {
    expect(DIFFICULTIES.map((d) => [d.id, d.payoutMult, d.costMult, d.xpMult])).toEqual([
      ['relaxed', 1.2, 0.85, 1.1],
      ['standard', 1, 1, 1],
      ['hard', 0.9, 1.2, 1.3],
      ['baron', 0.8, 1.4, 1.6],
    ]);
    expect(difficultyLine('baron')).toBe('Payout ×0.80 · Costs ×1.40 · XP ×1.60');
    expect(difficultyDef('nonsense').id).toBe('standard');
  });

  it('normalizes unknown/absent (old saves) to Standard', () => {
    expect(normalizeDifficulty(undefined)).toBe('standard');
    expect(normalizeDifficulty(null)).toBe('standard');
    expect(normalizeDifficulty('BARON')).toBe('standard');
    expect(normalizeDifficulty(42)).toBe('standard');
    expect(normalizeDifficulty('baron')).toBe('baron');
  });

  it('helpers round to cents / whole XP and never zero a real award or cost', () => {
    expect(applyPayout(100, 'relaxed')).toBe(120);
    expect(applyPayout(100, 'baron')).toBe(80);
    expect(applyPayout(0, 'relaxed')).toBe(0);
    expect(applyCost(900, 'baron')).toBe(1260);
    expect(applyCost(900, 'relaxed')).toBe(765);
    expect(applyCost(0.01, 'relaxed')).toBe(0.01);
    expect(applyCost(0, 'baron')).toBe(0);
    expect(awardXp(25, 'baron')).toBe(40);
    expect(awardXp(6, 'relaxed')).toBe(7);
    expect(awardXp(1, 'hard')).toBe(1);
    expect(awardXp(0, 'baron')).toBe(0);
    expect(difficultyPayoutBonus(100, 'hard')).toBeCloseTo(-10);
    expect(difficultyPayoutBonus(100, 'standard')).toBe(0);
  });

  it('worst daily-job rewards stay inside the save-normalize caps at every tier', () => {
    // Caps: rewardCash <= 1000, rewardXp <= 500 (progression normalize).
    // Tier-3 jobs scale 2.8x; the payout/XP multipliers apply at payout time,
    // never baked into the stored job, so stored values stay under the caps
    // and even the multiplied payout is bounded.
    for (const t of DAILY_JOB_TEMPLATES) {
      const cash = Math.round(t.rewardCash * 2.8);
      const xp = Math.round(t.rewardXp * 2.8);
      expect(cash).toBeLessThanOrEqual(1000);
      expect(xp).toBeLessThanOrEqual(500);
      expect(applyPayout(cash, 'relaxed')).toBeLessThanOrEqual(1000);
      expect(awardXp(xp, 'baron')).toBeLessThanOrEqual(500);
    }
  });
});

describe('difficulty in the store', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({
      initialized: true,
      titleScreenOpen: false,
      prestige: createInitialPrestige(),
      dailyChallenge: null,
      dailyChallengeMeta: createInitialChallengeMeta(),
    });
  });

  const steelCube = (id: string) => ({
    id,
    grade: 'ferrous_steel' as const,
    weightKg: 100,
    position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]] as [number, number, number],
    rotationY: 0,
    zone: 'scale' as const,
    sortedBonus: false,
    owner: 'player' as const,
    contaminationRate: 0,
  });

  it('a fresh yard locks the chosen tier; starting cash is $1,200 on every tier', async () => {
    await useGameStore.getState().resetNewGame({ difficulty: 'baron' });
    expect(useGameStore.getState().difficulty).toBe('baron');
    expect(useGameStore.getState().cash).toBe(1200);
    await useGameStore.getState().resetNewGame();
    expect(useGameStore.getState().difficulty).toBe('standard');
  });

  it('sale payout scales sale-side only (resale value untouched)', () => {
    const market = useGameStore.getState().marketMultipliers;
    useGameStore.setState({ items: [steelCube('a')], contracts: [], xp: 0, difficulty: 'standard' });
    useGameStore.getState().sellScaleLoad();
    const plain = useGameStore.getState().lastSaleReceipt!.payout;

    useGameStore.setState({
      items: [steelCube('b')],
      contracts: [],
      xp: 0,
      marketMultipliers: market,
      difficulty: 'relaxed',
    });
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().lastSaleReceipt!.payout).toBeCloseTo(plain * 1.2, 2);

    useGameStore.setState({
      items: [steelCube('c')],
      contracts: [],
      xp: 0,
      marketMultipliers: market,
      difficulty: 'baron',
    });
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().lastSaleReceipt!.payout).toBeCloseTo(plain * 0.8, 2);
    // Sale XP (max(5, 100kg*2)=200) also scales.
    expect(useGameStore.getState().xp).toBe(awardXp(200, 'baron'));
  });

  it('upgrade and crew costs scale; negotiated/loan/auction prices do not', () => {
    const spec = UPGRADE_SPECS[0];
    const base = getUpgradeCost(spec, 0);
    useGameStore.setState({ cash: 100000, difficulty: 'baron', xp: 0 });
    expect(useGameStore.getState().purchaseUpgrade(spec.id)).toBe(true);
    expect(useGameStore.getState().cash).toBeCloseTo(100000 - applyCost(base, 'baron'), 2);
    // Upgrade XP 25 + guide 'upgrade' step XP 20, both Baron-scaled.
    expect(useGameStore.getState().xp).toBe(awardXp(25, 'baron') + awardXp(20, 'baron'));

    const cashBefore = useGameStore.getState().cash;
    expect(useGameStore.getState().hireCrew()).toBe(true);
    expect(useGameStore.getState().cash).toBeCloseTo(cashBefore - 1260, 2); // $900 x1.40

    // Loan principal/owed are debt, not a yard cost.
    expect(useGameStore.getState().takeLoan(1000)).toBe(true);
    expect(useGameStore.getState().loan?.owed).toBe(1120);
    // Bulk auction lot price is excluded.
    const lot = useGameStore.getState().bulkLot!;
    const beforeLot = useGameStore.getState().cash;
    expect(useGameStore.getState().buyBulkLot()).toBe(true);
    expect(useGameStore.getState().cash).toBeCloseTo(beforeLot - lot.price, 2);
  });

  it('bell upkeep and crew wage scale; the loan slice does not', () => {
    useGameStore.setState({
      cash: 1000,
      difficulty: 'hard',
      crew: { hired: true, hiredDay: 1 },
      loan: { principal: 1000, owed: 1120, paymentPerShift: 100 },
      dailyStats: { ...useGameStore.getState().dailyStats, grossSales: 0 },
    });
    useGameStore.getState().endCurrentShift();
    const summary = useGameStore.getState().endOfDaySummary!;
    // Upkeep base $20 (no machines ran) x1.20 = $24; wage $55 x1.20 = $66.
    expect(summary.upkeepCharged).toBe(24);
    expect(summary.crewWage).toBe(66);
    expect(summary.loanPayment).toBe(100);
  });

  it('reward-bundle cash and XP scale (daily bonus)', () => {
    useGameStore.setState({ cash: 0, xp: 0, difficulty: 'relaxed' });
    const now = new Date(2026, 11, 26, 12, 0, 0);
    expect(useGameStore.getState().claimDailyBonus(now)).toBe(true);
    const claim = useGameStore.getState().dailyBonusClaim!;
    expect(claim.cash).toBeGreaterThan(0);
    expect(useGameStore.getState().cash).toBe(claim.cash);
    // Standard day-1 bonus is $50 / 15 XP before the tier.
    expect(claim.cash).toBe(applyPayout(50, 'relaxed'));
    expect(claim.xp).toBe(awardXp(15, 'relaxed'));
  });

  it('old saves load as Standard, unknown tiers clamp, round-trip keeps the tier', () => {
    useGameStore.setState({ difficulty: 'hard' });
    const data = JSON.parse(JSON.stringify(buildSaveData(useGameStore.getState())));
    expect(data.difficulty).toBe('hard');
    expect(stateFromSaveData(data).difficulty).toBe('hard');

    const oldSave = { ...data };
    delete oldSave.difficulty;
    expect(stateFromSaveData(oldSave).difficulty).toBe('standard');
    expect(sanitizeSaveData(oldSave)?.difficulty).toBe('standard');

    const edited = { ...data, difficulty: 'easy-mode-9000' };
    expect(stateFromSaveData(edited).difficulty).toBe('standard');
    expect(sanitizeSaveData(edited)?.difficulty).toBe('standard');
  });

  it('prestige keeps the locked tier', async () => {
    const before = useGameStore.getState();
    useGameStore.setState({
      difficulty: 'baron',
      yardRank: { ...before.yardRank, totalStars: 20, claimed: ['backlot', 'neighborhood', 'licensed'] },
      dayNumber: 7,
    });
    expect(await useGameStore.getState().prestigeReset()).toBe(true);
    const s = useGameStore.getState();
    expect(s.prestige.level).toBe(1);
    expect(s.difficulty).toBe('baron');
    expect(s.cash).toBe(1600); // $1,200 + $400 legacy, no difficulty cash multiplier
  });

  it('daily jobs are generated unscaled (multiplier applies at payout, not baked in)', () => {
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
    const jobs = generateDailyJobs(1, metrics).jobs;
    for (const j of jobs) {
      expect(j.rewardCash).toBeLessThanOrEqual(1000);
      expect(j.rewardXp).toBeLessThanOrEqual(500);
    }
  });
});

describe('difficulty economy pacing', () => {
  it('Relaxed ends cash-ahead of Standard, Baron XP-ahead but cash-behind, no dead shift', async () => {
    const run = async (difficulty: 'relaxed' | 'standard' | 'baron') => {
      let seed = 20261203;
      const spy = vi.spyOn(Math, 'random').mockImplementation(() => {
        seed = (seed + 0x6d2b79f5) >>> 0;
        let t = seed;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      });
      try {
        await useGameStore.getState().resetNewGame({ difficulty });
        useGameStore.setState({ initialized: true, titleScreenOpen: false });
        return simulateEconomy(6, 'trader', difficulty);
      } finally {
        spy.mockRestore();
      }
    };
    const relaxed = await run('relaxed');
    const standard = await run('standard');
    const baron = await run('baron');
    for (const rows of [relaxed, standard, baron]) {
      for (const r of rows) {
        expect(r.goals, `shift ${r.shift}`).toBeGreaterThanOrEqual(1);
        expect(r.cash, `shift ${r.shift}`).toBeGreaterThan(0);
      }
    }
    const last = (rows: typeof relaxed) => rows[rows.length - 1];
    expect(last(relaxed).netWorth).toBeGreaterThan(last(standard).netWorth);
    expect(last(baron).xp).toBeGreaterThan(last(standard).xp);
    expect(last(baron).netWorth).toBeLessThan(last(standard).netWorth);
  }, 60000);
});
