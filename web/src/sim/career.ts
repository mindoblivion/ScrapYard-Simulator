/**
 * Career progression for a working scrapyard.
 *
 * Every system in the sim already awards XP (sales, contracts, stripping,
 * baling, dismantling, crushing, smelting, guide milestones) but until now
 * that XP was a dead number — it accumulated and did nothing. This module
 * turns it into a visible career ladder.
 *
 * Design notes:
 *  - Rank is a *pure function* of total XP. Nothing new is persisted, so old
 *    saves keep working and there is no migration to maintain.
 *  - The ladder is deliberately slow enough to feel earned across many shifts
 *    but fast enough that a first promotion arrives inside the first day.
 *  - Each level grants a small, capped payout bonus at the scale so the career
 *    feeds back into the economy rather than being cosmetic-only.
 */

export interface CareerRank {
  id: string;
  title: string;
  /** First level at which this rank is held. */
  minLevel: number;
  /** One-line flavour shown under the rank title. */
  blurb: string;
  /** Emoji-free short badge glyph (may be multi-character, e.g. II–VI, ★) used by the HUD chip. */
  glyph: string;
}

/**
 * Rank ladder. Ordered by ascending `minLevel`; the last entry is the ceiling
 * rank and is held forever once reached.
 */
export const CAREER_RANKS: CareerRank[] = [
  {
    id: 'scrap_hand',
    title: 'Scrap Hand',
    minLevel: 1,
    blurb: 'Day-one grunt work. Learn the yard.',
    glyph: 'I',
  },
  {
    id: 'yard_apprentice',
    title: 'Yard Apprentice',
    minLevel: 5,
    blurb: 'You know your copper from your brass.',
    glyph: 'II',
  },
  {
    id: 'salvage_operator',
    title: 'Salvage Operator',
    minLevel: 11,
    blurb: 'Runs the machines without being told.',
    glyph: 'III',
  },
  {
    id: 'yard_foreman',
    title: 'Yard Foreman',
    minLevel: 20,
    blurb: 'Calls the shots on the apron.',
    glyph: 'IV',
  },
  {
    id: 'recycling_specialist',
    title: 'Recycling Specialist',
    minLevel: 32,
    blurb: 'Turns scrap into pure margin.',
    glyph: 'V',
  },
  {
    id: 'scrap_baron',
    title: 'Scrap Baron',
    minLevel: 48,
    blurb: 'The mills take your call first.',
    glyph: 'VI',
  },
  {
    id: 'industrial_magnate',
    title: 'Industrial Magnate',
    minLevel: 70,
    blurb: 'You own the whole metal chain.',
    glyph: '★',
  },
];

/** Per-level payout bonus at the scale, and the hard cap. */
export const CAREER_BONUS_PER_LEVEL = 0.006; // +0.6% per level
export const CAREER_BONUS_CAP = 0.24; // +24% maximum

/**
 * XP required to advance *from* `level` to `level + 1`.
 * The curve steps up each level so early promotions feel quick and later
 * ones feel like a real milestone.
 */
export function xpForLevel(level: number): number {
  if (!Number.isFinite(level) || level < 1) return 0;
  level = Math.min(500, Math.floor(level));
  // Balance pass (v1.0): 70 XP per level step (was 85) so the first ten shifts
  // of an average player land a level roughly every 1-2 shifts.
  return 100 + (level - 1) * 70;
}

export interface CareerProgress {
  /** Current career level (starts at 1). */
  level: number;
  /** XP earned since the current level began. */
  xpIntoLevel: number;
  /** XP the current level requires in total. */
  xpForLevel: number;
  /** Remaining XP to the next level. */
  xpToNextLevel: number;
  /** 0..1 fraction toward the next level. */
  levelProgressPct: number;
  /** Index into CAREER_RANKS. */
  rankIndex: number;
  rank: CareerRank;
  /** The next rank, or null at the ceiling. */
  nextRank: CareerRank | null;
  /** Levels still required to reach `nextRank` (0 when at ceiling). */
  levelsToNextRank: number;
  /** Payout multiplier bonus at the scale, e.g. 0.12 = +12%. */
  payoutBonusPct: number;
}

/**
 * Resolve the full career state from a lifetime XP total. Pure and cheap, so
 * it is safe to call inside render/selectors.
 */
export function getCareerProgress(totalXp: number): CareerProgress {
  // Cap at the save sanitizer's XP ceiling so Infinity/huge totals cannot
  // leave xpIntoLevel non-finite after the level walk stops at 500.
  const safeXp = Number.isFinite(totalXp)
    ? Math.max(0, Math.min(1e9, Math.floor(totalXp)))
    : 0;

  // Walk the level curve. Guard against pathological inputs with a hard stop.
  let level = 1;
  let remaining = safeXp;
  let span = xpForLevel(1);
  // 500 is far beyond any realistic lifetime; prevents an unbounded loop if
  // a corrupt save carries an absurd XP value.
  while (remaining >= span && level < 500) {
    remaining -= span;
    level += 1;
    span = xpForLevel(level);
  }

  const xpIntoLevel = remaining;
  const xpToNextLevel = Math.max(0, span - remaining);
  const levelProgressPct = span > 0 ? Math.min(1, xpIntoLevel / span) : 0;

  // Highest rank whose minLevel we satisfy.
  let rankIndex = 0;
  for (let i = 0; i < CAREER_RANKS.length; i += 1) {
    if (level >= CAREER_RANKS[i].minLevel) rankIndex = i;
    else break;
  }
  const rank = CAREER_RANKS[rankIndex];
  const nextRank = CAREER_RANKS[rankIndex + 1] ?? null;
  const levelsToNextRank = nextRank
    ? Math.max(0, nextRank.minLevel - level)
    : 0;

  const payoutBonusPct = Math.min(
    CAREER_BONUS_CAP,
    (level - 1) * CAREER_BONUS_PER_LEVEL
  );

  return {
    level,
    xpIntoLevel,
    xpForLevel: span,
    xpToNextLevel,
    levelProgressPct,
    rankIndex,
    rank,
    nextRank,
    levelsToNextRank,
    payoutBonusPct,
  };
}

/**
 * Detects a promotion between two XP totals so callers can fire a rank-up
 * moment. Returns the new progress plus a flag describing what changed.
 */
export function detectPromotion(
  xpBefore: number,
  xpAfter: number
): {
  leveledUp: boolean;
  rankedUp: boolean;
  progress: CareerProgress;
} {
  const before = getCareerProgress(xpBefore);
  const after = getCareerProgress(xpAfter);
  return {
    leveledUp: after.level > before.level,
    rankedUp: after.rankIndex > before.rankIndex,
    progress: after,
  };
}

/** Total XP needed to reach a given level from zero (useful for tests/UI). */
export function xpToReachLevel(level: number): number {
  const cap = Number.isFinite(level) ? Math.max(1, Math.min(501, Math.floor(level))) : 1;
  let total = 0;
  for (let l = 1; l < cap; l += 1) total += xpForLevel(l);
  return total;
}
