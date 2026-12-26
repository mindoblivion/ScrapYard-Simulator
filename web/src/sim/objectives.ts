/**
 * The objective spine: a linear chain of "what do I do next" milestones.
 *
 * Simulator games live or die on a clear next step. Daily jobs (progression.ts)
 * are repeatable and rotate every day; achievements are passive trophies. This
 * module is the third leg: a hand-authored, ordered campaign that always has
 * exactly one active target, so a new player is never staring at a silent yard
 * wondering what to do.
 *
 * Design notes:
 *  - Objectives are *cumulative metric goals* (metric >= goal). Most metrics
 *    in ProgressMetrics are monotonic for a given save, so completion needs no
 *    baseline bookkeeping — the same pure snapshot that drives jobs and
 *    achievements drives this too. Exception: `cash` (obj_cash_25k, goal
 *    $10,000 despite the id) reads current cash and can fall; it pays on the
 *    first ~1s sync where cash is at/above goal, and later objectives may
 *    pay before earlier ones if their goals are met first.
 *  - The only thing persisted is which objectives have already *paid out*
 *    (`claimedObjectives`), so reloading can never double-pay a reward.
 *  - Adding an objective or a whole chapter is a pure data change: append to
 *    OBJECTIVES, never reorder, and normalize drops unknown ids from saves.
 */
import type { MetricKey, ProgressMetrics } from './progression';

/** Metrics backed by lifetime counters kept across prestige. Objectives on
 * these must stay claimed after retiring or they instantly re-pay. */
export const LIFETIME_OBJECTIVE_METRICS: ReadonlySet<MetricKey> = new Set([
  'lotsBought', 'carsBought', 'partsPulled', 'millContractsDone', 'dailyJobsDone',
  'copperKgSold', 'aluminumKgSold', 'ferrousKgSold',
]);

export interface ObjectiveDef {
  id: string;
  /** Chapter this objective belongs to; used to draw the spine grouping. */
  chapter: number;
  chapterTitle: string;
  title: string;
  description: string;
  metric: MetricKey;
  goal: number;
  rewardCash: number;
  rewardXp: number;
}

/** Claimed objective, stamped with the in-game day it paid out (0 = legacy). */
export interface ClaimedObjective {
  id: string;
  day: number;
}

/**
 * The campaign, in order. Ranked so the first handful teach every core verb
 * (sell, buy, strip, bale, pull a car apart) before the machines that need a
 * bit of capital (crusher, foundry) come online.
 */
export const OBJECTIVES: ObjectiveDef[] = [
  // ── Chapter 1: Open for Business ─────────────────────────────────────
  {
    id: 'obj_first_sale',
    chapter: 1,
    chapterTitle: 'Open for Business',
    title: 'Make your first sale',
    description: 'Carry scrap onto the platform scale and sell it.',
    metric: 'salesCount',
    goal: 1,
    rewardCash: 50,
    rewardXp: 30,
  },
  {
    id: 'obj_sell_40',
    chapter: 1,
    chapterTitle: 'Open for Business',
    title: 'Sell 40 kg of metal',
    description: 'Keep the scale moving — every kilogram counts.',
    metric: 'kgSold',
    goal: 40,
    rewardCash: 60,
    rewardXp: 35,
  },
  {
    id: 'obj_first_lot',
    chapter: 1,
    chapterTitle: 'Open for Business',
    title: 'Buy your first customer lot',
    description: 'Ring the gate bell and haggle a delivery in.',
    metric: 'lotsBought',
    goal: 1,
    rewardCash: 80,
    rewardXp: 40,
  },
  {
    id: 'obj_sales_3',
    chapter: 1,
    chapterTitle: 'Open for Business',
    title: 'Complete 3 scale sales',
    description: 'A steady scale is the heartbeat of the yard.',
    metric: 'salesCount',
    goal: 3,
    rewardCash: 100,
    rewardXp: 45,
  },

  // ── Chapter 2: Learn the Machines ────────────────────────────────────
  {
    id: 'obj_strip_4',
    chapter: 2,
    chapterTitle: 'Learn the Machines',
    title: 'Strip 4 kg of wire',
    description: 'Clean copper sells for far more than insulated wire.',
    metric: 'wireStrippedKg',
    goal: 4,
    rewardCash: 120,
    rewardXp: 55,
  },
  {
    id: 'obj_first_bale',
    chapter: 2,
    chapterTitle: 'Learn the Machines',
    title: 'Press your first bale',
    description: 'Load aluminum cans into the HB-40 and squeeze.',
    metric: 'balesMade',
    goal: 1,
    rewardCash: 140,
    rewardXp: 60,
  },
  {
    id: 'obj_first_car',
    chapter: 2,
    chapterTitle: 'Learn the Machines',
    title: 'Buy a salvage car',
    description: 'Answer the tow call and bring a shell into the yard.',
    metric: 'carsBought',
    goal: 1,
    rewardCash: 160,
    rewardXp: 65,
  },
  {
    id: 'obj_parts_2',
    chapter: 2,
    chapterTitle: 'Learn the Machines',
    title: 'Pull 2 parts from a car',
    description: 'Catalytic converters, batteries and alternators hide real value.',
    metric: 'partsPulled',
    goal: 2,
    rewardCash: 180,
    rewardXp: 70,
  },

  // ── Chapter 3: Work the Yard ─────────────────────────────────────────
  {
    id: 'obj_kg_500',
    chapter: 3,
    chapterTitle: 'Work the Yard',
    title: 'Sell 500 kg total',
    description: 'Half a tonne through the scale.',
    metric: 'kgSold',
    goal: 500,
    rewardCash: 240,
    rewardXp: 90,
  },
  {
    id: 'obj_sales_12',
    chapter: 3,
    chapterTitle: 'Work the Yard',
    title: 'Complete 12 sales',
    description: 'Build a reputation with the mills.',
    metric: 'salesCount',
    goal: 12,
    rewardCash: 260,
    rewardXp: 100,
  },
  {
    id: 'obj_bales_5',
    chapter: 3,
    chapterTitle: 'Work the Yard',
    title: 'Produce 5 bales',
    description: 'Dense bales fetch a premium per kilogram.',
    metric: 'balesMade',
    goal: 5,
    rewardCash: 280,
    rewardXp: 110,
  },
  {
    id: 'obj_level_5',
    chapter: 3,
    chapterTitle: 'Work the Yard',
    title: 'Reach career level 5',
    description: 'Promotion to Yard Apprentice.',
    metric: 'careerLevel',
    goal: 5,
    rewardCash: 320,
    rewardXp: 120,
  },

  // ── Chapter 4: Heavy Metal ───────────────────────────────────────────
  {
    id: 'obj_first_crush',
    chapter: 4,
    chapterTitle: 'Heavy Metal',
    title: 'Crush your first shell',
    description: 'Strip a car down, then flatten the shell in the SC-120.',
    metric: 'shellsCrushed',
    goal: 1,
    rewardCash: 380,
    rewardXp: 130,
  },
  {
    id: 'obj_first_pour',
    chapter: 4,
    chapterTitle: 'Heavy Metal',
    title: 'Pour your first foundry batch',
    description: 'Melt scrap into ingots worth far more than the sum of their parts.',
    metric: 'foundryBatches',
    goal: 1,
    rewardCash: 440,
    rewardXp: 150,
  },
  {
    id: 'obj_mill_2',
    chapter: 4,
    chapterTitle: 'Heavy Metal',
    title: 'Fulfil 2 mill contracts',
    description: 'Meet a buyer\u2019s tonnage for a fat bonus.',
    metric: 'millContractsDone',
    goal: 2,
    rewardCash: 500,
    rewardXp: 160,
  },
  {
    id: 'obj_level_11',
    chapter: 4,
    chapterTitle: 'Heavy Metal',
    title: 'Reach career level 11',
    description: 'Promotion to Salvage Operator.',
    metric: 'careerLevel',
    goal: 11,
    rewardCash: 600,
    rewardXp: 180,
  },

  // ── Chapter 5: Industrial Scale ──────────────────────────────────────
  {
    id: 'obj_kg_5000',
    chapter: 5,
    chapterTitle: 'Industrial Scale',
    title: 'Sell 5 tonnes total',
    description: 'The yard is a real operation now.',
    metric: 'kgSold',
    goal: 5000,
    rewardCash: 800,
    rewardXp: 220,
  },
  {
    id: 'obj_mill_8',
    chapter: 5,
    chapterTitle: 'Industrial Scale',
    title: 'Fulfil 8 mill contracts',
    description: 'The mills take your call first.',
    metric: 'millContractsDone',
    goal: 8,
    rewardCash: 900,
    rewardXp: 240,
  },
  {
    id: 'obj_pours_6',
    chapter: 5,
    chapterTitle: 'Industrial Scale',
    title: 'Pour 6 foundry batches',
    description: 'A roaring foundry prints money.',
    metric: 'foundryBatches',
    goal: 6,
    rewardCash: 1000,
    rewardXp: 260,
  },
  {
    id: 'obj_level_20',
    chapter: 5,
    chapterTitle: 'Industrial Scale',
    title: 'Reach career level 20',
    description: 'Promotion to Yard Foreman.',
    metric: 'careerLevel',
    goal: 20,
    rewardCash: 1200,
    rewardXp: 300,
  },

  // ── Chapter 6: Scrap Baron ───────────────────────────────────────────
  {
    id: 'obj_upgrades_12',
    chapter: 6,
    chapterTitle: 'Scrap Baron',
    title: 'Install 12 machine upgrades',
    description: 'Tool the whole yard up.',
    metric: 'upgradeLevels',
    goal: 12,
    rewardCash: 1500,
    rewardXp: 340,
  },
  {
    id: 'obj_cash_25k',
    chapter: 6,
    chapterTitle: 'Scrap Baron',
    title: 'Hold $10,000',
    description: 'Real capital in the bank.',
    metric: 'cash',
    goal: 10000,
    rewardCash: 1800,
    rewardXp: 380,
  },
  {
    id: 'obj_kg_20000',
    chapter: 6,
    chapterTitle: 'Scrap Baron',
    title: 'Sell 20 tonnes total',
    description: 'You move serious tonnage now.',
    metric: 'kgSold',
    goal: 20000,
    rewardCash: 2200,
    rewardXp: 420,
  },
  {
    id: 'obj_level_32',
    chapter: 6,
    chapterTitle: 'Scrap Baron',
    title: 'Reach career level 32',
    description: 'Promotion to Recycling Specialist.',
    metric: 'careerLevel',
    goal: 32,
    rewardCash: 2600,
    rewardXp: 480,
  },
];

const byId = new Map(OBJECTIVES.map((o) => [o.id, o]));

/** 0..1 progress toward the goal (cumulative metrics, so this is monotonic). */
export function objectiveProgress(def: ObjectiveDef, metrics: ProgressMetrics): number {
  const have = metrics[def.metric] ?? 0;
  if (def.goal <= 0) return 1;
  if (!Number.isFinite(have) || have <= 0) return 0;
  return Math.max(0, Math.min(1, have / def.goal));
}

/** True once the metric has reached the goal. */
export function isObjectiveDone(def: ObjectiveDef, metrics: ProgressMetrics): boolean {
  const have = metrics[def.metric] ?? 0;
  return Number.isFinite(have) && have >= def.goal;
}

export interface ObjectiveView {
  def: ObjectiveDef;
  progress: number;
  /** Current metric value (uncapped), so the UI can print "25 / 40 kg"
   *  instead of a bare percentage the player cannot act on. */
  have: number;
  done: boolean;
  claimed: boolean;
}

/**
 * "have / goal" label for an objective, in the unit the player thinks in.
 * Weight metrics go through the caller's formatter so the lb setting is
 * honoured; cash prints as dollars; career level as "Lv n / m". Pure:
 * the formatter is injected, so this stays unit-testable without the UI.
 */
export function objectiveAmountLabel(
  def: ObjectiveDef,
  have: number,
  fmtWeight: (kg: number, digits: number) => string
): string {
  const safe = Number.isFinite(have) ? Math.max(0, have) : 0;
  if (def.metric === 'kgSold' || def.metric === 'wireStrippedKg') {
    const digits = def.goal < 10 ? 1 : 0;
    return `${fmtWeight(safe, digits)} / ${fmtWeight(def.goal, digits)}`;
  }
  if (def.metric === 'cash') {
    const money = (n: number) => `$${Math.floor(n).toLocaleString('en-US')}`;
    return `${money(safe)} / ${money(def.goal)}`;
  }
  if (def.metric === 'careerLevel') return `Lv ${Math.floor(safe)} / ${def.goal}`;
  return `${Math.floor(safe)} / ${def.goal}`;
}

/**
 * The single objective the player should be working on: the first one in the
 * chain that is not yet claimed. Null once the whole campaign is finished.
 */
export function getActiveObjective(
  metrics: ProgressMetrics,
  claimedIds: readonly string[]
): ObjectiveView | null {
  const claimed = new Set(claimedIds);
  for (const def of OBJECTIVES) {
    if (claimed.has(def.id)) continue;
    return {
      def,
      progress: objectiveProgress(def, metrics),
      have: metrics[def.metric] ?? 0,
      done: isObjectiveDone(def, metrics),
      claimed: false,
    };
  }
  return null;
}

/** Every objective, annotated, for the full campaign screen. */
export function getObjectiveChain(
  metrics: ProgressMetrics,
  claimedIds: readonly string[]
): ObjectiveView[] {
  const claimed = new Set(claimedIds);
  return OBJECTIVES.map((def) => ({
    def,
    progress: objectiveProgress(def, metrics),
    have: metrics[def.metric] ?? 0,
    done: isObjectiveDone(def, metrics),
    claimed: claimed.has(def.id),
  }));
}

export interface ObjectiveSyncResult {
  /** Newly claimed objectives (goal already met but reward not yet paid). */
  newlyClaimed: ObjectiveDef[];
  cashReward: number;
  xpReward: number;
  /** All claimed ids after this pass (existing + newly claimed). */
  claimed: ClaimedObjective[];
  changed: boolean;
}

/**
 * One pass of "pay any objective whose goal is now met and that has not paid".
 * Pure: returns the new claimed list and the totals to award. The store calls
 * this from the same ~1/s sync that drives daily jobs and achievements.
 */
export function syncObjectives(
  metrics: ProgressMetrics,
  claimed: readonly ClaimedObjective[]
): ObjectiveSyncResult {
  const have = new Set(claimed.map((c) => c.id));
  const newlyClaimed: ObjectiveDef[] = [];
  let cashReward = 0;
  let xpReward = 0;
  for (const def of OBJECTIVES) {
    if (have.has(def.id)) continue;
    if (!isObjectiveDone(def, metrics)) continue;
    newlyClaimed.push(def);
    cashReward += def.rewardCash;
    xpReward += def.rewardXp;
  }
  if (newlyClaimed.length === 0) {
    return { newlyClaimed, cashReward: 0, xpReward: 0, claimed: [...claimed], changed: false };
  }
  const next: ClaimedObjective[] = [
    ...claimed,
    ...newlyClaimed.map((d) => ({ id: d.id, day: metrics.dayNumber })),
  ];
  return { newlyClaimed, cashReward, xpReward, claimed: next, changed: true };
}

/**
 * Normalize a claimed list from a save: keep only known ids, de-duplicate, and
 * coerce the day to a finite number. Unknown ids (an objective removed in a
 * later build) are dropped so the counter can never show a phantom.
 */
export function normalizeClaimedObjectives(raw: unknown): ClaimedObjective[] {
  if (!Array.isArray(raw)) return [];
  const out: ClaimedObjective[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as { id?: unknown; day?: unknown };
    if (typeof e.id !== 'string' || !byId.has(e.id) || seen.has(e.id)) continue;
    const day = typeof e.day === 'number' && Number.isFinite(e.day)
      ? Math.max(0, Math.min(1_000_000, Math.floor(e.day)))
      : 0;
    seen.add(e.id);
    out.push({ id: e.id, day });
  }
  return out;
}

/** The objective after the active one (the banner's "Then:" line), or null. */
export function getNextObjective(
  metrics: ProgressMetrics,
  claimedIds: readonly string[]
): ObjectiveView | null {
  const claimed = new Set(claimedIds);
  let seenActive = false;
  for (const def of OBJECTIVES) {
    if (claimed.has(def.id)) continue;
    if (!seenActive) {
      seenActive = true;
      continue;
    }
    return {
      def,
      progress: objectiveProgress(def, metrics),
      have: metrics[def.metric] ?? 0,
      done: isObjectiveDone(def, metrics),
      claimed: false,
    };
  }
  return null;
}

/**
 * One clear direction at a time (Lane E, Dec 26).
 *
 * Two systems already tell the player what to do: the first-shift guide
 * (simulatorSystems.computeShiftChecklist, 11 teaching steps with waypoints)
 * and this objective campaign. Shown side by side they can point at different
 * things, which reads as no direction at all. The goal banner resolves them
 * into a single aim + next step, in priority order, reusing both systems —
 * no new state, nothing extra persisted:
 *   1. first-shift: guide unfinished -> aim/next are the guide step + hint.
 *   2. campaign:    guide done -> aim/next are the active objective + its
 *                   plain-language description, "then" is the next objective.
 *   3. complete:    campaign banked -> aim is the Legacy (prestige) chase.
 * The banner is always visible on the HUD, even if the guide card is
 * dismissed or hints are off, so the player is never without a next step.
 */
export type GoalBannerPhase = 'first-shift' | 'campaign' | 'complete';

/** Structural slice of a guide step, so objectives.ts needs no import cycle. */
export interface GoalBannerGuideStep {
  label: string;
  hintTouch: string;
  hintKeys: string;
}

export interface GoalBanner {
  phase: GoalBannerPhase;
  /** Current aim, in plain words (guide step, objective title, or complete). */
  aim: string;
  /** The one concrete next step toward the aim (hint or description). */
  nextStepTouch: string;
  nextStepKeys: string;
  /** What comes after the aim, or null at the end of the chain. */
  thenTitle: string | null;
  active: ObjectiveView | null;
  next: ObjectiveView | null;
}

/** Plain-language endgame aim, shown once the campaign is banked. */
export const CAMPAIGN_COMPLETE_NEXT =
  'Earn shift stars, then retire the yard in the Office for a permanent Legacy bonus.';

export function getGoalBanner(params: {
  metrics: ProgressMetrics;
  claimedIds: readonly string[];
  /** Active first-shift guide step, or null once the guide is finished. */
  guideStep: GoalBannerGuideStep | null;
  /** Label of the guide step after the active one, if any. */
  guideThenLabel?: string | null;
}): GoalBanner {
  const active = getActiveObjective(params.metrics, params.claimedIds);
  const next = getNextObjective(params.metrics, params.claimedIds);
  if (params.guideStep) {
    return {
      phase: 'first-shift',
      aim: params.guideStep.label,
      nextStepTouch: params.guideStep.hintTouch,
      nextStepKeys: params.guideStep.hintKeys,
      thenTitle: params.guideThenLabel ?? active?.def.title ?? null,
      active,
      next,
    };
  }
  if (active) {
    return {
      phase: 'campaign',
      aim: active.def.title,
      nextStepTouch: active.def.description,
      nextStepKeys: active.def.description,
      thenTitle: next?.def.title ?? null,
      active,
      next,
    };
  }
  return {
    phase: 'complete',
    aim: 'Campaign complete',
    nextStepTouch: CAMPAIGN_COMPLETE_NEXT,
    nextStepKeys: CAMPAIGN_COMPLETE_NEXT,
    thenTitle: null,
    active: null,
    next: null,
  };
}
