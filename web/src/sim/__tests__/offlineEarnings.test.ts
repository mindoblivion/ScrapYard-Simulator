import { beforeEach, describe, expect, it } from 'vitest';
import {
  OFFLINE_CAP_MINUTES,
  OFFLINE_MAX_RATE,
  applyOfflineClaim,
  computeOfflineEarnings,
  createInitialOfflineEarnings,
  formatOfflineDuration,
  normalizeOfflineEarnings,
  offlineRateBreakdown,
  stampOfflineSeen,
  type OfflineEarningsState,
  type OfflineRateInputs,
} from '../offlineEarnings';
import { createSavePayload, sanitizeSaveData, validateSavePayload } from '../saveSystem';
import { buildSaveData, isGameplayBlocked, stateFromSaveData, useGameStore } from '../store';
import { resolveBackAction, type BackNavState } from '../backNav';
import { createInitialUpgrades } from '../simulatorSystems';
import { createInitialCrew } from '../yardCrew';
import { createInitialPrestige } from '../prestige';
import { STRINGS } from '../../i18n/strings';

const T = Date.UTC(2026, 11, 20, 12, 0, 0);
const MIN = 60_000;
const HOUR = 60 * MIN;

const freshInputs: OfflineRateInputs = {
  careerLevel: 1,
  upgradeLevelsTotal: 0,
  crewHired: false,
  prestigeLevel: 0,
  difficulty: 'standard',
};
const stamped = (lastSeenAtMs: number): OfflineEarningsState => ({
  ...createInitialOfflineEarnings(),
  lastSeenAtMs,
});

describe('offline rate (printed parts)', () => {
  it('fresh yard earns the $6/hr gate trade only', () => {
    expect(offlineRateBreakdown(freshInputs)).toEqual({
      base: 6, career: 0, upgrades: 0, crew: 0, legacy: 0, total: 6,
    });
  });

  it('mid yard: career 10, 9 upgrade levels, yard hand = $48/hr', () => {
    expect(
      offlineRateBreakdown({
        careerLevel: 10, upgradeLevelsTotal: 9, crewHired: true,
        prestigeLevel: 0, difficulty: 'standard',
      })
    ).toEqual({ base: 6, career: 9, upgrades: 18, crew: 15, legacy: 0, total: 48 });
  });

  it('every part caps: maximum rate is $101/hr even with absurd inputs', () => {
    const max = offlineRateBreakdown({
      careerLevel: 500, upgradeLevelsTotal: 999, crewHired: true,
      prestigeLevel: 50, difficulty: 'standard',
    });
    expect(max).toEqual({ base: 6, career: 24, upgrades: 36, crew: 15, legacy: 20, total: 101 });
    expect(max.total).toBe(OFFLINE_MAX_RATE);
    expect(
      offlineRateBreakdown({
        careerLevel: Number.NaN, upgradeLevelsTotal: -5, crewHired: false,
        prestigeLevel: -1, difficulty: 'standard',
      }).total
    ).toBe(6);
  });
});

describe('offline cap and floor', () => {
  it('under 15 minutes pays nothing and leaves the stamp to accumulate', () => {
    const r = computeOfflineEarnings(stamped(T), T + 14 * MIN, freshInputs);
    expect(r.changed).toBe(false);
    expect(r.state.pending).toBeNull();
    expect(r.state.lastSeenAtMs).toBe(T);
    // The accumulated absence then pays once it crosses the floor.
    const r2 = computeOfflineEarnings(r.state, T + 15 * MIN, freshInputs);
    expect(r2.state.pending?.creditedMinutes).toBe(15);
    expect(r2.state.pending?.cash).toBe(1.5); // $6/hr x 0.25h
    expect(r2.state.pending?.capped).toBe(false);
  });

  it('exactly 8h is not capped; longer absences credit 8h and say so', () => {
    const exact = computeOfflineEarnings(stamped(T), T + 8 * HOUR, freshInputs);
    expect(exact.state.pending).toMatchObject({
      awayMinutes: 480, creditedMinutes: OFFLINE_CAP_MINUTES, capped: false, cash: 48,
    });
    const overnight = computeOfflineEarnings(stamped(T), T + 100 * HOUR, freshInputs);
    expect(overnight.state.pending).toMatchObject({
      awayMinutes: 6000, creditedMinutes: 480, capped: true, cash: 48,
    });
  });

  it('a capped absence at the maximum rate pays $808 before difficulty', () => {
    const r = computeOfflineEarnings(stamped(T), T + 24 * HOUR, {
      careerLevel: 100, upgradeLevelsTotal: 18, crewHired: true,
      prestigeLevel: 50, difficulty: 'standard',
    });
    expect(r.state.pending?.baseCash).toBe(808);
    expect(r.state.pending?.cash).toBe(808);
  });
});

describe('offline clock sanity', () => {
  it('old save (no stamp) gets stamped with no back-pay', () => {
    const r = computeOfflineEarnings(createInitialOfflineEarnings(), T, freshInputs);
    expect(r.changed).toBe(true);
    expect(r.state).toEqual({ ...createInitialOfflineEarnings(), lastSeenAtMs: T });
  });

  it('clock moved backwards or standing still earns nothing, stamp unmoved', () => {
    for (const now of [T, T - HOUR, T - 365 * 24 * HOUR]) {
      const r = computeOfflineEarnings(stamped(T), now, freshInputs);
      expect(r.changed).toBe(false);
      expect(r.state.pending).toBeNull();
      expect(r.state.lastSeenAtMs).toBe(T);
    }
    // Restoring the clock to the stamp does not re-open the window.
    expect(computeOfflineEarnings(stamped(T), T + 10 * MIN, freshInputs).changed).toBe(false);
  });

  it('clock jumped years forward still credits only the 8h cap', () => {
    const r = computeOfflineEarnings(stamped(T), T + 10 * 365 * 24 * HOUR, freshInputs);
    expect(r.state.pending?.creditedMinutes).toBe(480);
    expect(r.state.pending?.capped).toBe(true);
    expect(r.state.pending?.cash).toBe(48);
  });

  it('invalid now values change nothing', () => {
    for (const now of [Number.NaN, Number.POSITIVE_INFINITY, 0, -1, Date.UTC(2200, 0, 1)]) {
      const r = computeOfflineEarnings(stamped(T), now, freshInputs);
      expect(r.changed).toBe(false);
      expect(r.state.lastSeenAtMs).toBe(T);
    }
  });

  it('the save stamp is monotonic', () => {
    expect(stampOfflineSeen(stamped(T), T - HOUR).lastSeenAtMs).toBe(T);
    expect(stampOfflineSeen(stamped(T), T + HOUR).lastSeenAtMs).toBe(T + HOUR);
    expect(stampOfflineSeen(createInitialOfflineEarnings(), T).lastSeenAtMs).toBe(T);
    expect(stampOfflineSeen(stamped(T), Number.NaN).lastSeenAtMs).toBe(T);
  });
});

describe('offline difficulty multiplier, applied once', () => {
  it('relaxed x1.20 and baron x0.80 price the same absence', () => {
    const relaxed = computeOfflineEarnings(stamped(T), T + 2 * HOUR, {
      ...freshInputs, difficulty: 'relaxed',
    });
    expect(relaxed.state.pending).toMatchObject({
      baseCash: 12, payoutMult: 1.2, cash: 14.4, difficulty: 'relaxed',
    });
    const baron = computeOfflineEarnings(stamped(T), T + 2 * HOUR, {
      ...freshInputs, difficulty: 'baron',
    });
    expect(baron.state.pending).toMatchObject({
      baseCash: 12, payoutMult: 0.8, cash: 9.6, difficulty: 'baron',
    });
    // Collecting pays the printed cash exactly, never re-multiplied.
    expect(applyOfflineClaim(relaxed.state, T + 2 * HOUR).cash).toBe(14.4);
    expect(applyOfflineClaim(baron.state, T + 2 * HOUR).cash).toBe(9.6);
  });
});

describe('offline claim-once and merging', () => {
  it('collecting pays once; a second collect pays nothing', () => {
    const { state } = computeOfflineEarnings(stamped(T), T + 4 * HOUR, freshInputs);
    const first = applyOfflineClaim(state, T + 4 * HOUR);
    expect(first.cash).toBe(24);
    expect(first.state.pending).toBeNull();
    expect(first.state.totalClaimedCash).toBe(24);
    expect(first.state.claims).toBe(1);
    const second = applyOfflineClaim(first.state, T + 4 * HOUR);
    expect(second.cash).toBe(0);
    expect(second.state.claims).toBe(1);
    // And the collected window cannot be re-earned on the next load.
    expect(computeOfflineEarnings(first.state, T + 4 * HOUR + 10 * MIN, freshInputs).changed)
      .toBe(false);
  });

  it('closing with the sheet open reopens the same claim, merged per capped absence', () => {
    const first = computeOfflineEarnings(stamped(T), T + 10 * HOUR, freshInputs).state;
    expect(first.pending).toMatchObject({ creditedMinutes: 480, capped: true, cash: 48 });
    // App killed uncollected, reopened 2h later: merges, original rate kept
    // even if the (unchanged) yard inputs are reported differently.
    const merged = computeOfflineEarnings(first, T + 12 * HOUR, {
      ...freshInputs, crewHired: true, difficulty: 'relaxed',
    }).state;
    expect(merged.pending).toMatchObject({
      awayMinutes: 720, creditedMinutes: 600, capped: true,
      baseCash: 60, cash: 60, difficulty: 'standard',
    });
    expect(merged.pending?.rate.total).toBe(6);
    expect(applyOfflineClaim(merged, T + 12 * HOUR).cash).toBe(60);
  });
});

describe('offline save sanitizer (add-only field)', () => {
  it('absent/garbage loads fresh: no stamp, no back-pay', () => {
    for (const raw of [undefined, null, 42, 'x', [], { lastSeenAtMs: 'soon' }]) {
      expect(normalizeOfflineEarnings(raw)).toEqual(createInitialOfflineEarnings());
    }
    expect(normalizeOfflineEarnings({ lastSeenAtMs: Date.UTC(2200, 0, 1) }).lastSeenAtMs).toBeNull();
    expect(normalizeOfflineEarnings({ lastSeenAtMs: -5 }).lastSeenAtMs).toBeNull();
  });

  it('hand-edited pending money is recomputed from clamped rate/minutes/difficulty', () => {
    const n = normalizeOfflineEarnings({
      lastSeenAtMs: T,
      pending: {
        awayMinutes: -10,
        creditedMinutes: 120,
        capped: false,
        rate: { base: 999, career: 999, upgrades: 999, crew: 999, legacy: 999, total: 99999 },
        baseCash: 999999,
        difficulty: 'relaxed',
        payoutMult: 99,
        cash: 999999,
        computedAtMs: T,
      },
      totalClaimedCash: -50,
      claims: 2.9,
    });
    expect(n.pending?.rate).toEqual({
      base: 6, career: 24, upgrades: 36, crew: 15, legacy: 20, total: 101,
    });
    expect(n.pending?.awayMinutes).toBe(120);
    expect(n.pending?.baseCash).toBe(202); // $101/hr x 2h
    expect(n.pending?.payoutMult).toBe(1.2);
    expect(n.pending?.cash).toBe(242.4);
    expect(n.totalClaimedCash).toBe(0);
    expect(n.claims).toBe(2);
  });

  it('junk pending claims are dropped, unknown difficulty falls to standard', () => {
    expect(normalizeOfflineEarnings({ lastSeenAtMs: T, pending: { creditedMinutes: 0 } }).pending)
      .toBeNull();
    expect(
      normalizeOfflineEarnings({
        lastSeenAtMs: T,
        pending: {
          creditedMinutes: 60, awayMinutes: 60,
          rate: { base: 6, career: 0, upgrades: 0, crew: 0, legacy: 0, total: 6 },
          difficulty: 'nightmare', cash: 12345,
        },
      }).pending
    ).toMatchObject({ difficulty: 'standard', payoutMult: 1, cash: 6 });
  });

  it('survives the save payload round-trip; old saves without the field load clean', () => {
    const { state } = computeOfflineEarnings(stamped(T), T + 3 * HOUR, freshInputs);
    useGameStore.setState({ offline: state });
    const data = buildSaveData(useGameStore.getState());
    const validated = validateSavePayload(createSavePayload(data));
    expect(validated?.data.offline).toEqual(state);
    expect(stateFromSaveData(validated!.data).offline).toEqual(state);

    const oldSave = { ...data } as Record<string, unknown>;
    delete oldSave.offline;
    expect(stateFromSaveData(oldSave as never).offline).toEqual(createInitialOfflineEarnings());
    const sanitizedOld = sanitizeSaveData(oldSave as never);
    expect(sanitizedOld?.offline).toBeUndefined();
  });
});

describe('offline store integration', () => {
  beforeEach(() => {
    useGameStore.setState({
      initialized: true,
      titleScreenOpen: false,
      pauseMenuOpen: true,
      cash: 1000,
      xp: 0,
      upgrades: createInitialUpgrades(),
      crew: createInitialCrew(),
      prestige: createInitialPrestige(),
      difficulty: 'relaxed',
      offline: stamped(T),
    });
  });

  it('refresh builds the pending claim, replaces pause, claim pays exactly once', () => {
    const s = useGameStore.getState();
    expect(s.refreshOfflineEarnings(T + 2 * HOUR)).toBe(true);
    const pending = useGameStore.getState().offline.pending;
    expect(pending).toMatchObject({ creditedMinutes: 120, baseCash: 12, cash: 14.4 });
    expect(useGameStore.getState().pauseMenuOpen).toBe(false);
    expect(isGameplayBlocked(useGameStore.getState())).toBe(true);

    expect(useGameStore.getState().claimOfflineEarnings(T + 2 * HOUR)).toBe(true);
    expect(useGameStore.getState().cash).toBe(1014.4);
    expect(useGameStore.getState().offline.pending).toBeNull();
    expect(useGameStore.getState().claimOfflineEarnings(T + 2 * HOUR)).toBe(false);
    expect(useGameStore.getState().cash).toBe(1014.4);
    // Same window never re-earns.
    expect(useGameStore.getState().refreshOfflineEarnings(T + 2 * HOUR + 10 * MIN)).toBe(false);
    expect(useGameStore.getState().offline.pending).toBeNull();
  });

  it('back button collects instead of dismissing', () => {
    useGameStore.getState().refreshOfflineEarnings(T + HOUR);
    const state = useGameStore.getState();
    expect(resolveBackAction(state as unknown as BackNavState)).toBe('claim_offline');
  });

  it('rate inputs come from the live yard (crew + upgrades + legacy)', () => {
    useGameStore.setState({
      difficulty: 'standard',
      crew: { hired: true, hiredDay: 3 },
      upgrades: { ...createInitialUpgrades(), stripper_motor: 3, baler_hydraulics: 3 },
      prestige: { level: 2, legacyStars: 30, runs: 2, lastPrestigeDay: 9 },
    });
    useGameStore.getState().refreshOfflineEarnings(T + HOUR);
    // $6 base + $0 career (lv1) + $12 upgrades (6 levels) + $15 crew + $2 legacy
    expect(useGameStore.getState().offline.pending?.rate.total).toBe(35);
    expect(useGameStore.getState().offline.pending?.cash).toBe(35);
  });
});

describe('offline presentation helpers', () => {
  it('formats durations plainly', () => {
    expect(formatOfflineDuration(0)).toBe('0m');
    expect(formatOfflineDuration(45)).toBe('45m');
    expect(formatOfflineDuration(480)).toBe('8h');
    expect(formatOfflineDuration(500)).toBe('8h 20m');
    expect(formatOfflineDuration(3 * 1440 + 240)).toBe('3d 4h');
    expect(formatOfflineDuration(Number.NaN)).toBe('0m');
  });

  it('EN and ES both print the cap and collect lines', () => {
    for (const lang of ['en', 'es'] as const) {
      expect(STRINGS[lang]['offline.title']).toBeTruthy();
      expect(STRINGS[lang]['offline.cap']).toContain('{hours}');
      expect(STRINGS[lang]['offline.collect']).toContain('{amount}');
      expect(STRINGS[lang]['offline.officeBody']).toContain('{rate}');
      expect(STRINGS[lang]['offline.officeBody']).toContain('{hours}');
    }
  });
});
