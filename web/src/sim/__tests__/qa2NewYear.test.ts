/**
 * QA2 (release night 2026-12-31): calendar-boundary regressions for the daily
 * challenge and daily bonus. The year rolls over tonight, so every date key,
 * streak gap and midnight-crossing shift is pinned across 2026-12-31 ->
 * 2027-01-01 here.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  challengeDateKey,
  challengeIsOpen,
  claimDailyChallenge,
  createInitialChallengeMeta,
  dailyChallengeFor,
  nextChallengeStreak,
} from '../dailyChallenge';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { claimDailyBonus, daysBetween, localDateKey } from '../yardRank';

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min, 0);
const BIG = { grossSales: 1e7, kgSold: 1e7, itemsSold: 1e5 };

describe('year rollover date maths', () => {
  it('local date keys and gaps cross 2026-12-31 -> 2027-01-01', () => {
    expect(localDateKey(at(2026, 12, 31, 23, 59))).toBe('2026-12-31');
    expect(localDateKey(at(2027, 1, 1, 0, 0))).toBe('2027-01-01');
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(daysBetween('2027-01-01', '2026-12-31')).toBe(-1);
  });

  it('daily bonus streak continues across the new year and refuses the clock going back', () => {
    const a = claimDailyBonus({ lastClaimDate: '2026-12-30', streak: 4, best: 4 }, at(2026, 12, 31, 23, 30))!;
    expect(a.streak).toBe(5);
    const b = claimDailyBonus(a.state, at(2027, 1, 1, 0, 5))!;
    expect(b.streak).toBe(6);
    expect(b.state.lastClaimDate).toBe('2027-01-01');
    expect(claimDailyBonus(b.state, at(2026, 12, 31, 23, 59))).toBeNull();
    // Skipping New Year's Day resets.
    expect(claimDailyBonus(a.state, at(2027, 1, 2))!.streak).toBe(1);
  });

  it('challenge streak continues 12-31 -> 01-01 and resets after a skipped day', () => {
    const meta = { completedDate: '2026-12-31', streak: 6, best: 6, totalCompleted: 9 };
    expect(nextChallengeStreak(meta, '2027-01-01')).toBe(7);
    expect(nextChallengeStreak(meta, '2027-01-02')).toBe(1);
    const def = dailyChallengeFor('2027-01-01', 5);
    const c = claimDailyChallenge(def, meta, BIG, '2027-01-01')!;
    expect(c.streak).toBe(7);
    expect(claimDailyChallenge(def, c.meta, BIG, '2027-01-01')).toBeNull(); // double claim
  });

  it('QA2-2: toggling the clock back cannot re-pay an earlier day', () => {
    const d31 = dailyChallengeFor('2026-12-31', 3);
    const d01 = dailyChallengeFor('2027-01-01', 3);
    const c1 = claimDailyChallenge(d31, createInitialChallengeMeta(), BIG, '2026-12-31')!;
    const c2 = claimDailyChallenge(d01, c1.meta, BIG, '2027-01-01')!;
    expect(c2).not.toBeNull();
    // Clock moved back to the 31st: the 31st already paid and must not pay again.
    expect(challengeIsOpen(d31, c2.meta, '2026-12-31')).toBe(false);
    expect(claimDailyChallenge(d31, c2.meta, BIG, '2026-12-31')).toBeNull();
    // Once real time passes the stamp, the next day pays normally.
    expect(claimDailyChallenge(dailyChallengeFor('2027-01-02', 3), c2.meta, BIG, '2027-01-02')!.streak).toBe(3);
  });

  it('challengeDateKey grants exactly one day of grace to an open shift', () => {
    const def = dailyChallengeFor('2026-12-31', 1);
    expect(challengeDateKey(def, '2027-01-01', true)).toBe('2026-12-31');
    expect(challengeDateKey(def, '2027-01-01', false)).toBe('2027-01-01');
    expect(challengeDateKey(def, '2027-01-02', true)).toBe('2027-01-02');
    expect(challengeDateKey(def, '2026-12-31', true)).toBe('2026-12-31');
    expect(challengeDateKey({ date: 'garbage' }, '2027-01-01', true)).toBe('2027-01-01');
    expect(challengeDateKey(null, '2027-01-01', true)).toBe('2027-01-01');
  });
});

describe('QA2-1: a shift that crosses midnight on New Year\'s Eve', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(at(2026, 12, 31, 23, 50));
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
    useGameStore.getState().refreshDailyChallenge();
    useGameStore.setState((s) => ({
      dailyChallengeMeta: { completedDate: '2026-12-30', streak: 3, best: 3, totalCompleted: 3 },
      dailyStats: { ...s.dailyStats, grossSales: 1e6, kgSold: 1e6, itemsSoldCount: 1e4 },
    }));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the 12-31 challenge through midnight and pays it at the bell as 12-31', () => {
    expect(useGameStore.getState().dailyChallenge?.date).toBe('2026-12-31');
    vi.setSystemTime(at(2027, 1, 1, 0, 10));
    useGameStore.getState().syncProgression();
    useGameStore.getState().refreshDailyChallenge();
    expect(useGameStore.getState().dailyChallenge?.date).toBe('2026-12-31');
    const cash0 = useGameStore.getState().cash;
    useGameStore.getState().endCurrentShift();
    const s = useGameStore.getState();
    expect(s.dailyChallengeMeta.completedDate).toBe('2026-12-31');
    expect(s.dailyChallengeMeta.streak).toBe(4);
    expect(s.endOfDaySummary?.challengeCash ?? 0).toBeGreaterThan(0);
    expect(s.cash).toBeGreaterThan(cash0 - 1000); // paid, not lost
    // After the bell the new year's challenge rolls and opens with a fresh shift.
    s.startNextShift();
    const n = useGameStore.getState();
    expect(n.dailyChallenge?.date).toBe('2027-01-01');
    expect(challengeIsOpen(n.dailyChallenge, n.dailyChallengeMeta, '2027-01-01')).toBe(true);
    expect(n.dailyStats.grossSales).toBe(0);
  });

  it('a save made at 23:58 and loaded at 00:05 mid-shift keeps the 12-31 challenge', () => {
    vi.setSystemTime(at(2026, 12, 31, 23, 58));
    const data = JSON.parse(JSON.stringify(buildSaveData(useGameStore.getState())));
    vi.setSystemTime(at(2027, 1, 1, 0, 5));
    const back = stateFromSaveData(data);
    expect(back.dailyChallenge?.date).toBe('2026-12-31');
    // An ended shift loaded after midnight rolls the new day.
    const ended = stateFromSaveData({ ...data, shiftEndedDay: data.dayNumber });
    expect(ended.dailyChallenge?.date).toBe('2027-01-01');
  });

  it('a shift open across two midnights gets no grace', () => {
    vi.setSystemTime(at(2027, 1, 2, 0, 10));
    useGameStore.getState().refreshDailyChallenge();
    expect(useGameStore.getState().dailyChallenge?.date).toBe('2027-01-02');
  });
});
