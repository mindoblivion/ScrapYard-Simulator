import { beforeEach, describe, expect, it } from 'vitest';
import { SCALE_ZONE, buildSaveData, stateFromSaveData, useGameStore } from '../store';
import {
  applyPrestige,
  canPrestige,
  createInitialPrestige,
  legacySalePct,
  legacyStartCash,
  normalizePrestige,
  prestigeStarsRequired,
} from '../prestige';
import {
  challengeBoostPctFor,
  challengeIsOpen,
  challengeProgress,
  claimDailyChallenge,
  createInitialChallengeMeta,
  dailyChallengeFor,
  ensureDailyChallenge,
  normalizeChallengeMeta,
  normalizeDailyChallenge,
  type DailyChallengeDef,
} from '../dailyChallenge';
import { localDateKey } from '../yardRank';

const today = () => localDateKey(new Date());

describe('prestige (legacy)', () => {
  it('asks for a slightly better run each level and pays a permanent sale cut', () => {
    expect(prestigeStarsRequired(0)).toBe(15);
    expect(prestigeStarsRequired(1)).toBe(20);
    expect(prestigeStarsRequired(3)).toBe(30);
    expect(legacySalePct(0)).toBe(0);
    expect(legacySalePct(1)).toBeCloseTo(0.06, 5);
    expect(legacySalePct(4)).toBeCloseTo(0.24, 5);
    expect(legacyStartCash(0)).toBe(1200);
    expect(legacyStartCash(2)).toBe(2000);
  });

  it('gates on the run stars and banks them on the way out', () => {
    const fresh = createInitialPrestige();
    expect(canPrestige(fresh, 14)).toBe(false);
    expect(canPrestige(fresh, 15)).toBe(true);
    const next = applyPrestige(fresh, 22, 9);
    expect(next).toEqual({ level: 1, legacyStars: 22, runs: 1, lastPrestigeDay: 9 });
    expect(canPrestige(next, 19)).toBe(false); // level 1 needs 20
    expect(canPrestige(next, 20)).toBe(true);
    expect(applyPrestige(next, 24, 12).legacyStars).toBe(46);
  });

  it('caps a corrupt legacy level instead of minting payout and cash', () => {
    const capped = normalizePrestige({ level: 999999, legacyStars: 10, runs: 999999, lastPrestigeDay: 3 });
    expect(capped.level).toBe(50);
    expect(capped.runs).toBe(50);
    expect(legacySalePct(999999)).toBeCloseTo(3, 5);
    expect(legacyStartCash(999999)).toBe(21200);
  });

  it('normalizes junk without inventing levels', () => {
    expect(normalizePrestige(null)).toEqual(createInitialPrestige());
    expect(normalizePrestige({ level: -2, legacyStars: NaN, runs: 1.8, lastPrestigeDay: 0 })).toEqual({
      level: 0,
      legacyStars: 0,
      runs: 1,
      lastPrestigeDay: null,
    });
  });
});

describe('daily challenge', () => {
  it('rolls the same challenge for the same date and scales with the day', () => {
    const a = dailyChallengeFor('2026-12-21', 4);
    const b = dailyChallengeFor('2026-12-21', 4);
    expect(a).toEqual(b);
    expect(a.target).toBeGreaterThan(0);
    expect(a.rewardCash).toBeGreaterThan(0);
    const later = dailyChallengeFor('2026-12-21', 24);
    expect(later.target).toBeGreaterThan(a.target);
    expect(later.rewardCash).toBeGreaterThan(a.rewardCash);
  });

  it('boosts only the grades the challenge names', () => {
    const copper = { ...dailyChallengeFor('2026-12-21', 4), boost: 'copper' as const, boostPct: 25 };
    expect(challengeBoostPctFor(copper, 'copper_pipe')).toBeCloseTo(0.25, 5);
    expect(challengeBoostPctFor(copper, 'ferrous_steel')).toBe(0);
    const none = { ...copper, boost: 'none' as const };
    expect(challengeBoostPctFor(none, 'copper_pipe')).toBe(0);
  });

  it('tracks progress against the metric and pays once per calendar day', () => {
    const def: DailyChallengeDef = {
      ...dailyChallengeFor('2026-12-21', 3),
      metric: 'gross',
      target: 100,
      rewardCash: 200,
      rewardXp: 50,
    };
    const stats = { grossSales: 40, kgSold: 0, itemsSold: 0 };
    expect(challengeProgress(def, stats)).toBeCloseTo(0.4, 5);
    const meta = createInitialChallengeMeta();
    expect(claimDailyChallenge(def, meta, stats, '2026-12-21')).toBeNull();
    const done = { ...stats, grossSales: 120 };
    const first = claimDailyChallenge(def, meta, done, '2026-12-21')!;
    expect(first.cash).toBe(200);
    expect(first.meta).toEqual({
      completedDate: '2026-12-21',
      streak: 1,
      best: 1,
      totalCompleted: 1,
    });
    // Same day again: nothing more.
    expect(claimDailyChallenge(def, first.meta, done, '2026-12-21')).toBeNull();
    expect(challengeIsOpen(def, first.meta, '2026-12-21')).toBe(false);
  });

  it('builds a streak on consecutive days and restarts after a gap', () => {
    const def = { ...dailyChallengeFor('2026-12-21', 3), metric: 'items' as const, target: 1 };
    const stats = { grossSales: 0, kgSold: 0, itemsSold: 5 };
    const day1 = claimDailyChallenge(def, createInitialChallengeMeta(), stats, '2026-12-21')!;
    const day2 = claimDailyChallenge(
      { ...def, date: '2026-12-22' },
      day1.meta,
      stats,
      '2026-12-22'
    )!;
    expect(day2.streak).toBe(2);
    expect(day2.meta.best).toBe(2);
    expect(day2.cash).toBeGreaterThan(day1.cash); // streak bonus
    const gap = claimDailyChallenge(
      { ...def, date: '2026-12-26' },
      day2.meta,
      stats,
      '2026-12-26'
    )!;
    expect(gap.streak).toBe(1);
    expect(gap.meta.best).toBe(2);
  });

  it('clamps corrupt stored rewards and boost instead of paying them out', () => {
    const corrupt = {
      ...dailyChallengeFor('2026-12-21', 3),
      boost: 'copper' as const,
      boostPct: 100000,
      rewardCash: -5000,
      rewardXp: 999999999,
    };
    const fixed = normalizeDailyChallenge(corrupt, '2026-12-21', 3);
    expect(fixed.boostPct).toBe(25);
    expect(fixed.rewardCash).toBe(0);
    expect(fixed.rewardXp).toBe(10000);
    expect(challengeBoostPctFor(fixed, 'copper_pipe')).toBeCloseTo(0.25, 5);
  });

  it('re-rolls a stored challenge that is for another date', () => {
    const stale = dailyChallengeFor('2026-12-01', 3);
    const next = ensureDailyChallenge(stale, '2026-12-21', 3);
    expect(next.date).toBe('2026-12-21');
    expect(normalizeDailyChallenge({ nonsense: true }, '2026-12-21', 3).date).toBe('2026-12-21');
    expect(normalizeChallengeMeta({ streak: 2, best: 1, completedDate: '2026-12-20' })).toEqual({
      completedDate: '2026-12-20',
      streak: 2,
      best: 2,
      totalCompleted: 0,
    });
  });
});

describe('store integration: legacy and the daily challenge', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({
      initialized: true,
      titleScreenOpen: false,
      prestige: createInitialPrestige(),
      dailyChallengeMeta: createInitialChallengeMeta(),
    });
  });

  it('retiring the yard keeps the legacy, the specialisation and lifetime counters', async () => {
    const before = useGameStore.getState();
    const achievements = [{ id: 'first_sale', day: 3 }] as typeof before.progression.achievements;
    useGameStore.setState({
      yardRank: { ...before.yardRank, totalStars: 20, claimed: ['backlot', 'neighborhood', 'licensed'] },
      specialization: 'auto_salvage',
      progression: { ...before.progression, achievements },
      dayNumber: 7,
    });
    expect(await useGameStore.getState().prestigeReset()).toBe(true);
    const s = useGameStore.getState();
    expect(s.prestige.level).toBe(1);
    expect(s.prestige.legacyStars).toBe(20);
    expect(s.prestige.runs).toBe(1);
    expect(s.prestige.lastPrestigeDay).toBe(7);
    expect(s.cash).toBe(legacyStartCash(1));
    expect(s.dayNumber).toBe(1);
    expect(s.yardRank.totalStars).toBe(0);
    expect(s.specialization).toBe('auto_salvage');
    expect(s.progression.achievements).toEqual(achievements);
    expect(s.dailyChallenge?.date).toBe(today());
  });

  it('refuses to retire a yard that has not reached the rank', async () => {
    const before = useGameStore.getState().cash;
    useGameStore.setState({ yardRank: { ...useGameStore.getState().yardRank, totalStars: 3 } });
    expect(await useGameStore.getState().prestigeReset()).toBe(false);
    expect(useGameStore.getState().cash).toBe(before);
    expect(useGameStore.getState().prestige.level).toBe(0);
  });

  it('every scale sale pays the legacy percentage', () => {
    const item = {
      id: 'legacy_cube',
      grade: 'ferrous_steel' as const,
      weightKg: 100,
      position: [SCALE_ZONE.center[0], 0.4, SCALE_ZONE.center[2]] as [number, number, number],
      rotationY: 0,
      zone: 'scale' as const,
      sortedBonus: false,
      owner: 'player' as const,
      contaminationRate: 0,
    };
    const market = useGameStore.getState().marketMultipliers;
    // No daily challenge: its grade boost is a flat add-on the legacy
    // percentage does not multiply, and whether ferrous is boosted depends
    // on the calendar date the test runs.
    useGameStore.setState({ items: [item], contracts: [], xp: 0, dailyChallenge: null, prestige: createInitialPrestige() });
    useGameStore.getState().sellScaleLoad();
    const plain = useGameStore.getState().lastSaleReceipt!.payout;
    useGameStore.setState({
      items: [{ ...item, id: 'legacy_cube_2' }],
      contracts: [],
      xp: 0,
      marketMultipliers: market,
      dailyChallenge: null,
      prestige: { level: 2, legacyStars: 40, runs: 2, lastPrestigeDay: 9 },
    });
    useGameStore.getState().sellScaleLoad();
    const legacy = useGameStore.getState().lastSaleReceipt!.payout;
    expect(legacy).toBeCloseTo(plain * (1 + legacySalePct(2)), 2);
  });

  it('the bell pays the challenge once and records the streak', () => {
    const def: DailyChallengeDef = {
      date: today(),
      title: 'Test run',
      blurb: 'Sell enough today.',
      metric: 'gross',
      target: 100,
      boost: 'none',
      boostPct: 0,
      rewardCash: 300,
      rewardXp: 40,
    };
    useGameStore.setState({
      cash: 1000,
      dailyChallenge: def,
      dailyChallengeMeta: createInitialChallengeMeta(),
      dailyStats: { ...useGameStore.getState().dailyStats, grossSales: 400 },
    });
    useGameStore.getState().endCurrentShift();
    const summary = useGameStore.getState().endOfDaySummary!;
    expect(summary.challengeCash).toBe(300);
    expect(summary.challengeTitle).toBe('Test run');
    expect(summary.challengeStreak).toBe(1);
    expect(useGameStore.getState().dailyChallengeMeta.completedDate).toBe(today());
    const cashAfter = useGameStore.getState().cash;
    // Re-opening the report never pays the challenge twice.
    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().cash).toBe(cashAfter);
  });

  it('a save round-trip keeps the legacy and today’s challenge', () => {
    useGameStore.setState({
      prestige: { level: 3, legacyStars: 66, runs: 3, lastPrestigeDay: 21 },
      dailyChallenge: dailyChallengeFor(today(), 8),
      dailyChallengeMeta: { completedDate: today(), streak: 4, best: 6, totalCompleted: 12 },
    });
    const data = JSON.parse(JSON.stringify(buildSaveData(useGameStore.getState())));
    const back = stateFromSaveData(data);
    expect(back.prestige).toEqual({ level: 3, legacyStars: 66, runs: 3, lastPrestigeDay: 21 });
    expect(back.dailyChallenge).toEqual(dailyChallengeFor(today(), 8));
    expect(back.dailyChallengeMeta).toEqual({
      completedDate: today(),
      streak: 4,
      best: 6,
      totalCompleted: 12,
    });
  });
});
