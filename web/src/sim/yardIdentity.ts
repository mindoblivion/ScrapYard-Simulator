/**
 * Name Your Yard (Wave A identity): the player names their yard once and
 * can rename it any time in the Yard Office. The name is local-only flavor:
 * it renders on the gate sign, the title-screen slot, and the End-of-Day
 * report, with the earned Yard Rank title as its suffix. It never touches
 * prices, payouts, or the Yard Owner Pass.
 *
 * Pure module: normalization is shared by the store, the save sanitizer,
 * and the slot summary so a hand-edited/imported save is clamped the same
 * way typed input is.
 */

/** Longest yard name kept (sign + slot legibility on a phone). */
export const YARD_NAME_MAX = 28;

/**
 * Clean a raw yard name: collapse whitespace, drop control/markup
 * characters, keep letters (incl. Spanish), digits, and plain name
 * punctuation. Anything unusable becomes '' (unnamed yard).
 */
export function normalizeYardName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/[^\p{L}\p{N} '&.\-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-'.& ]+|[-'& ]+$/g, '')
    .slice(0, YARD_NAME_MAX)
    .trim();
  // A name of pure punctuation/digits reads as junk on the sign.
  return /\p{L}/u.test(cleaned) ? cleaned : '';
}

/** Display name for an unnamed yard (callers localize where they can). */
export const UNNAMED_YARD = 'Scrap Yard';

export function yardDisplayName(yardName: string | null | undefined): string {
  return normalizeYardName(yardName) || UNNAMED_YARD;
}

/**
 * Two lines for the gate sign: the yard's name over its earned rank.
 * Uppercase for painted-sign legibility; the rank line is dropped when
 * it would just repeat the name.
 */
export function yardSignLines(
  yardName: string | null | undefined,
  rankTitle: string | null | undefined
): { title: string; subtitle: string } {
  const title = yardDisplayName(yardName).toUpperCase();
  const rank = typeof rankTitle === 'string' ? rankTitle.trim().toUpperCase() : '';
  return { title, subtitle: rank && rank !== title ? rank : '' };
}
