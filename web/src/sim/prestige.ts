/**
 * Prestige ("Legacy"): retire a yard that has climbed the Yard Rank ladder and
 * open a fresh one with a permanent edge. It is the long game the ladder was
 * missing: once a yard has proved itself, the next run starts ahead and every
 * sale pays a little more, so the campaign is worth replaying.
 *
 *  - Requirement: the current run must reach `prestigeStarsRequired(level)`
 *    shift stars (15, then +5 per level already earned), so every prestige asks
 *    for a slightly better run than the one before.
 *  - Reward: one legacy level. Each level adds 6% to every scale payout (the
 *    legacy bonus) and $400 to the new yard's starting cash. The Yard Rank
 *    ladder, machines, upgrades and cash all reset.
 *  - Kept across a prestige: the chosen machine specialisation (it is the
 *    save's identity), settings, achievements and lifetime counters.
 *
 * Pure (no store, no scene) so the thresholds and bonuses are unit-tested.
 */

export interface PrestigeState {
  /** Prestiges completed. 0 = the original yard. */
  level: number;
  /** Shift stars banked from every retired yard. */
  legacyStars: number;
  /** Yards retired. */
  runs: number;
  /** In-game day of the last prestige (for the card's copy). */
  lastPrestigeDay: number | null;
}

export const PRESTIGE_BASE_STARS = 15;
export const PRESTIGE_STARS_STEP = 5;
/** Percent added to every scale payout per legacy level. */
export const LEGACY_SALE_PCT_PER_LEVEL = 6;
/** Cash the new yard starts with, per legacy level, on top of the normal $1,200. */
export const LEGACY_START_CASH_PER_LEVEL = 400;
export const BASE_START_CASH = 1200;
/** Corrupt-save ceiling: far past any reachable legacy, stops payout/cash blow-ups. */
export const MAX_PRESTIGE_LEVEL = 50;
/** Corrupt-save ceilings for the banked record fields. */
export const MAX_LEGACY_STARS = 10_000_000;
const MAX_DAY = 1_000_000;

export function createInitialPrestige(): PrestigeState {
  return { level: 0, legacyStars: 0, runs: 0, lastPrestigeDay: null };
}

export function normalizePrestige(raw: unknown): PrestigeState {
  if (!raw || typeof raw !== 'object') return createInitialPrestige();
  const r = raw as Partial<PrestigeState>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const day =
    typeof r.lastPrestigeDay === 'number' && Number.isFinite(r.lastPrestigeDay) && r.lastPrestigeDay > 0
      ? Math.max(1, Math.min(MAX_DAY, Math.floor(r.lastPrestigeDay)))
      : null;
  return {
    level: Math.min(n(r.level), MAX_PRESTIGE_LEVEL),
    legacyStars: Math.min(n(r.legacyStars), MAX_LEGACY_STARS),
    runs: Math.min(n(r.runs), MAX_PRESTIGE_LEVEL),
    lastPrestigeDay: day,
  };
}

/** Shift stars the current run needs before it can be retired. */
export function prestigeStarsRequired(level: number): number {
  const lv = Math.min(MAX_PRESTIGE_LEVEL, Math.max(0, Math.floor(Number.isFinite(level) ? level : 0)));
  return PRESTIGE_BASE_STARS + lv * PRESTIGE_STARS_STEP;
}

export function canPrestige(prestige: PrestigeState, totalStars: number): boolean {
  if (prestige.level >= MAX_PRESTIGE_LEVEL) return false;
  // Non-finite stars are corruption, not a qualifying run.
  return Number.isFinite(totalStars) && Math.floor(totalStars) >= prestigeStarsRequired(prestige.level);
}

/** Scale-payout bonus from the legacy levels, as a fraction (0.06 = +6%). */
export function legacySalePct(level: number): number {
  const lv = Math.min(MAX_PRESTIGE_LEVEL, Math.max(0, Math.floor(Number.isFinite(level) ? level : 0)));
  return Math.round(lv * LEGACY_SALE_PCT_PER_LEVEL) / 100;
}

/** Cash a fresh yard starts with, including the legacy head start. */
export function legacyStartCash(level: number): number {
  const lv = Math.min(MAX_PRESTIGE_LEVEL, Math.max(0, Math.floor(Number.isFinite(level) ? level : 0)));
  return BASE_START_CASH + lv * LEGACY_START_CASH_PER_LEVEL;
}

/**
 * Retire the current run. `totalStars` is the run's lifetime shift stars; they
 * are banked in `legacyStars` for the record, and the level goes up by one.
 */
export function applyPrestige(
  prestige: PrestigeState,
  totalStars: number,
  dayNumber: number
): PrestigeState {
  // Normalize first so a corrupt in-memory state cannot mint level 51 (which
  // the save loader would silently cap back to 50 on the next reload).
  const base = normalizePrestige(prestige);
  const stars = Math.min(MAX_LEGACY_STARS, Math.max(0, Math.floor(Number.isFinite(totalStars) ? totalStars : 0)));
  const day = Math.min(MAX_DAY, Math.max(1, Math.floor(Number.isFinite(dayNumber) ? dayNumber : 1)));
  return {
    level: Math.min(MAX_PRESTIGE_LEVEL, base.level + 1),
    legacyStars: Math.min(MAX_LEGACY_STARS, base.legacyStars + stars),
    runs: Math.min(MAX_PRESTIGE_LEVEL, base.runs + 1),
    lastPrestigeDay: day,
  };
}
