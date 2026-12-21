/**
 * Yard expansions: the Yard Rank ladder (yardRank.ts) says the yard grows from
 * a "fence, a scale and a dream" to a "Scrap Empire", but the ranks only paid
 * cash and reputation. Each rank above Backlot now unlocks one physical
 * improvement in the yard, and every improvement does something:
 *
 *   Neighborhood  paved apron   cleaner loads pay a little more at the scale
 *   Licensed      bin rack      the sorting conveyor runs faster
 *   County        gate canopy   mill buyers pay a better contract bonus
 *   Regional      rail spur     bigger mill contracts
 *   Mill Partner  weighbridge   certified weights pay more
 *   Empire        empire sign   a bit of everything
 *
 * Pure (no store, no scene) so the effects are unit-testable and safe to read
 * inside render. The scene side (YardExpansionProps.tsx) renders one prop per
 * unlocked expansion from the same table.
 */
import { YARD_RANKS } from './yardRank';

export type YardPropId =
  | 'paved_apron'
  | 'bin_rack'
  | 'gate_canopy'
  | 'rail_spur'
  | 'weighbridge'
  | 'empire_sign';

export interface YardExpansionEffects {
  /** Percent added to every scale payout. */
  scalePct: number;
  /** Percent added to the mill-contract bonus. */
  contractPct: number;
  /** Percent faster auto-sorting. */
  autoSortPct: number;
}

export interface YardExpansionDef {
  /** Yard rank that unlocks it (id from YARD_RANKS). */
  rankId: string;
  rankTitle: string;
  /** Total shift stars needed, copied from the rank for display. */
  stars: number;
  title: string;
  blurb: string;
  prop: YardPropId;
  effects: YardExpansionEffects;
}

const rank = (id: string) => YARD_RANKS.find((r) => r.id === id)!;

export const YARD_EXPANSIONS: YardExpansionDef[] = [
  {
    rankId: 'neighborhood',
    rankTitle: rank('neighborhood').title,
    stars: rank('neighborhood').stars,
    title: 'Paved apron',
    blurb: 'A concrete apron by the scale keeps mud out of the copper.',
    prop: 'paved_apron',
    effects: { scalePct: 4, contractPct: 0, autoSortPct: 0 },
  },
  {
    rankId: 'licensed',
    rankTitle: rank('licensed').title,
    stars: rank('licensed').stars,
    title: 'Bin rack',
    blurb: 'A second sorting rack clears the conveyor faster.',
    prop: 'bin_rack',
    effects: { scalePct: 0, contractPct: 0, autoSortPct: 25 },
  },
  {
    rankId: 'county',
    rankTitle: rank('county').title,
    stars: rank('county').stars,
    title: 'Gate canopy',
    blurb: 'Sellers wait under cover, so the mills take your call.',
    prop: 'gate_canopy',
    effects: { scalePct: 0, contractPct: 5, autoSortPct: 0 },
  },
  {
    rankId: 'regional',
    rankTitle: rank('regional').title,
    stars: rank('regional').stars,
    title: 'Rail spur',
    blurb: 'Bales ship by the carload instead of the truckload.',
    prop: 'rail_spur',
    effects: { scalePct: 0, contractPct: 10, autoSortPct: 0 },
  },
  {
    rankId: 'mill_partner',
    rankTitle: rank('mill_partner').title,
    stars: rank('mill_partner').stars,
    title: 'Weighbridge',
    blurb: 'Certified weights mean no more arguments at the scale.',
    prop: 'weighbridge',
    effects: { scalePct: 6, contractPct: 0, autoSortPct: 0 },
  },
  {
    rankId: 'empire',
    rankTitle: rank('empire').title,
    stars: rank('empire').stars,
    title: 'Empire sign',
    blurb: 'Every truck in the county knows your gate.',
    prop: 'empire_sign',
    effects: { scalePct: 5, contractPct: 5, autoSortPct: 0 },
  },
];

export interface YardExpansionTotals {
  /** Number of expansions unlocked (0..6). */
  stage: number;
  scalePct: number;
  contractPct: number;
  autoSortPct: number;
  /** Props the scene should render, oldest first. */
  props: YardPropId[];
}

/** Cumulative effects for a lifetime shift-star total. */
export function expansionTotals(totalStars: number): YardExpansionTotals {
  const stars = Number.isFinite(totalStars) ? Math.max(0, totalStars) : 0;
  const unlocked = YARD_EXPANSIONS.filter((e) => stars >= e.stars);
  return {
    stage: unlocked.length,
    scalePct: unlocked.reduce((a, e) => a + e.effects.scalePct, 0),
    contractPct: unlocked.reduce((a, e) => a + e.effects.contractPct, 0),
    autoSortPct: unlocked.reduce((a, e) => a + e.effects.autoSortPct, 0),
    props: unlocked.map((e) => e.prop),
  };
}

/** The next expansion the yard is working toward, or null at the top rank. */
export function nextExpansion(totalStars: number): YardExpansionDef | null {
  const stars = Number.isFinite(totalStars) ? Math.max(0, totalStars) : 0;
  return YARD_EXPANSIONS.find((e) => stars < e.stars) ?? null;
}
