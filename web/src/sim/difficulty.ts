/**
 * Per-yard difficulty tiers: chosen once when a fresh yard is started, locked
 * for that yard (kept across prestige), and printed wherever a number it
 * changes is shown. Difficulty lives on the save, NOT in device settings:
 * settings are device-wide and win over saves on load, so a settings tier
 * would silently re-price both slots and let a player farm one tier's payout
 * and flip to another's XP. Old saves (no field) load as Standard, which is
 * exactly today's balance.
 *
 * Printed multipliers (payout / costs / XP):
 *   Relaxed   x1.20 / x0.85 / x1.10
 *   Standard  x1.00 / x1.00 / x1.00
 *   Hard      x0.90 / x1.20 / x1.30
 *   Baron     x0.80 / x1.40 / x1.60
 *
 * Payout applies sale-side only (the scale payout line in sellScaleLoad, plus
 * reward-bundle cash) — never to item resale value, which feeds customer
 * ask/floor prices and would cancel the tier out. Starting cash is $1,200 on
 * every tier; there is no hidden fourth multiplier.
 *
 * Costs means the printed list in DIFFICULTY_COSTS_INCLUDED. Negotiated
 * prices (customer lots, salvage cars), the bulk auction lot, estate crates, loan
 * principal/interest/repayment and the fluid-spill cleanup fine are excluded
 * and say so in the picker copy. Bell charges (upkeep/wage) still clamp at
 * $0 cash, so cost pressure forgives when broke — same as Standard.
 *
 * Pure (no store, no scene) so the table and rounding are unit-tested.
 */

export type DifficultyId = 'relaxed' | 'standard' | 'hard' | 'baron';

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  blurb: string;
  payoutMult: number;
  costMult: number;
  xpMult: number;
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: 'relaxed',
    name: 'Relaxed',
    blurb: 'Learn the yard. Sales and rewards pay more, yard costs run cheaper.',
    payoutMult: 1.2,
    costMult: 0.85,
    xpMult: 1.1,
  },
  {
    id: 'standard',
    name: 'Standard',
    blurb: 'The yard as balanced. Every price exactly as printed.',
    payoutMult: 1,
    costMult: 1,
    xpMult: 1,
  },
  {
    id: 'hard',
    name: 'Hard',
    blurb: 'Thin margins, faster career. Negotiate well or process for value.',
    payoutMult: 0.9,
    costMult: 1.2,
    xpMult: 1.3,
  },
  {
    id: 'baron',
    name: 'Baron',
    blurb: 'Never buy at ask. The tightest margins, the fastest career.',
    payoutMult: 0.8,
    costMult: 1.4,
    xpMult: 1.6,
  },
];

export const DEFAULT_DIFFICULTY: DifficultyId = 'standard';

/** What the cost multiplier covers — printed in the picker and Settings. */
export const DIFFICULTY_COSTS_INCLUDED =
  'upgrades, specialisation, crew hire & wage, maintenance, contract broker fee, shift upkeep, machine service, power/fuel and dismantling/disposal fees';
/** What it deliberately does not cover — also printed. */
export const DIFFICULTY_COSTS_EXCLUDED =
  'negotiated seller and car prices, the auction lot, estate crates, loan payments and spill fines';

export function difficultyDef(id: string | null | undefined): DifficultyDef {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

/** Unknown/absent (old saves, hand edits) -> Standard. */
export function normalizeDifficulty(raw: unknown): DifficultyId {
  return typeof raw === 'string' && DIFFICULTIES.some((d) => d.id === raw)
    ? (raw as DifficultyId)
    : DEFAULT_DIFFICULTY;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Corrupt-ledger ceilings (same order as the save sanitizer's cash/XP caps):
 *  a finite-but-absurd amount must not overflow to Infinity when multiplied. */
const MAX_MONEY = 1e12;
const MAX_XP = 1e9;

/** Reward-bundle cash at this tier (objectives, jobs, guide, quota, rank,
 *  challenge, daily bonus). Sale payout uses difficultyPayoutBonus instead so
 *  it stays a named additive line next to career/legacy. */
export function applyPayout(amount: number, id: DifficultyId): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.min(MAX_MONEY, round2(Math.min(amount, MAX_MONEY) * difficultyDef(id).payoutMult));
}

/** Additive sale-side line: basePayout x (payoutMult - 1). Negative on
 *  Hard/Baron. Unrounded like the career/legacy lines; the sale total rounds. */
export function difficultyPayoutBonus(basePayout: number, id: DifficultyId): number {
  if (!Number.isFinite(basePayout) || basePayout <= 0) return 0;
  return Math.max(-MAX_MONEY, Math.min(MAX_MONEY, basePayout * (difficultyDef(id).payoutMult - 1)));
}

/** A yard cost at this tier, rounded to cents. A real cost never rounds to $0. */
export function applyCost(amount: number, id: DifficultyId): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.max(0.01, Math.min(MAX_MONEY, round2(Math.min(amount, MAX_MONEY) * difficultyDef(id).costMult)));
}

/** XP at this tier: every XP award in the game goes through here.
 *  Rounds, and a positive award never rounds below 1. */
export function awardXp(base: number, id: DifficultyId): number {
  if (!Number.isFinite(base) || base <= 0) return 0;
  return Math.max(1, Math.min(MAX_XP, Math.round(Math.min(base, MAX_XP) * difficultyDef(id).xpMult)));
}

/** Printed multiplier, e.g. "x1.20". */
export function formatMult(mult: number): string {
  return `×${(Number.isFinite(mult) ? mult : 1).toFixed(2)}`;
}

/** One printed line naming all three multipliers for a tier. */
export function difficultyLine(id: DifficultyId): string {
  const d = difficultyDef(id);
  return `Payout ${formatMult(d.payoutMult)} · Costs ${formatMult(d.costMult)} · XP ${formatMult(d.xpMult)}`;
}
