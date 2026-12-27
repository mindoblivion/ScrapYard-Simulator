/**
 * Retention layer on top of the career ladder: lifetime stats, three daily
 * jobs per in-game day, and ~20 achievements.
 *
 * Everything here is pure (no store, no audio) so it is unit-testable. The
 * store calls `syncProgression` about once a second; it diffs live metrics
 * against the saved progression and returns what changed plus the rewards to
 * pay. Nothing is retroactive: a save that predates progression is migrated
 * with every already-met achievement marked unlocked *without* a payout.
 */
import type { MetalGradeId } from './materials';
import { KEEPSAKE_BY_ID } from './yardLedger';
import { getCareerProgress } from './career';

/* ------------------------------------------------------------------ */
/* Lifetime counters (things the live state does not keep forever)     */
/* ------------------------------------------------------------------ */

export type MaterialFamily = 'copper' | 'aluminum' | 'ferrous' | 'brass' | 'auto_parts' | 'other';

export interface LifetimeStats {
  kgSoldByFamily: Record<MaterialFamily, number>;
  lotsBought: number;
  carsBought: number;
  partsPulled: number;
  millContractsDone: number;
  dailyJobsDone: number;
  /** Premium Material Handler load cycles (0 for free players). */
  handlerCycles: number;
}

export function createInitialLifetimeStats(): LifetimeStats {
  return {
    kgSoldByFamily: { copper: 0, aluminum: 0, ferrous: 0, brass: 0, auto_parts: 0, other: 0 },
    lotsBought: 0,
    carsBought: 0,
    partsPulled: 0,
    millContractsDone: 0,
    dailyJobsDone: 0,
    handlerCycles: 0,
  };
}

export function normalizeLifetimeStats(raw: unknown): LifetimeStats {
  const base = createInitialLifetimeStats();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<LifetimeStats>;
  const num = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(1e9, v) : 0;
  const fam = (r.kgSoldByFamily ?? {}) as Partial<Record<MaterialFamily, number>>;
  return {
    kgSoldByFamily: {
      copper: num(fam.copper),
      aluminum: num(fam.aluminum),
      ferrous: num(fam.ferrous),
      brass: num(fam.brass),
      auto_parts: num(fam.auto_parts),
      other: num(fam.other),
    },
    lotsBought: num(r.lotsBought),
    carsBought: num(r.carsBought),
    partsPulled: num(r.partsPulled),
    millContractsDone: num(r.millContractsDone),
    dailyJobsDone: num(r.dailyJobsDone),
    handlerCycles: num(r.handlerCycles),
  };
}

export function materialFamily(grade: MetalGradeId): MaterialFamily {
  switch (grade) {
    case 'copper_pipe':
    case 'bare_bright_copper':
    case 'insulated_copper_wire':
    case 'copper_ingot':
      return 'copper';
    case 'aluminum_can':
    case 'aluminum_sheet':
    case 'aluminum_bale':
    case 'aluminum_ingot':
      return 'aluminum';
    case 'ferrous_steel':
    case 'crushed_vehicle_shell':
      return 'ferrous';
    case 'brass_valve':
    case 'copper_radiator':
      return 'brass';
    case 'auto_battery':
    case 'catalytic_converter':
    case 'engine_block':
    case 'transmission_unit':
    case 'alternator_starter':
    case 'wheel_tire':
      return 'auto_parts';
    default:
      return 'other';
  }
}

/** Adds sold items' weight per family. */
export function addSoldKg(
  stats: LifetimeStats,
  sold: Array<{ grade: MetalGradeId; weightKg: number }>
): LifetimeStats {
  const next = { ...stats.kgSoldByFamily };
  for (const s of sold) {
    const f = materialFamily(s.grade);
    const current = Number.isFinite(next[f]) ? Math.max(0, Math.min(1e9, next[f])) : 0;
    const add = Number.isFinite(s.weightKg) ? Math.max(0, Math.min(1e6, s.weightKg)) : 0;
    next[f] = Math.min(1e9, Math.round((current + add) * 10) / 10);
  }
  return { ...stats, kgSoldByFamily: next };
}

export function bumpLifetime(
  stats: LifetimeStats,
  delta: Partial<Omit<LifetimeStats, 'kgSoldByFamily'>>
): LifetimeStats {
  const out = { ...stats };
  for (const [k, v] of Object.entries(delta) as Array<[keyof typeof delta, number]>) {
    const current = Number.isFinite(out[k]) ? Math.max(0, Math.min(1e9, out[k])) : 0;
    const add = Number.isFinite(v) ? Math.max(0, Math.min(1e9, v)) : 0;
    out[k] = Math.min(2e9, current + add);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Metrics: one flat snapshot both daily jobs and achievements read     */
/* ------------------------------------------------------------------ */

export interface ProgressMetrics {
  kgSold: number;
  salesCount: number;
  copperKgSold: number;
  aluminumKgSold: number;
  ferrousKgSold: number;
  wireStrippedKg: number;
  balesMade: number;
  shellsCrushed: number;
  foundryBatches: number;
  lotsBought: number;
  carsBought: number;
  partsPulled: number;
  millContractsDone: number;
  dailyJobsDone: number;
  dayNumber: number;
  cash: number;
  careerLevel: number;
  upgradeLevels: number;
  /** Distinct Yard Ledger keepsakes owned (0..36). Optional only so
   *  pre-Ledger metric literals keep compiling; computeMetrics always sets it. */
  keepsakesFound?: number;
}

export type MetricKey = keyof ProgressMetrics;

export interface MetricsSource {
  totalKgSold: number;
  totalSalesCount: number;
  dayNumber: number;
  cash: number;
  xp: number;
  wireStripper: { totalProcessedKg: number };
  hydraulicBaler: { totalBalesProduced: number };
  vehicleCrusher: { totalShellsCrushed: number };
  foundry: { totalBatchesCompleted: number };
  upgrades: Record<string, number>;
  lifetimeStats: LifetimeStats;
  /** Optional so pre-Ledger callers keep compiling; absent = none found. */
  yardLedger?: { found: Record<string, number> };
  keepsakesFound?: number;
}

export function computeMetrics(s: MetricsSource): ProgressMetrics {
  const l = normalizeLifetimeStats(s.lifetimeStats);
  const m = (v: number | undefined, cap = 1e12) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(cap, v)) : 0;
  return {
    kgSold: m(s.totalKgSold),
    salesCount: m(s.totalSalesCount, 1e9),
    copperKgSold: l.kgSoldByFamily.copper,
    aluminumKgSold: l.kgSoldByFamily.aluminum,
    ferrousKgSold: l.kgSoldByFamily.ferrous,
    wireStrippedKg: m(s.wireStripper?.totalProcessedKg, 1e9),
    balesMade: m(s.hydraulicBaler?.totalBalesProduced, 1e9),
    shellsCrushed: m(s.vehicleCrusher?.totalShellsCrushed, 1e9),
    foundryBatches: m(s.foundry?.totalBatchesCompleted, 1e9),
    lotsBought: l.lotsBought,
    carsBought: l.carsBought,
    partsPulled: l.partsPulled,
    millContractsDone: l.millContractsDone,
    dailyJobsDone: l.dailyJobsDone,
    dayNumber: Math.max(1, Math.floor(m(s.dayNumber, 1_000_000)) || 1),
    cash: m(s.cash),
    careerLevel: getCareerProgress(s.xp ?? 0).level,
    keepsakesFound:
      typeof s.keepsakesFound === 'number' && Number.isFinite(s.keepsakesFound)
        ? Math.max(0, Math.min(36, Math.floor(s.keepsakesFound)))
        : Object.entries(s.yardLedger?.found ?? {}).filter(
            ([id, n]) => KEEPSAKE_BY_ID[id] !== undefined && typeof n === 'number' && n >= 1
          ).length,
    upgradeLevels: Math.min(
      10000,
      Object.values(s.upgrades ?? {}).reduce(
        (a, b) => a + (Number.isFinite(b) ? Math.max(0, Math.min(99, b)) : 0), 0)
    ),
  };
}

/* ------------------------------------------------------------------ */
/* Daily jobs                                                           */
/* ------------------------------------------------------------------ */

export const DAILY_JOBS_PER_DAY = 3;

interface DailyJobTemplate {
  kind: string;
  metric: MetricKey;
  /** Target per difficulty tier (0..3). */
  targets: [number, number, number, number];
  label: (t: number) => string;
  /** Hint shown under the job: where to do it. */
  hint: string;
  /** Career level needed before this job is offered. */
  minLevel: number;
  /** Optional extra unlock: only offered once this metric is > 0 (machine used once). */
  requiresMetric?: MetricKey;
  rewardCash: number;
  rewardXp: number;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const DAILY_JOB_TEMPLATES: DailyJobTemplate[] = [
  {
    kind: 'sell_kg',
    metric: 'kgSold',
    targets: [40, 90, 180, 300],
    label: (t) => `Sell ${t} kg of scrap at the scale`,
    hint: 'Platform scale by the office',
    minLevel: 1,
    rewardCash: 60,
    rewardXp: 40,
  },
  {
    kind: 'copper_kg',
    metric: 'copperKgSold',
    targets: [6, 12, 20, 32],
    label: (t) => `Deliver ${t} kg of copper`,
    hint: 'Copper pipe, bare bright, wire or ingots',
    minLevel: 1,
    rewardCash: 80,
    rewardXp: 45,
  },
  {
    kind: 'aluminum_kg',
    metric: 'aluminumKgSold',
    targets: [8, 16, 30, 50],
    label: (t) => `Sell ${t} kg of aluminum`,
    hint: 'Cans, sheet, bales or ingots',
    minLevel: 1,
    rewardCash: 60,
    rewardXp: 40,
  },
  {
    kind: 'sales',
    metric: 'salesCount',
    targets: [2, 3, 4, 6],
    label: (t) => `Complete ${t} scale ${plural(t, 'sale', 'sales')}`,
    hint: 'Weigh & sell at the platform scale',
    minLevel: 1,
    rewardCash: 50,
    rewardXp: 35,
  },
  {
    kind: 'lots',
    metric: 'lotsBought',
    targets: [1, 1, 2, 3],
    label: (t) => `Buy ${t} customer ${plural(t, 'lot', 'lots')}`,
    hint: 'Ring the gate bell, then make a deal',
    minLevel: 1,
    rewardCash: 70,
    rewardXp: 40,
  },
  {
    kind: 'strip',
    metric: 'wireStrippedKg',
    targets: [4, 8, 14, 22],
    label: (t) => `Strip ${t} kg of insulated wire`,
    hint: 'Wire stripper in the non-ferrous shed',
    minLevel: 1,
    rewardCash: 70,
    rewardXp: 45,
  },
  {
    kind: 'bales',
    metric: 'balesMade',
    targets: [1, 2, 3, 3],
    label: (t) => `Bale ${t} ${plural(t, 'bale', 'bales')}`,
    hint: 'Hydraulic baler HB-40',
    minLevel: 2,
    rewardCash: 90,
    rewardXp: 55,
  },
  {
    kind: 'parts',
    metric: 'partsPulled',
    targets: [2, 3, 5, 7],
    label: (t) => `Pull ${t} parts from salvage cars`,
    hint: 'Dismantling bay',
    minLevel: 4,
    requiresMetric: 'carsBought',
    rewardCash: 110,
    rewardXp: 60,
  },
  {
    kind: 'crush',
    metric: 'shellsCrushed',
    targets: [1, 1, 1, 2],
    label: (t) => `Crush ${t} car ${plural(t, 'shell', 'shells')}`,
    hint: 'Car crusher SC-120',
    minLevel: 6,
    requiresMetric: 'carsBought',
    rewardCash: 140,
    rewardXp: 80,
  },
  {
    kind: 'smelt',
    metric: 'foundryBatches',
    targets: [1, 1, 1, 2],
    label: (t) => `Pour ${t} foundry ${plural(t, 'batch', 'batches')}`,
    hint: 'Foundry F-900 hot zone',
    minLevel: 8,
    rewardCash: 150,
    rewardXp: 90,
  },
];

export interface DailyJob {
  id: string;
  kind: string;
  metric: MetricKey;
  label: string;
  hint: string;
  target: number;
  /** Metric value when the job was issued; progress = metric - baseline. */
  baseline: number;
  rewardCash: number;
  rewardXp: number;
  completed: boolean;
}

export interface DailyJobsState {
  day: number;
  jobs: DailyJob[];
}

export function difficultyTier(careerLevel: number): 0 | 1 | 2 | 3 {
  if (careerLevel >= 30) return 3;
  if (careerLevel >= 15) return 2;
  if (careerLevel >= 6) return 1;
  return 0;
}

/** Small deterministic PRNG so a given day always offers the same jobs. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Jobs any player can finish in a shift with the basic sell / buy loop. */
export const CORE_JOB_KINDS = ['sales', 'lots'];

export function generateDailyJobs(day: number, metrics: ProgressMetrics, salt = 0): DailyJobsState {
  const tier = difficultyTier(metrics.careerLevel);
  const pool = DAILY_JOB_TEMPLATES.filter(
    (t) => metrics.careerLevel >= t.minLevel && (!t.requiresMetric || (metrics[t.requiresMetric] ?? 0) > 0)
  );
  const rnd = mulberry32(day * 7919 + salt * 104729 + 17);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // Day 1 always opens with the most basic job so a brand-new player can finish one.
  // Every later day leads with one core yard job (scale sales or customer lots) as well, so
  // each shift has at least one count-based goal (sales or lots) any player can finish
  // (balance pass: tools/economy_curve.json).
  const core = day === 1 ? ['sales'] : CORE_JOB_KINDS;
  const coreIdx = shuffled.findIndex((t) => core.includes(t.kind));
  if (coreIdx > 0) [shuffled[0], shuffled[coreIdx]] = [shuffled[coreIdx], shuffled[0]];
  const scale = 1 + tier * 0.6;
  const jobs = shuffled.slice(0, DAILY_JOBS_PER_DAY).map((t, i) => {
    const target = t.targets[tier];
    return {
      id: `d${day}_${i}_${t.kind}`,
      kind: t.kind,
      metric: t.metric,
      label: t.label(target),
      hint: t.hint,
      target,
      baseline: metrics[t.metric] ?? 0,
      rewardCash: Math.round(t.rewardCash * scale),
      rewardXp: Math.round(t.rewardXp * scale),
      completed: false,
    };
  });
  return { day, jobs };
}

export const METRIC_KEYS: readonly MetricKey[] = [
  'kgSold', 'salesCount', 'copperKgSold', 'aluminumKgSold', 'ferrousKgSold',
  'wireStrippedKg', 'balesMade', 'shellsCrushed', 'foundryBatches', 'lotsBought',
  'carsBought', 'partsPulled', 'millContractsDone', 'dailyJobsDone', 'dayNumber',
  'cash', 'careerLevel', 'upgradeLevels', 'keepsakesFound',
];

export function dailyJobProgress(job: DailyJob, metrics: ProgressMetrics): number {
  const raw = (metrics[job.metric] ?? 0) - job.baseline;
  if (!Number.isFinite(raw) || !Number.isFinite(job.target)) return 0;
  return Math.max(0, Math.min(job.target, Math.round(raw * 10) / 10));
}

/* ------------------------------------------------------------------ */
/* Achievements                                                         */
/* ------------------------------------------------------------------ */

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: MetricKey;
  goal: number;
  rewardXp: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_sale', title: 'Open for Business', description: 'Make your first sale at the scale.', metric: 'salesCount', goal: 1, rewardXp: 25 },
  { id: 'sales_25', title: 'Regular Trade', description: 'Complete 25 scale sales.', metric: 'salesCount', goal: 25, rewardXp: 80 },
  { id: 'kg_500', title: 'Half a Tonne', description: 'Sell 500 kg of material.', metric: 'kgSold', goal: 500, rewardXp: 60 },
  { id: 'kg_5000', title: 'Heavy Hitter', description: 'Sell 5 tonnes of material.', metric: 'kgSold', goal: 5000, rewardXp: 150 },
  { id: 'copper_100', title: 'Copper Head', description: 'Sell 100 kg of copper.', metric: 'copperKgSold', goal: 100, rewardXp: 90 },
  { id: 'aluminum_200', title: 'Can Collector', description: 'Sell 200 kg of aluminum.', metric: 'aluminumKgSold', goal: 200, rewardXp: 80 },
  { id: 'first_lot', title: 'Deal Maker', description: 'Buy your first customer lot.', metric: 'lotsBought', goal: 1, rewardXp: 30 },
  { id: 'lots_10', title: 'Gate Regular', description: 'Buy 10 customer lots.', metric: 'lotsBought', goal: 10, rewardXp: 90 },
  { id: 'wire_50', title: 'Wire Whisperer', description: 'Strip 50 kg of insulated wire.', metric: 'wireStrippedKg', goal: 50, rewardXp: 90 },
  { id: 'first_bale', title: 'Squeezed', description: 'Produce your first bale.', metric: 'balesMade', goal: 1, rewardXp: 35 },
  { id: 'bales_10', title: 'Bale Stacker', description: 'Produce 10 bales.', metric: 'balesMade', goal: 10, rewardXp: 100 },
  { id: 'first_car', title: 'Tow Truck Welcome', description: 'Buy your first salvage car.', metric: 'carsBought', goal: 1, rewardXp: 40 },
  { id: 'parts_20', title: 'Parts Puller', description: 'Pull 20 parts from salvage cars.', metric: 'partsPulled', goal: 20, rewardXp: 110 },
  { id: 'first_crush', title: 'Flat Pack', description: 'Crush your first car shell.', metric: 'shellsCrushed', goal: 1, rewardXp: 50 },
  { id: 'first_pour', title: 'Molten Money', description: 'Pour your first foundry batch.', metric: 'foundryBatches', goal: 1, rewardXp: 60 },
  { id: 'mill_5', title: 'Mill Supplier', description: 'Complete 5 mill contracts.', metric: 'millContractsDone', goal: 5, rewardXp: 100 },
  { id: 'daily_10', title: 'Reliable Hand', description: 'Finish 10 daily jobs.', metric: 'dailyJobsDone', goal: 10, rewardXp: 100 },
  { id: 'week_one', title: 'First Week Down', description: 'Reach day 8.', metric: 'dayNumber', goal: 8, rewardXp: 80 },
  { id: 'cash_10k', title: 'Five Figures', description: 'Hold $10,000 in the bank.', metric: 'cash', goal: 10000, rewardXp: 120 },
  { id: 'upgrades_6', title: 'Tooled Up', description: 'Install 6 machine upgrade levels.', metric: 'upgradeLevels', goal: 6, rewardXp: 90 },
  { id: 'rank_foreman', title: 'Yard Foreman', description: 'Reach career level 20.', metric: 'careerLevel', goal: 20, rewardXp: 150 },
  { id: 'ledger_keeper', title: 'Ledger Keeper', description: 'Complete the Yard Ledger (36 keepsakes).', metric: 'keepsakesFound', goal: 36, rewardXp: 250 },
];

export interface UnlockedAchievement {
  id: string;
  /** In-game day it was earned on (0 = earned before achievements existed). */
  day: number;
}

export function achievementProgress(def: AchievementDef, metrics: ProgressMetrics): number {
  const have = metrics[def.metric] ?? 0;
  if (!Number.isFinite(have) || have <= 0) return 0;
  return Math.max(0, Math.min(1, have / def.goal));
}

/* ------------------------------------------------------------------ */
/* Saved progression + per-tick sync                                    */
/* ------------------------------------------------------------------ */

export interface ProgressionState {
  dailyJobs: DailyJobsState;
  achievements: UnlockedAchievement[];
}

/**
 * Progression for a save that predates it: today's jobs are issued against the
 * current metrics, and every achievement already met is marked as earned with
 * no reward (day 0), so loading never pays a lump sum.
 */
export function createProgressionForExistingSave(metrics: ProgressMetrics): ProgressionState {
  return {
    dailyJobs: generateDailyJobs(metrics.dayNumber, metrics),
    achievements: ACHIEVEMENTS.filter((a) => (metrics[a.metric] ?? 0) >= a.goal).map((a) => ({ id: a.id, day: 0 })),
  };
}

export function normalizeProgression(raw: unknown, metrics: ProgressMetrics): ProgressionState {
  if (!raw || typeof raw !== 'object') return createProgressionForExistingSave(metrics);
  const r = raw as Partial<ProgressionState>;
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  const seenAchievements = new Set<string>();
  const achievements = Array.isArray(r.achievements)
    ? r.achievements
        .filter((a) => {
          if (!a || !known.has(a.id) || seenAchievements.has(a.id)) return false;
          seenAchievements.add(a.id);
          return true;
        })
        .map((a) => ({
          id: a.id,
          day: typeof a.day === 'number' && Number.isFinite(a.day)
            ? Math.max(0, Math.min(1_000_000, Math.floor(a.day)))
            : 0,
        }))
    : [];
  const dj = r.dailyJobs;
  const finiteNonNeg = (v: unknown, cap: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, cap) : null;
  const validJobs =
    dj && Array.isArray(dj.jobs)
      ? dj.jobs.filter((j) => {
          if (!j || typeof j.id !== 'string' || typeof j.kind !== 'string') return false;
          // Unknown metric would make progress NaN and pay out instantly.
          if (!METRIC_KEYS.includes(j.metric)) return false;
          if (typeof j.label !== 'string' || typeof j.hint !== 'string') return false;
          const target = finiteNonNeg(j.target, 100000);
          return (
            target !== null && target > 0 &&
            finiteNonNeg(j.baseline, 1e9) !== null &&
            finiteNonNeg(j.rewardCash, 1000) !== null &&
            finiteNonNeg(j.rewardXp, 500) !== null &&
            typeof j.completed === 'boolean'
          );
        })
      : [];
  const dailyJobs =
    dj && typeof dj.day === 'number' && Number.isFinite(dj.day) &&
    validJobs.length === (dj.jobs?.length ?? -1) &&
    validJobs.length <= DAILY_JOBS_PER_DAY
      ? {
          day: Math.max(1, Math.min(1_000_000, Math.floor(dj.day))),
          jobs: validJobs.map((j) => ({
            id: j.id.slice(0, 64),
            kind: j.kind.slice(0, 64),
            metric: j.metric,
            label: j.label.slice(0, 160),
            hint: j.hint.slice(0, 240),
            target: Math.min(j.target, 100000),
            baseline: Math.min(j.baseline, 1e9),
            rewardCash: Math.min(j.rewardCash, 1000),
            rewardXp: Math.min(j.rewardXp, 500),
            completed: j.completed,
          })),
        }
      : generateDailyJobs(metrics.dayNumber, metrics);
  return { dailyJobs, achievements };
}

export interface ProgressionSyncResult {
  changed: boolean;
  progression: ProgressionState;
  cashReward: number;
  xpReward: number;
  /** Lifetime daily-job completions to add. */
  jobsCompleted: number;
  newlyCompletedJobs: DailyJob[];
  newlyUnlocked: AchievementDef[];
}

export function syncProgression(prog: ProgressionState, metrics: ProgressMetrics): ProgressionSyncResult {
  let changed = false;
  let dailyJobs = prog.dailyJobs;
  if (dailyJobs.day !== metrics.dayNumber) {
    dailyJobs = generateDailyJobs(metrics.dayNumber, metrics);
    changed = true;
  }

  let cashReward = 0;
  let xpReward = 0;
  const newlyCompletedJobs: DailyJob[] = [];
  const jobs = dailyJobs.jobs.map((j) => {
    if (j.completed || dailyJobProgress(j, metrics) < j.target) return j;
    newlyCompletedJobs.push(j);
    cashReward += j.rewardCash;
    xpReward += j.rewardXp;
    return { ...j, completed: true };
  });
  if (newlyCompletedJobs.length > 0) {
    dailyJobs = { ...dailyJobs, jobs };
    changed = true;
  }

  // Count the jobs just finished toward the daily-job achievement in the same pass.
  const effective = { ...metrics, dailyJobsDone: metrics.dailyJobsDone + newlyCompletedJobs.length };
  const have = new Set(prog.achievements.map((a) => a.id));
  const newlyUnlocked = ACHIEVEMENTS.filter((a) => !have.has(a.id) && (effective[a.metric] ?? 0) >= a.goal);
  let achievements = prog.achievements;
  if (newlyUnlocked.length > 0) {
    achievements = [...achievements, ...newlyUnlocked.map((a) => ({ id: a.id, day: metrics.dayNumber }))];
    xpReward += newlyUnlocked.reduce((acc, a) => acc + a.rewardXp, 0);
    changed = true;
  }

  return {
    changed,
    progression: changed ? { dailyJobs, achievements } : prog,
    cashReward,
    xpReward,
    jobsCompleted: newlyCompletedJobs.length,
    newlyCompletedJobs,
    newlyUnlocked,
  };
}
