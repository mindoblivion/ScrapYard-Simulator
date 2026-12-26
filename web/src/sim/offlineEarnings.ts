/**
 * "While You Were Out": capped offline earnings for the time the yard was
 * closed, claimed once from a summary sheet when the player returns.
 *
 * Design (printed in the sheet, nothing hidden):
 *  - Away time counts from the last save stamp (`lastSeenAtMs`, refreshed on
 *    every persist, never moved backwards). Absences under 15 minutes pay
 *    nothing and do not reset the stamp, so brief check-ins accumulate.
 *  - Credited time is capped at 8 hours per absence. A clock set forward a
 *    year earns the same 8 hours as an overnight absence; a clock set
 *    backwards earns nothing and the stamp stays put, so restoring the clock
 *    cannot farm the gap twice.
 *  - The hourly rate is built from printed parts, all net of gate costs:
 *      gate trade $6/hr
 *      + $1/hr per career level above 1 (max +$24)
 *      + $2/hr per machine-upgrade level owned (max +$36 over 18 levels)
 *      + $15/hr while a yard hand is hired
 *      + $1/hr per Legacy level (max +$20)
 *    Maximum rate $101/hr, so one capped absence pays at most $808 before
 *    the difficulty payout multiplier.
 *  - Difficulty payout (x1.20 / x1.00 / x0.90 / x0.80) is applied exactly
 *    once, when the claim is computed, and printed in the sheet. Collecting
 *    never re-applies it.
 *  - The pending claim is saved with the yard. Closing the app with the
 *    sheet open (or a crash before collecting) reopens the same claim; it
 *    can be collected exactly once. A further absence before collecting
 *    merges into the same pending claim at the original printed rate, each
 *    absence still capped at 8 credited hours.
 *  - Old saves have no field: they load with no stamp and no back-pay for
 *    time before this feature existed; the first load stamps the clock.
 *
 * Pure (no store, no scene) so cap/clock/claim-once/sanitizer are unit-tested.
 */

import { applyPayout, difficultyDef, normalizeDifficulty, type DifficultyId } from './difficulty';

export const OFFLINE_MIN_MINUTES = 15;
export const OFFLINE_CAP_HOURS = 8;
export const OFFLINE_CAP_MINUTES = OFFLINE_CAP_HOURS * 60;
export const OFFLINE_BASE_RATE = 6;
export const OFFLINE_CAREER_RATE_PER_LEVEL = 1;
export const OFFLINE_CAREER_RATE_CAP = 24;
export const OFFLINE_UPGRADE_RATE_PER_LEVEL = 2;
export const OFFLINE_UPGRADE_LEVELS_CAP = 18;
export const OFFLINE_CREW_RATE = 15;
export const OFFLINE_LEGACY_RATE_PER_LEVEL = 1;
export const OFFLINE_LEGACY_RATE_CAP = 20;
/** 6 + 24 + 36 + 15 + 20. */
export const OFFLINE_MAX_RATE =
  OFFLINE_BASE_RATE +
  OFFLINE_CAREER_RATE_CAP +
  OFFLINE_UPGRADE_RATE_PER_LEVEL * OFFLINE_UPGRADE_LEVELS_CAP +
  OFFLINE_CREW_RATE +
  OFFLINE_LEGACY_RATE_CAP;
/** Merged pending claims (repeated absences before collecting) stop here. */
export const OFFLINE_PENDING_CREDITED_CAP_MINUTES = OFFLINE_CAP_MINUTES * 30;

const MIN_STAMP_MS = Date.UTC(2000, 0, 1);
const MAX_STAMP_MS = Date.UTC(2100, 0, 1);
const MAX_AWAY_MINUTES = 60 * 24 * 3660; // ~10 years of display headroom
const MAX_TOTAL_CLAIMED = 1e12;

export interface OfflineRateBreakdown {
  base: number;
  career: number;
  upgrades: number;
  crew: number;
  legacy: number;
  total: number;
}

export interface OfflineClaim {
  /** Real minutes away (merged absences sum; display-capped). */
  awayMinutes: number;
  /** Minutes actually paid (<= 480 per absence). */
  creditedMinutes: number;
  /** True when an absence ran past the 8h cap. */
  capped: boolean;
  rate: OfflineRateBreakdown;
  /** rate.total x credited hours, before difficulty. */
  baseCash: number;
  difficulty: DifficultyId;
  /** Printed difficulty payout multiplier, applied once at compute time. */
  payoutMult: number;
  /** What Collect pays. Never re-multiplied. */
  cash: number;
  computedAtMs: number;
}

export interface OfflineEarningsState {
  /** Wall-clock ms of the last save stamp; null before the first stamp. */
  lastSeenAtMs: number | null;
  pending: OfflineClaim | null;
  totalClaimedCash: number;
  claims: number;
}

export interface OfflineRateInputs {
  careerLevel: number;
  upgradeLevelsTotal: number;
  crewHired: boolean;
  prestigeLevel: number;
  difficulty: DifficultyId;
}

export function createInitialOfflineEarnings(): OfflineEarningsState {
  return { lastSeenAtMs: null, pending: null, totalClaimedCash: 0, claims: 0 };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const clampInt = (v: unknown, lo: number, hi: number): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(lo, Math.min(hi, Math.floor(v)))
    : lo;

function validStamp(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= MIN_STAMP_MS && v <= MAX_STAMP_MS
    ? Math.floor(v)
    : null;
}

/** Printed hourly rate from the yard's current build. Inputs are clamped to
 *  what live play can produce, so a corrupt save cannot inflate the rate. */
export function offlineRateBreakdown(inputs: OfflineRateInputs): OfflineRateBreakdown {
  const careerLevel = clampInt(inputs.careerLevel, 1, 500);
  const career = Math.min(
    OFFLINE_CAREER_RATE_CAP,
    Math.max(0, careerLevel - 1) * OFFLINE_CAREER_RATE_PER_LEVEL
  );
  const upgrades =
    clampInt(inputs.upgradeLevelsTotal, 0, OFFLINE_UPGRADE_LEVELS_CAP) *
    OFFLINE_UPGRADE_RATE_PER_LEVEL;
  const crew = inputs.crewHired ? OFFLINE_CREW_RATE : 0;
  const legacy = Math.min(
    OFFLINE_LEGACY_RATE_CAP,
    clampInt(inputs.prestigeLevel, 0, 50) * OFFLINE_LEGACY_RATE_PER_LEVEL
  );
  const base = OFFLINE_BASE_RATE;
  return { base, career, upgrades, crew, legacy, total: base + career + upgrades + crew + legacy };
}

function claimCash(rateTotal: number, creditedMinutes: number, difficulty: DifficultyId) {
  const baseCash = round2((rateTotal * creditedMinutes) / 60);
  return { baseCash, cash: applyPayout(baseCash, difficulty) };
}

/**
 * Add-only save sanitizer: absent/garbage loads as a fresh state (no stamp,
 * no back-pay). A pending claim's money is recomputed from its clamped rate,
 * credited minutes and difficulty, so the printed lines always match the
 * payout and a hand-edited cash figure cannot disagree with them.
 */
export function normalizeOfflineEarnings(raw: unknown): OfflineEarningsState {
  if (!raw || typeof raw !== 'object') return createInitialOfflineEarnings();
  const r = raw as Partial<OfflineEarningsState>;
  const lastSeenAtMs = validStamp(r.lastSeenAtMs);
  let pending: OfflineClaim | null = null;
  if (r.pending && typeof r.pending === 'object') {
    const p = r.pending as Partial<OfflineClaim>;
    const creditedMinutes = clampInt(p.creditedMinutes, 0, OFFLINE_PENDING_CREDITED_CAP_MINUTES);
    const rawRate = (p.rate ?? {}) as Partial<OfflineRateBreakdown>;
    const rate: OfflineRateBreakdown = {
      base: clampInt(rawRate.base, 0, OFFLINE_BASE_RATE),
      career: clampInt(rawRate.career, 0, OFFLINE_CAREER_RATE_CAP),
      upgrades: clampInt(
        rawRate.upgrades,
        0,
        OFFLINE_UPGRADE_RATE_PER_LEVEL * OFFLINE_UPGRADE_LEVELS_CAP
      ),
      crew: clampInt(rawRate.crew, 0, OFFLINE_CREW_RATE),
      legacy: clampInt(rawRate.legacy, 0, OFFLINE_LEGACY_RATE_CAP),
      total: 0,
    };
    rate.total = rate.base + rate.career + rate.upgrades + rate.crew + rate.legacy;
    const difficulty = normalizeDifficulty(p.difficulty);
    const awayMinutes = Math.max(
      creditedMinutes,
      clampInt(p.awayMinutes, 0, MAX_AWAY_MINUTES)
    );
    const { baseCash, cash } = claimCash(rate.total, creditedMinutes, difficulty);
    if (creditedMinutes > 0 && rate.total > 0 && cash > 0) {
      pending = {
        awayMinutes,
        creditedMinutes,
        capped: p.capped === true || awayMinutes > creditedMinutes,
        rate,
        baseCash,
        difficulty,
        payoutMult: difficultyDef(difficulty).payoutMult,
        cash,
        computedAtMs: validStamp(p.computedAtMs) ?? lastSeenAtMs ?? 0,
      };
    }
  }
  return {
    lastSeenAtMs,
    pending,
    totalClaimedCash:
      typeof r.totalClaimedCash === 'number' && Number.isFinite(r.totalClaimedCash)
        ? round2(Math.max(0, Math.min(MAX_TOTAL_CLAIMED, r.totalClaimedCash)))
        : 0,
    claims: clampInt(r.claims, 0, 1_000_000),
  };
}

/** Refresh the save stamp. Monotonic: a backwards clock never moves it back,
 *  so correcting the clock cannot re-open an already-seen window. */
export function stampOfflineSeen(
  state: OfflineEarningsState,
  nowMs: number
): OfflineEarningsState {
  const now = validStamp(nowMs);
  if (now === null) return state;
  if (state.lastSeenAtMs !== null && state.lastSeenAtMs >= now) return state;
  return { ...state, lastSeenAtMs: now };
}

export interface OfflineRefreshResult {
  state: OfflineEarningsState;
  /** True when the caller should persist (stamp set, claim made/merged). */
  changed: boolean;
}

/**
 * Turn the absence since the last stamp into (or merge it into) the pending
 * claim. Below the 15-minute floor nothing changes and the stamp is left
 * alone, so short absences accumulate toward the floor.
 */
export function computeOfflineEarnings(
  rawState: OfflineEarningsState,
  nowMs: number,
  inputs: OfflineRateInputs
): OfflineRefreshResult {
  const state = normalizeOfflineEarnings(rawState);
  const now = validStamp(nowMs);
  if (now === null) return { state, changed: false };
  if (state.lastSeenAtMs === null) {
    // First sight of this yard (old save / fresh yard): stamp, no back-pay.
    return { state: { ...state, lastSeenAtMs: now }, changed: true };
  }
  if (now <= state.lastSeenAtMs) return { state, changed: false }; // clock back/same
  const awayMinutes = Math.floor((now - state.lastSeenAtMs) / 60_000);
  if (awayMinutes < OFFLINE_MIN_MINUTES) return { state, changed: false };

  const credited = Math.min(awayMinutes, OFFLINE_CAP_MINUTES);
  const capped = awayMinutes > OFFLINE_CAP_MINUTES;
  const existing = state.pending;
  let pending: OfflineClaim;
  if (existing) {
    // Merge at the original printed rate/difficulty: the yard did not change
    // while the claim sat uncollected, and the sheet math stays exact.
    const creditedMinutes = Math.min(
      OFFLINE_PENDING_CREDITED_CAP_MINUTES,
      existing.creditedMinutes + credited
    );
    const { baseCash, cash } = claimCash(existing.rate.total, creditedMinutes, existing.difficulty);
    pending = {
      ...existing,
      awayMinutes: Math.min(MAX_AWAY_MINUTES, existing.awayMinutes + awayMinutes),
      creditedMinutes,
      capped: existing.capped || capped,
      baseCash,
      cash,
      computedAtMs: now,
    };
  } else {
    const rate = offlineRateBreakdown(inputs);
    const difficulty = normalizeDifficulty(inputs.difficulty);
    const { baseCash, cash } = claimCash(rate.total, credited, difficulty);
    pending = {
      awayMinutes: Math.min(MAX_AWAY_MINUTES, awayMinutes),
      creditedMinutes: credited,
      capped,
      rate,
      baseCash,
      difficulty,
      payoutMult: difficultyDef(difficulty).payoutMult,
      cash,
      computedAtMs: now,
    };
  }
  return { state: { ...state, lastSeenAtMs: now, pending }, changed: true };
}

/** Collect the pending claim exactly once. Returns the cash paid (0 if none). */
export function applyOfflineClaim(
  rawState: OfflineEarningsState,
  nowMs: number
): { state: OfflineEarningsState; cash: number } {
  const state = normalizeOfflineEarnings(rawState);
  if (!state.pending) return { state, cash: 0 };
  const cash = state.pending.cash;
  const stamped = stampOfflineSeen(state, nowMs);
  return {
    state: {
      ...stamped,
      pending: null,
      totalClaimedCash: round2(Math.min(MAX_TOTAL_CLAIMED, state.totalClaimedCash + cash)),
      claims: Math.min(1_000_000, state.claims + 1),
    },
    cash,
  };
}

/** "45m" / "8h" / "8h 20m" / "3d 4h" for the summary sheet. */
export function formatOfflineDuration(minutes: number): string {
  const m = clampInt(minutes, 0, MAX_AWAY_MINUTES);
  if (m < 60) return `${m}m`;
  const days = Math.floor(m / 1440);
  const hours = Math.floor((m % 1440) / 60);
  const mins = m % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
