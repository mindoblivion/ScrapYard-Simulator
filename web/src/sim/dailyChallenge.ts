/**
 * The daily challenge: one shift goal per calendar day, with a market twist.
 *
 * The roll is seeded by the local calendar date (YYYY-MM-DD), so the same day
 * always offers the same challenge and a save cannot reroll it by reloading.
 * Each challenge asks for one metric (gross sales, kilograms sold or pieces
 * sold) and boosts one metal family for the day, so the shift plays a little
 * differently: chase copper when copper pays a premium, move tonnage when the
 * board is heavy.
 *
 * Progress is read from the current shift's ledger (the challenge is a shift
 * goal that stays on offer for the whole calendar day). The bell pays it once
 * per day, and consecutive completed days build a streak.
 *
 * Pure (no store, no scene) so the roll, the boost and the payout are tested.
 */
import type { MetalGradeId } from './materials';
import { shiftQuotaTargets } from './yardRank';

export type ChallengeMetric = 'gross' | 'kg' | 'items';
export type ChallengeBoost = 'copper' | 'aluminum' | 'ferrous' | 'none';

export interface DailyChallengeDef {
  /** Local calendar date it was rolled for, YYYY-MM-DD. */
  date: string;
  title: string;
  blurb: string;
  metric: ChallengeMetric;
  target: number;
  boost: ChallengeBoost;
  /** Percent added to the boosted grades' sale value today. */
  boostPct: number;
  rewardCash: number;
  rewardXp: number;
}

export interface DailyChallengeMeta {
  /** Date whose challenge was already paid (one payout per day). */
  completedDate: string | null;
  /** Consecutive calendar days completed. */
  streak: number;
  best: number;
  totalCompleted: number;
}

const COPPER_GRADES: MetalGradeId[] = [
  'copper_pipe',
  'bare_bright_copper',
  'copper_radiator',
  'copper_ingot',
];
const ALUMINUM_GRADES: MetalGradeId[] = [
  'aluminum_can',
  'aluminum_sheet',
  'aluminum_bale',
  'aluminum_ingot',
];
const FERROUS_GRADES: MetalGradeId[] = [
  'ferrous_steel',
  'stainless_steel',
  'crushed_vehicle_shell',
  'shred_residue',
];

export function boostedGrades(boost: ChallengeBoost): MetalGradeId[] {
  if (boost === 'copper') return COPPER_GRADES;
  if (boost === 'aluminum') return ALUMINUM_GRADES;
  if (boost === 'ferrous') return FERROUS_GRADES;
  return [];
}

/** Sale bonus for one grade, as a fraction (0.25 = +25%). 0 when not boosted. */
export function challengeBoostPctFor(def: DailyChallengeDef | null | undefined, grade: MetalGradeId): number {
  if (!def || def.boost === 'none' || !Number.isFinite(def.boostPct) || def.boostPct <= 0) return 0;
  // Generated challenges never exceed +25%; a corrupt def cannot mint more.
  const pct = Math.min(25, def.boostPct);
  return boostedGrades(def.boost).includes(grade) ? pct / 100 : 0;
}

/** FNV-1a over the date key: stable across devices and reloads. */
export function hashDateKey(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function round10(n: number): number {
  return Math.max(10, Math.round(n / 10) * 10);
}

/**
 * Today's challenge. `dayNumber` scales the goal and the reward so a day-30
 * yard is not asked for a day-1 target.
 */
export function dailyChallengeFor(dateKey: string, dayNumber: number): DailyChallengeDef {
  const day = Math.max(1, Math.floor(Number.isFinite(dayNumber) ? dayNumber : 1));
  // Cap scaling at day 30, matching the shift-quota curve, so late yards
  // are not asked for unbounded tonnage for off-curve rewards.
  const scaleDay = Math.min(day, 30);
  const h = hashDateKey(dateKey);
  const pick = h % 5;
  const [, twoStar] = shiftQuotaTargets(day);
  const grossTarget = round10(twoStar * 0.85);
  const kgTarget = round10(120 + scaleDay * 12);
  const itemTarget = Math.max(6, 8 + Math.floor(scaleDay / 2));
  const baseCash = Math.round(120 + scaleDay * 18);
  const baseXp = 60 + scaleDay * 4;

  if (pick === 0) {
    return {
      date: dateKey,
      title: 'Copper rally',
      blurb: 'Copper bids are up today. Cash in on the red metal.',
      metric: 'gross',
      target: grossTarget,
      boost: 'copper',
      boostPct: 25,
      rewardCash: baseCash,
      rewardXp: baseXp,
    };
  }
  if (pick === 1) {
    return {
      date: dateKey,
      title: 'Aluminum rush',
      blurb: 'The mills want cans and sheet. Move aluminum tonnage.',
      metric: 'kg',
      target: kgTarget,
      boost: 'aluminum',
      boostPct: 25,
      rewardCash: baseCash,
      rewardXp: baseXp,
    };
  }
  if (pick === 2) {
    return {
      date: dateKey,
      title: 'Heavy metal day',
      blurb: 'Ferrous is moving. Clear the heavy piles while bids hold.',
      metric: 'kg',
      target: kgTarget,
      boost: 'ferrous',
      boostPct: 15,
      rewardCash: baseCash,
      rewardXp: baseXp,
    };
  }
  if (pick === 3) {
    return {
      date: dateKey,
      title: 'Clean sweep',
      blurb: 'The yard boss wants volume: sell plenty of separate pieces.',
      metric: 'items',
      target: itemTarget,
      boost: 'none',
      boostPct: 0,
      rewardCash: Math.round(baseCash * 1.15),
      rewardXp: baseXp,
    };
  }
  return {
    date: dateKey,
    title: 'Big ticket',
    blurb: 'One good day at the scale. No premium, just a strong target.',
    metric: 'gross',
    target: grossTarget,
    boost: 'none',
    boostPct: 0,
    rewardCash: Math.round(baseCash * 1.15),
    rewardXp: baseXp,
  };
}

/** Roll a new challenge when the stored one is for another day. */
export function ensureDailyChallenge(
  current: DailyChallengeDef | null,
  dateKey: string,
  dayNumber: number
): DailyChallengeDef {
  if (current && current.date === dateKey) return current;
  return dailyChallengeFor(dateKey, dayNumber);
}

export function createInitialChallengeMeta(): DailyChallengeMeta {
  return { completedDate: null, streak: 0, best: 0, totalCompleted: 0 };
}

export function normalizeChallengeMeta(raw: unknown): DailyChallengeMeta {
  if (!raw || typeof raw !== 'object') return createInitialChallengeMeta();
  const r = raw as Partial<DailyChallengeMeta>;
  const n = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(1_000_000, Math.floor(v)) : 0;
  // Reject impossible calendar dates (2026-02-31), as normalizeDailyStreak does.
  const rawDate = typeof r.completedDate === 'string' ? r.completedDate : null;
  const date =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) &&
    !Number.isNaN(Date.parse(`${rawDate}T12:00:00Z`)) &&
    new Date(`${rawDate}T12:00:00Z`).toISOString().slice(0, 10) === rawDate
      ? rawDate
      : null;
  const streak = n(r.streak);
  return { completedDate: date, streak, best: Math.max(n(r.best), streak), totalCompleted: n(r.totalCompleted) };
}

/** Normalise a saved challenge; an invalid/absent one is re-rolled for the day. */
export function normalizeDailyChallenge(raw: unknown, dateKey: string, dayNumber: number): DailyChallengeDef {
  if (!raw || typeof raw !== 'object') return dailyChallengeFor(dateKey, dayNumber);
  const r = raw as Partial<DailyChallengeDef>;
  const valid =
    typeof r.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
    typeof r.title === 'string' &&
    (r.metric === 'gross' || r.metric === 'kg' || r.metric === 'items') &&
    typeof r.target === 'number' &&
    Number.isFinite(r.target) &&
    r.target > 0 &&
    (r.boost === 'copper' || r.boost === 'aluminum' || r.boost === 'ferrous' || r.boost === 'none') &&
    typeof r.boostPct === 'number' &&
    Number.isFinite(r.boostPct) &&
    typeof r.rewardCash === 'number' &&
    Number.isFinite(r.rewardCash) &&
    typeof r.rewardXp === 'number' &&
    Number.isFinite(r.rewardXp);
  if (!valid) return dailyChallengeFor(dateKey, dayNumber);
  const def = r as DailyChallengeDef;
  if (def.date !== dateKey) return dailyChallengeFor(dateKey, dayNumber);
  // A corrupt/hand-edited save must not mint (or deduct) cash: generated
  // challenges never exceed +25% boost, and rewards stay in sane bounds.
  return {
    ...def,
    target: Math.min(def.target, 10_000_000),
    boostPct: Math.min(25, Math.max(0, def.boostPct)),
    rewardCash: Math.min(100_000, Math.max(0, Math.round(def.rewardCash))),
    rewardXp: Math.min(10_000, Math.max(0, Math.round(def.rewardXp))),
  };
}

export interface ChallengeStats {
  grossSales: number;
  kgSold: number;
  itemsSold: number;
}

/** What the shift has counted toward the goal so far. */
export function challengeProgress(def: DailyChallengeDef, stats: ChallengeStats): number {
  const raw =
    def.metric === 'gross' ? stats.grossSales : def.metric === 'kg' ? stats.kgSold : stats.itemsSold;
  const v = Number.isFinite(raw) ? Math.max(0, raw) : 0;
  return def.target > 0 ? Math.min(1, v / def.target) : 0;
}

export function isChallengeComplete(def: DailyChallengeDef, stats: ChallengeStats): boolean {
  return challengeProgress(def, stats) >= 1;
}

/** The challenge is on offer today and has not paid yet. A completion stamped
 *  after `dateKey` means the device clock moved backwards since it paid; like
 *  the daily bonus, nothing pays again until the clock passes it (no farming
 *  by toggling the date). */
export function challengeIsOpen(
  def: DailyChallengeDef | null | undefined,
  meta: DailyChallengeMeta,
  dateKey: string
): boolean {
  if (!def || def.date !== dateKey) return false;
  const done = meta.completedDate;
  return !(done && (done === dateKey || daysBetween(done, dateKey) < 0));
}

/**
 * The calendar day a challenge is judged against. A shift still open when
 * midnight passes keeps the challenge it opened with until its bell (one day
 * of grace): its sales were made toward that day's goal, so it still pays as
 * that day and the streak does not break at midnight. Otherwise, today.
 */
export function challengeDateKey(
  def: { date?: unknown } | null | undefined,
  todayKey: string,
  shiftOpen: boolean
): string {
  const d = def && typeof def.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(def.date) ? def.date : null;
  if (shiftOpen && d && d !== todayKey && daysBetween(d, todayKey) === 1) return d;
  return todayKey;
}

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** Streak today's completion would reach (1 unless yesterday also paid). */
export function nextChallengeStreak(meta: DailyChallengeMeta, dateKey: string): number {
  const gap = meta.completedDate ? daysBetween(meta.completedDate, dateKey) : null;
  const streak = Number.isFinite(meta.streak) ? Math.max(0, Math.floor(meta.streak)) : 0;
  return gap === 1 ? Math.min(1_000_000, streak + 1) : 1;
}

/** Extra cash a consecutive-day streak adds, capped so it never dwarfs the
 *  goal; the first day is just the goal's reward. Printed on the challenge
 *  card so the reward line matches what the bell pays. */
export function challengeStreakBonus(meta: DailyChallengeMeta, dateKey: string): number {
  const streak = nextChallengeStreak(meta, dateKey);
  return streak >= 2 ? 25 * Math.min(streak, 7) : 0;
}

/**
 * Pay today's challenge if its goal is met and it has not paid yet. Returns
 * null when there is nothing to pay (not met, or already paid today).
 */
export function claimDailyChallenge(
  def: DailyChallengeDef | null | undefined,
  meta: DailyChallengeMeta,
  stats: ChallengeStats,
  dateKey: string
): { meta: DailyChallengeMeta; cash: number; xp: number; streak: number } | null {
  if (!challengeIsOpen(def, meta, dateKey)) return null;
  if (!isChallengeComplete(def!, stats)) return null;
  const streak = nextChallengeStreak(meta, dateKey);
  const streakBonus = challengeStreakBonus(meta, dateKey);
  // Same ceilings normalizeDailyChallenge enforces, applied at payout too so
  // a corrupt in-memory def cannot mint (or deduct) cash.
  const rewardCash = Number.isFinite(def!.rewardCash)
    ? Math.min(100_000, Math.max(0, Math.round(def!.rewardCash)))
    : 0;
  const rewardXp = Number.isFinite(def!.rewardXp)
    ? Math.min(10_000, Math.max(0, Math.round(def!.rewardXp)))
    : 0;
  const best = Number.isFinite(meta.best) ? Math.max(0, Math.floor(meta.best)) : 0;
  const total = Number.isFinite(meta.totalCompleted)
    ? Math.max(0, Math.floor(meta.totalCompleted))
    : 0;
  return {
    meta: {
      completedDate: dateKey,
      streak,
      best: Math.min(1_000_000, Math.max(best, streak)),
      totalCompleted: Math.min(1_000_000, total + 1),
    },
    cash: rewardCash + streakBonus,
    xp: rewardXp,
    streak,
  };
}
