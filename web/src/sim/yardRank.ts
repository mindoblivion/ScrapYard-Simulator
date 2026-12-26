/**
 * Mid-game goals (v1 content): shift quota stars, the Yard Rank ladder, the
 * daily bonus streak and big-sale tiers. All pure so they are unit-tested and
 * simulated (sim/economySim.ts) without the 3D scene.
 *
 * Design (from the economy curve, first ~10 shifts):
 *  - Every shift gets a sales quota with 1-3 stars, so a shift with no level-up
 *    or achievement still has a target and a payout at the bell.
 *  - Stars add up into the Yard Rank ladder: the yard's reputation, separate
 *    from the worker's career level. Each rank pays a one-time reward once.
 *  - The daily bonus rewards coming back on consecutive calendar days, capped
 *    at day 7; missing a day restarts it. Nothing here is sold: the Yard Owner
 *    Pass does not touch quotas, ranks or streaks.
 */

// ---------------- Shift quota ----------------

/**
 * Gross-sales targets ($) for 1, 2 and 3 stars on a given day.
 *
 * The first quota of a fresh yard comes from the day (a slow ramp), but once
 * the yard has a track record the target follows what the player actually
 * sells (85% of the last few shifts' average). The old day-only ramp outgrew
 * a plain trader by about day 5 — the pacing curve froze at 2 lifetime stars
 * — so stars now keep landing for the loop the player is actually running.
 * 3 stars stay a great shift: 6x the one-star target.
 */
export function shiftQuotaTargets(
  dayNumber: number,
  recentGross: readonly number[] = []
): [number, number, number] {
  const d = Math.max(1, Math.min(30, Math.floor(Number.isFinite(dayNumber) ? dayNumber : 1)));
  const floor = Math.round((150 + (d - 1) * 15) / 5) * 5;
  const recent = recentGross
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(-5)
    .map((n) => Math.min(n, 1e12));
  const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  // Never ask for more than the yard has shown it can sell: the day ramp is a
  // ceiling, the recent average is the reality check. An operator whose big
  // shifts dwarf the day ramp keeps the ramp's targets (and its 3-star
  // stretch goal); a flat trader is not priced out of one star.
  const one =
    avg > 0 ? Math.min(floor, Math.max(100, Math.round((avg * 0.8) / 5) * 5)) : floor;
  return [one, one * 3, one * 6];
}

export function shiftStars(
  grossSales: number,
  dayNumber: number,
  recentGross: readonly number[] = []
): 0 | 1 | 2 | 3 {
  const [a, b, c] = shiftQuotaTargets(dayNumber, recentGross);
  if (grossSales >= c) return 3;
  if (grossSales >= b) return 2;
  if (grossSales >= a) return 1;
  return 0;
}

/** Cash paid at the shift bell for the stars earned. */
export function shiftStarBonus(stars: number, dayNumber: number): { cash: number; xp: number } {
  const s = Number.isFinite(stars) ? Math.max(0, Math.min(3, Math.floor(stars))) : 0;
  if (s <= 0) return { cash: 0, xp: 0 };
  stars = s;
  const d = Math.max(1, Math.min(30, Math.floor(Number.isFinite(dayNumber) ? dayNumber : 1)));
  const per = 20 + d * 4;
  // 1 star = 1x, 2 = 2.5x, 3 = 4.5x: the third star is worth chasing.
  const mult = stars === 1 ? 1 : stars === 2 ? 2.5 : 4.5;
  return { cash: Math.round(per * mult), xp: stars * 15 };
}

// ---------------- Yard Rank ladder ----------------

export interface YardRankDef {
  id: string;
  title: string;
  /** Total shift stars needed. */
  stars: number;
  rewardCash: number;
  rewardRep: number;
  blurb: string;
}

export const YARD_RANKS: YardRankDef[] = [
  { id: 'backlot', title: 'Backlot Yard', stars: 0, rewardCash: 0, rewardRep: 0, blurb: 'A fence, a scale and a dream.' },
  { id: 'neighborhood', title: 'Neighborhood Yard', stars: 3, rewardCash: 150, rewardRep: 5, blurb: 'Locals know where to bring their scrap.' },
  { id: 'licensed', title: 'Licensed Recycler', stars: 8, rewardCash: 350, rewardRep: 10, blurb: 'Contractors start calling ahead.' },
  { id: 'county', title: 'County Scrap Co.', stars: 15, rewardCash: 700, rewardRep: 15, blurb: 'Trucks and vans roll in for you.' },
  { id: 'regional', title: 'Regional Metals', stars: 25, rewardCash: 1200, rewardRep: 25, blurb: 'The mills quote you first.' },
  { id: 'mill_partner', title: 'Mill Partner', stars: 40, rewardCash: 2000, rewardRep: 40, blurb: 'Your bales ship by the railcar.' },
  { id: 'empire', title: 'Scrap Empire', stars: 60, rewardCash: 3500, rewardRep: 60, blurb: 'Every truck in the county knows your gate.' },
];

export function yardRankFor(totalStars: number): { rank: YardRankDef; index: number; next: YardRankDef | null } {
  let index = 0;
  for (let i = 0; i < YARD_RANKS.length; i += 1) if (totalStars >= YARD_RANKS[i].stars) index = i;
  return { rank: YARD_RANKS[index], index, next: YARD_RANKS[index + 1] ?? null };
}

export interface YardRankState {
  totalStars: number;
  /** Rank ids whose one-time reward has been paid. */
  claimed: string[];
  /** Stars earned in the most recent finished shift (End-of-Day report). */
  lastShiftStars: number;
  /** Best stars in a single shift. */
  bestShiftStars: number;
  /** Consecutive finished shifts with netProfit > 0. */
  profitableStreak?: number;
  /** Best single-shift net profit recorded. */
  bestShiftProfit?: number;
  /** Gross sales of the last few finished shifts (quota calibration, newest last). */
  recentGross?: number[];
}

export function createInitialYardRank(): YardRankState {
  return {
    totalStars: 0,
    claimed: ['backlot'],
    lastShiftStars: 0,
    bestShiftStars: 0,
    profitableStreak: 0,
    bestShiftProfit: 0,
    recentGross: [],
  };
}

export function normalizeYardRank(raw: unknown): YardRankState {
  const base = createInitialYardRank();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<YardRankState>;
  const n = (v: unknown, cap = 1_000_000) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(cap, Math.floor(v)) : 0;
  const claimed = Array.isArray(r.claimed)
    ? r.claimed.filter((x): x is string => typeof x === 'string').slice(0, 100)
    : [];
  const bestProfit =
    typeof r.bestShiftProfit === 'number' && Number.isFinite(r.bestShiftProfit) && r.bestShiftProfit > 0
      ? Math.round(Math.min(r.bestShiftProfit, 1e12) * 100) / 100
      : 0;
  return {
    totalStars: n(r.totalStars),
    claimed: Array.from(new Set(['backlot', ...claimed])),
    lastShiftStars: Math.min(3, n(r.lastShiftStars)),
    bestShiftStars: Math.min(3, n(r.bestShiftStars)),
    profitableStreak: n(r.profitableStreak),
    bestShiftProfit: bestProfit,
    recentGross: Array.isArray(r.recentGross)
      ? r.recentGross
          .filter((g): g is number => typeof g === 'number' && Number.isFinite(g) && g >= 0)
          .slice(-5)
          .map((g) => Math.round(Math.min(g, 1e12) * 100) / 100)
      : [],
  };
}

/** Adds a shift's stars + net profit record and returns any ranks newly reached (each paid once). */
export function applyShiftStars(
  state: YardRankState,
  stars: number,
  netProfit = 0,
  grossSales = 0
): { state: YardRankState; newRanks: YardRankDef[]; isNewBestProfit: boolean } {
  const base = normalizeYardRank(state);
  const s = Number.isFinite(stars) ? Math.max(0, Math.min(3, Math.floor(stars))) : 0;
  const totalStars = Math.min(1_000_000, base.totalStars + s);
  const newRanks = YARD_RANKS.filter((r) => totalStars >= r.stars && !base.claimed.includes(r.id));
  const profit = Number.isFinite(netProfit)
    ? Math.max(-1e12, Math.min(1e12, netProfit))
    : 0;
  const roundedProfit = Math.round(profit * 100) / 100;
  const gross = Number.isFinite(grossSales) ? Math.max(0, Math.min(1e12, grossSales)) : 0;
  const prevBest = base.bestShiftProfit ?? 0;
  const isNewBestProfit = roundedProfit > prevBest && roundedProfit > 0;
  const prevStreak = base.profitableStreak ?? 0;
  return {
    state: {
      totalStars,
      claimed: [...base.claimed, ...newRanks.map((r) => r.id)],
      lastShiftStars: s,
      bestShiftStars: Math.max(base.bestShiftStars, s),
      profitableStreak: roundedProfit > 0 ? Math.min(1_000_000, prevStreak + 1) : 0,
      bestShiftProfit: Math.max(prevBest, Math.max(0, roundedProfit)),
      recentGross: [
        ...(base.recentGross ?? []),
        Math.round(gross * 100) / 100,
      ].slice(-5),
    },
    newRanks,
    isNewBestProfit,
  };
}

// ---------------- Daily bonus streak ----------------

export interface DailyStreakState {
  /** Local calendar day of the last claim, YYYY-MM-DD. */
  lastClaimDate: string | null;
  streak: number;
  best: number;
}

export const DAILY_BONUS_CASH = [50, 75, 100, 125, 150, 200, 300];

export function createInitialDailyStreak(): DailyStreakState {
  return { lastClaimDate: null, streak: 0, best: 0 };
}

export function normalizeDailyStreak(raw: unknown): DailyStreakState {
  if (!raw || typeof raw !== 'object') return createInitialDailyStreak();
  const r = raw as Partial<DailyStreakState>;
  const n = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(1_000_000, Math.floor(v)) : 0;
  // Reject impossible calendar dates (2026-02-31) too: daysBetween would
  // silently roll them into the next month and skew the streak gap.
  const rawDate = typeof r.lastClaimDate === 'string' ? r.lastClaimDate : null;
  const date =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && localDateKey(new Date(`${rawDate}T12:00:00`)) === rawDate
      ? rawDate
      : null;
  return { lastClaimDate: date, streak: n(r.streak), best: Math.max(n(r.best), n(r.streak)) };
}

export function localDateKey(d: Date): string {
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Whole calendar days from a to b (YYYY-MM-DD), DST-safe. */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

export function dailyBonusFor(streak: number): { cash: number; xp: number } {
  const i = Number.isFinite(streak) ? Math.max(1, Math.min(1_000_000, Math.floor(streak))) : 1;
  return { cash: DAILY_BONUS_CASH[Math.min(i, DAILY_BONUS_CASH.length) - 1], xp: 10 + Math.min(i, 7) * 5 };
}

/**
 * Claim today's bonus. Returns null if already claimed today, or if the device
 * clock went backwards (no farming by changing the date back).
 */
export function claimDailyBonus(
  state: DailyStreakState,
  now: Date
): { state: DailyStreakState; cash: number; xp: number; streak: number } | null {
  const today = localDateKey(now);
  let streak = 1;
  if (state.lastClaimDate) {
    const gap = daysBetween(state.lastClaimDate, today);
    if (gap <= 0) return null;
    streak = gap === 1
      ? Math.min(1_000_000, (Number.isFinite(state.streak) ? Math.max(0, Math.floor(state.streak)) : 0) + 1)
      : 1;
  }
  const reward = dailyBonusFor(streak);
  return {
    state: {
      lastClaimDate: today,
      streak,
      best: Math.min(1_000_000, Math.max(Number.isFinite(state.best) ? state.best : 0, streak)),
    },
    cash: reward.cash,
    xp: reward.xp,
    streak,
  };
}

// ---------------- Big sales ----------------

export const BIG_SALE_TIERS: Array<{ min: number; label: string }> = [
  { min: 250, label: 'BIG SALE' },
  { min: 1000, label: 'HUGE HAUL' },
  { min: 2500, label: 'MONSTER LOAD' },
];

/** 0 = ordinary sale, 1..3 = celebration tier. */
export function bigSaleTier(payout: number): 0 | 1 | 2 | 3 {
  if (!Number.isFinite(payout)) return 0;
  let t = 0;
  BIG_SALE_TIERS.forEach((x, i) => {
    if (payout >= x.min) t = i + 1;
  });
  return t as 0 | 1 | 2 | 3;
}
