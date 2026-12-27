import {
  BALER_POS,
  FORKLIFT_PARK_POS,
  FOUNDRY_CHARGE_PAD_POS,
  GATE_BELL_POS,
  SCALE_CENTER,
  SORTING_BINS_X,
  SORTING_BIN_ZS,
  WIRE_STRIPPER_POS,
} from './yardLayout';
import { MATERIAL_LIST, MATERIAL_REGISTRY, type MetalGradeId } from './materials';
import type { ScrapItemState } from './saveSystem';
import type { ShiftBottleneck } from './shiftBottleneck';
import type { DayCard } from './dayCard';

export type UpgradeId =
  | 'stripper_motor'
  | 'baler_hydraulics'
  | 'dismantle_impact'
  | 'forklift_turbo'
  | 'foundry_coils'
  | 'yard_marketing';

export type UpgradeLevels = Record<UpgradeId, number>;

export interface UpgradeSpec {
  id: UpgradeId;
  name: string;
  stationLabel: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  effectPerLevelLabel: string;
}

export const UPGRADE_SPECS: UpgradeSpec[] = [
  {
    id: 'stripper_motor',
    name: 'Dual-Roller Stripper Drive',
    stationLabel: 'Wire Stripper M-200',
    description: 'High-torque feed rollers speed up stripping and reduce blade jams.',
    maxLevel: 3,
    baseCost: 180,
    costStep: 140,
    effectPerLevelLabel: '+25% speed / -25% jam risk per level',
  },
  {
    id: 'baler_hydraulics',
    name: 'High-Flow Bale Manifold',
    stationLabel: 'Hydraulic Baler HB-40',
    description: 'Boosts ram cycle speed and produces denser, higher-value bales.',
    maxLevel: 3,
    baseCost: 240,
    costStep: 180,
    effectPerLevelLabel: '+25% ram speed / +6% bale value per level',
  },
  {
    id: 'dismantle_impact',
    name: 'Cordless Impact & Lift Kit',
    stationLabel: 'Dismantling Bay',
    description: 'Cuts teardown time when pulling engines, cats, and suspension parts.',
    maxLevel: 3,
    baseCost: 260,
    costStep: 190,
    effectPerLevelLabel: '+30% teardown speed per level',
  },
  {
    id: 'forklift_turbo',
    name: 'Eco-Diesel & Hydro-Steer',
    stationLabel: 'Diesel Forklift',
    description: 'Increases yard haul speed and trims diesel consumption.',
    maxLevel: 3,
    baseCost: 280,
    costStep: 200,
    effectPerLevelLabel: '+15% speed / -15% fuel burn per level',
  },
  {
    id: 'foundry_coils',
    name: 'Super-Duty Induction Coils',
    stationLabel: 'Foundry F-900',
    description: 'Heats crucible faster and improves pure ingot recovery yield.',
    maxLevel: 3,
    baseCost: 340,
    costStep: 240,
    effectPerLevelLabel: '+25% heat speed / +2% metal recovery per level',
  },
  {
    id: 'yard_marketing',
    name: 'Industrial Mill Brokerage',
    stationLabel: 'Scale & Contracts',
    description: 'Unlocks bigger bulk contract bonuses and faster yard reputation growth.',
    maxLevel: 3,
    baseCost: 220,
    costStep: 170,
    effectPerLevelLabel: '+10% contract bonus / +25% rep gain per level',
  },
];

export function createInitialUpgrades(): UpgradeLevels {
  return {
    stripper_motor: 0,
    baler_hydraulics: 0,
    dismantle_impact: 0,
    forklift_turbo: 0,
    foundry_coils: 0,
    yard_marketing: 0,
  };
}

export function getUpgradeCost(spec: UpgradeSpec, currentLevel: number): number {
  const level = Number.isFinite(currentLevel)
    ? Math.max(0, Math.min(99, Math.floor(currentLevel)))
    : 0;
  const cost = Math.round(spec.baseCost + level * spec.costStep);
  return Number.isFinite(cost) ? Math.max(0, cost) : 0;
}

/** Corrupt-ledger clamp shared by the contract payout paths below. */
const clampNum = (v: number, lo: number, hi: number, fb = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fb;
const marketingMultFor = (marketingLevel: number, extraBonusPct: number): number =>
  1 + clampNum(marketingLevel, 0, 20) * 0.1 + clampNum(extraBonusPct, 0, 100) / 100;
const contractMult = (
  mults: Record<MetalGradeId, number>, grade: MetalGradeId
): number => clampNum(mults?.[grade], 0, 10, 1);

export interface MillContract {
  id: string;
  buyerName: string;
  title: string;
  targetGrade: MetalGradeId;
  targetKg: number;
  deliveredKg: number;
  bonusPct: number;
  repReward: number;
  daysLeft: number;
  completed: boolean;
}

export interface ShiftDailyStats {
  grossSales: number;
  scrapPurchases: number;
  vehiclePurchases: number;
  operatingExpenses: number;
  /** Permanent machinery upgrades: cash investment, not day-to-day operating cost. */
  capitalInvestments: number;
  itemsSoldCount: number;
  kgSold: number;
  contractsCompleted: number;
  /**
   * Day Card counters (add-only; absent on saves from before the feature,
   * where the sanitizer fills 0 and flags dayCardPartial when the shift
   * already had sales). Best single scale sale this shift:
   */
  bestSalePayout?: number;
  bestSaleKg?: number;
  bestSaleCount?: number;
  /** Completed machine cycles + finished kg this shift, per machine. */
  stripperCycles?: number;
  stripperKg?: number;
  balerCycles?: number;
  balerKg?: number;
  crusherCycles?: number;
  crusherKg?: number;
  foundryCycles?: number;
  foundryKg?: number;
  /** 1 when Day Card tracking began mid-shift on an older save. */
  dayCardPartial?: number;
}

export interface MarketForecastItem {
  grade: MetalGradeId;
  deltaPct: number;
  headline: string;
}

export interface EndOfDaySummary {
  dayCompleted: number;
  grossSales: number;
  scrapPurchases: number;
  vehiclePurchases: number;
  operatingExpenses: number;
  /** Optional for compatibility with previously saved end-of-day reports. */
  capitalInvestments?: number;
  upkeepCharged: number;
  /** Hired yard hand wage charged at the bell (optional for older reports). */
  crewWage?: number;
  /** Yard loan payment taken at the bell (optional for older reports). */
  loanPayment?: number;
  netProfit: number;
  kgSold: number;
  contractsCompleted: number;
  salesCount?: number;
  xpEarnedShift?: number;
  dailyJobsCompleted?: number;
  dailyJobsTotal?: number;
  /** Shift quota (v1 content): stars earned, the 1/2/3-star targets, and the bell bonus. */
  stars?: number;
  quotaTargets?: [number, number, number];
  shiftBonusCash?: number;
  /** Yard Rank after this shift, and any ranks reached (reward paid once). */
  yardRankTitle?: string;
  totalStars?: number;
  nextRankTitle?: string | null;
  nextRankStars?: number | null;
  newYardRanks?: Array<{ title: string; rewardCash: number }>;
  profitableStreak?: number;
  bestShiftProfit?: number;
  isNewBestProfit?: boolean;
  /** Daily challenge paid at this bell (absent when none was met). */
  challengeTitle?: string | null;
  challengeCash?: number;
  challengeStreak?: number;
  /** Yard name at the bell (Wave A identity; absent in older reports). */
  yardName?: string;
  /** Where the yard choked (Wave A; absent in older reports). */
  bottleneck?: ShiftBottleneck;
  /** Closing the Gate settle-up card (absent in older reports). */
  dayCard?: DayCard;
  /** Full Yard Ledger (36/36): "Ledger Keeper" title on the Day Card. */
  ledgerKeeper?: boolean;
  forecast: MarketForecastItem[];
}

export const SHIFT_DURATION_SECONDS = 240;

export function createEmptyDailyStats(): ShiftDailyStats {
  return {
    grossSales: 0,
    scrapPurchases: 0,
    vehiclePurchases: 0,
    operatingExpenses: 0,
    capitalInvestments: 0,
    itemsSoldCount: 0,
    kgSold: 0,
    contractsCompleted: 0,
    bestSalePayout: 0,
    bestSaleKg: 0,
    bestSaleCount: 0,
    stripperCycles: 0,
    stripperKg: 0,
    balerCycles: 0,
    balerKg: 0,
    crusherCycles: 0,
    crusherKg: 0,
    foundryCycles: 0,
    foundryKg: 0,
    dayCardPartial: 0,
  };
}

export function generateMarketForecast(
  currentMultipliers: Record<MetalGradeId, number>,
  seed = 0
): MarketForecastItem[] {
  const spotlightGrades: MetalGradeId[] = [
    'bare_bright_copper',
    'copper_pipe',
    'aluminum_bale',
    'copper_ingot',
    'aluminum_ingot',
    'catalytic_converter',
    'crushed_vehicle_shell',
    'brass_valve',
  ];

  // A day and its starting market state always produce the same forecast.
  const random = seededEconomyRandom(economySeed('forecast', seed, ...MATERIAL_LIST.map((def) => `${def.id}:${currentMultipliers[def.id] ?? 1}`)));
  const pool = [...spotlightGrades];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, 3).map((grade) => {
    const cur = currentMultipliers[grade] ?? 1.0;
    // Mean-reverting realistic market swing between -18% and +26%
    const rawDelta =
      cur > 1.18
        ? -0.08 - random() * 0.1
        : cur < 0.9
          ? 0.1 + random() * 0.16
          : (random() - 0.35) * 0.24;
    const deltaPct = Math.round(rawDelta * 100) + 0; // +0: never -0 (JSON/save round-trip)
    const label = MATERIAL_REGISTRY[grade].shortLabel;
    const headline =
      deltaPct >= 12
        ? `${label} surge expected (+${deltaPct}%)`
        : deltaPct >= 0
          ? `${label} steady uptick (+${deltaPct}%)`
          : `${label} dip forecast (${deltaPct}%)`;
    return {
      grade,
      deltaPct,
      headline,
    };
  });
}

export function applyForecastToMultipliers(
  current: Record<MetalGradeId, number>,
  forecast: MarketForecastItem[],
  seed = 0
): Record<MetalGradeId, number> {
  const next: Record<MetalGradeId, number> = { ...current };
  const forecastMap = new Map<MetalGradeId, number>(
    forecast.map((f) => [f.grade, f.deltaPct / 100])
  );
  const random = seededEconomyRandom(economySeed('forecast-apply', seed, ...forecast.map((item) => `${item.grade}:${item.deltaPct}`)));

  for (const def of MATERIAL_LIST) {
    const fDelta = forecastMap.get(def.id);
    const delta = fDelta !== undefined ? fDelta : (random() - 0.5) * 0.1;
    const clamped = Math.max(0.75, Math.min(1.48, (current[def.id] ?? 1.0) + delta));
    next[def.id] = Math.round(clamped * 100) / 100;
  }
  return next;
}

export interface HotMarketGrade {
  grade: MetalGradeId;
  deltaPct: number;
  multiplier: number;
}

/**
 * Returns grades currently trading above +thresholdPct (default +12%) sorted
 * highest surge first so the HUD and Ledger can spotlight profitable demand.
 */
export function getHotMarketGrades(
  multipliers: Record<MetalGradeId, number>,
  thresholdPct = 12
): HotMarketGrade[] {
  const hot: HotMarketGrade[] = [];
  for (const def of MATERIAL_LIST) {
    const mult = multipliers[def.id] ?? 1;
    const deltaPct = Math.round((mult - 1) * 100);
    if (deltaPct >= thresholdPct) {
      hot.push({ grade: def.id, deltaPct, multiplier: mult });
    }
  }
  hot.sort((a, b) => b.deltaPct - a.deltaPct);
  return hot;
}

export interface MarketTrendBadge {
  status: 'hot' | 'low' | 'normal';
  deltaPct: number;
  label: string | null;
}

/**
 * Returns a compact HOT / LOW trend badge for negotiation & vehicle appraisal
 * when a grade is surging (>= +12%) or dipping (<= -10%) today.
 */
export function getMarketTrendBadge(
  grade: MetalGradeId,
  multipliers: Record<MetalGradeId, number>
): MarketTrendBadge {
  const mult = multipliers[grade] ?? 1;
  const deltaPct = Math.round((mult - 1) * 100);
  if (deltaPct >= 12) {
    return { status: 'hot', deltaPct, label: `HOT +${deltaPct}%` };
  }
  if (deltaPct <= -10) {
    return { status: 'low', deltaPct, label: `LOW ${deltaPct}%` };
  }
  return { status: 'normal', deltaPct, label: null };
}

export type ToastKind = 'info' | 'reward';

export interface ToastEntry {
  message: string;
  kind: ToastKind;
}

export const MAX_QUEUED_TOASTS = 3;

/**
 * Pure FIFO toast queue transition helper.
 * - Normal `'info'` status updates replace the current active toast immediately so
 *   gameplay feedback ("Locked latch", "Hands full") stays snappy, unless a
 *   `'reward'` banner is still waiting, in which case rewards are preserved in queue.
 * - `'reward'` announcements enqueue behind the active toast (max `MAX_QUEUED_TOASTS`)
 *   and deduplicate identical pending messages so simultaneous completions never
 *   clobber each other or flood the screen.
 */
export function enqueueToastState(
  current: ToastEntry | null,
  queue: ToastEntry[],
  next: ToastEntry
): { active: ToastEntry; queue: ToastEntry[]; replacedActive: boolean } {
  const cleanMsg = next.message.trim();
  const entry: ToastEntry = { message: cleanMsg, kind: next.kind };

  if (entry.kind === 'reward') {
    if (!current) {
      return { active: entry, queue, replacedActive: true };
    }
    if (current.message === cleanMsg || queue.some((q) => q.message === cleanMsg)) {
      return { active: current, queue, replacedActive: false };
    }
    const trimmed =
      queue.length >= MAX_QUEUED_TOASTS ? queue.slice(queue.length - (MAX_QUEUED_TOASTS - 1)) : queue;
    return { active: current, queue: [...trimmed, entry], replacedActive: false };
  }

  // Normal info/action feedback shows immediately; preserve any pending rewards in queue.
  return {
    active: entry,
    queue: queue.filter((q) => q.message !== cleanMsg),
    replacedActive: true,
  };
}

export function advanceToastQueue(queue: ToastEntry[]): {
  active: ToastEntry | null;
  queue: ToastEntry[];
} {
  if (queue.length === 0) return { active: null, queue: [] };
  const [next, ...rest] = queue;
  return { active: next, queue: rest };
}

/** Deterministic seeded PRNG for persisted shift economy generation. */
function seededEconomyRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function economySeed(...parts: Array<string | number>): number {
  let hash = 2166136261;
  for (const part of parts) {
    const text = String(part);
    for (let index = 0; index < text.length; index += 1) {
      hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    }
    hash = Math.imul(hash ^ 124, 16777619);
  }
  return hash >>> 0;
}

const CONTRACT_TEMPLATES: Array<{
  buyerName: string;
  title: string;
  targetGrade: MetalGradeId;
  minKg: number;
  maxKg: number;
  bonusPct: number;
  repReward: number;
  days: number;
}> = [
  {
    buyerName: 'Apex Wire & Cable Mill',
    title: 'Clean Copper Wire Supply',
    targetGrade: 'bare_bright_copper',
    minKg: 10,
    maxKg: 18,
    bonusPct: 28,
    repReward: 8,
    days: 3,
  },
  {
    buyerName: 'Metro Extrusion Plant',
    title: 'Compacted Aluminum Bales',
    targetGrade: 'aluminum_bale',
    minKg: 24,
    maxKg: 42,
    bonusPct: 25,
    repReward: 10,
    days: 3,
  },
  {
    buyerName: 'Great Lakes Smelter Co.',
    title: 'Cast Copper Ingot Order',
    targetGrade: 'copper_ingot',
    minKg: 12,
    maxKg: 22,
    bonusPct: 34,
    repReward: 14,
    days: 4,
  },
  {
    buyerName: 'Alloy Dynamics Corp.',
    title: 'Cast Aluminum Ingot Lot',
    targetGrade: 'aluminum_ingot',
    minKg: 14,
    maxKg: 26,
    bonusPct: 30,
    repReward: 12,
    days: 4,
  },
  {
    buyerName: 'Midwest Shred & Steel',
    title: 'Crushed Car Cube Quota',
    targetGrade: 'crushed_vehicle_shell',
    minKg: 300,
    maxKg: 550,
    bonusPct: 22,
    repReward: 15,
    days: 4,
  },
  {
    buyerName: 'Harbor Plumbing Foundry',
    title: 'Recovered Brass & Copper Pipe',
    targetGrade: 'copper_pipe',
    minKg: 12,
    maxKg: 20,
    bonusPct: 24,
    repReward: 8,
    days: 3,
  },
];

export function generateContractsForDay(
  dayNumber: number,
  reputation: number,
  existing: MillContract[] = [],
  salt = 0
): MillContract[] {
  const active = existing.filter((c) => !c.completed && c.daysLeft > 0);
  const result = [...active];

  const safeSalt = Number.isFinite(salt) ? Math.max(0, Math.floor(salt)) : 0;
  const activeSignature = active.map((contract) => contract.id).sort().join('|');
  const random = seededEconomyRandom(economySeed('contracts', dayNumber, Math.floor(reputation), safeSalt, activeSignature));
  const availableTemplates = CONTRACT_TEMPLATES.filter((t) => {
    if (reputation < 15 && (t.targetGrade === 'copper_ingot' || t.targetGrade === 'crushed_vehicle_shell')) {
      return false;
    }
    return !result.some((c) => c.targetGrade === t.targetGrade);
  });

  while (result.length < 2 && availableTemplates.length > 0) {
    const idx = Math.floor(random() * availableTemplates.length);
    const tpl = availableTemplates.splice(idx, 1)[0];
    const scaleFactor = 1 + Math.min(0.6, Math.floor(reputation / 25) * 0.15);
    const targetKg = Math.round(
      (tpl.minKg + random() * (tpl.maxKg - tpl.minKg)) * scaleFactor
    );
    result.push({
      id: `ctr_d${dayNumber}_${tpl.targetGrade}`,
      buyerName: tpl.buyerName,
      title: tpl.title,
      targetGrade: tpl.targetGrade,
      targetKg,
      deliveredKg: 0,
      bonusPct: tpl.bonusPct,
      repReward: tpl.repReward,
      daysLeft: tpl.days,
      completed: false,
    });
  }

  return result;
}

export function applySaleToContracts(
  contracts: MillContract[],
  soldItems: ScrapItemState[],
  marketMultipliers: Record<MetalGradeId, number>,
  marketingLevel: number,
  /** Extra contract bonus in percent from yard expansions (0 when none). */
  extraBonusPct = 0
): {
  updatedContracts: MillContract[];
  bonusCash: number;
  bonusRep: number;
  completedTitles: string[];
} {
  let bonusCash = 0;
  let bonusRep = 0;
  const completedTitles: string[] = [];

  const kgByGrade: Partial<Record<MetalGradeId, number>> = {};
  for (const item of soldItems) {
    // Mill buyers pay the crushed-shell premium for consistent compaction.
    // Older saves without crusher metadata retain their historical weight credit.
    const compressionQuality = item.crushedShellMeta?.compressionQualityPct;
    const contractWeightFactor =
      item.grade === 'crushed_vehicle_shell' && compressionQuality !== undefined
        ? compressionQuality >= 88
          ? 1.04
          : compressionQuality >= 70
            ? 0.96
            : 0.8
        : 1;
    kgByGrade[item.grade] =
      (kgByGrade[item.grade] ?? 0) + clampNum(item.weightKg, 0, 1_000_000) * contractWeightFactor;
  }

  const marketingMult = marketingMultFor(marketingLevel, extraBonusPct);

  const updatedContracts = contracts.map((c) => {
    if (c.completed) return c;
    const addedKg = kgByGrade[c.targetGrade] ?? 0;
    const targetKg = clampNum(c.targetKg, 0, 100_000);
    if (addedKg <= 0 || targetKg <= 0) return c;

    const nextDelivered = Math.min(
      1_000_000,
      Math.round((clampNum(c.deliveredKg, 0, 1_000_000) + addedKg) * 10) / 10
    );
    if (nextDelivered >= targetKg) {
      // Over-delivery earns the bonus on what was actually delivered
      // (capped at 2x target so one huge dump cannot farm the bonus).
      const creditedKg = Math.min(nextDelivered, targetKg * 2);
      const baseValue =
        creditedKg *
        MATERIAL_REGISTRY[c.targetGrade].basePricePerKg *
        contractMult(marketMultipliers, c.targetGrade);
      const payout = clampNum(
        Math.round(baseValue * (clampNum(c.bonusPct, 0, 100) / 100) * marketingMult * 100) / 100,
        0, 1e12
      );
      bonusCash += payout;
      bonusRep += Math.round(
        clampNum(c.repReward, 0, 1000) * (1 + clampNum(marketingLevel, 0, 20) * 0.25)
      );
      completedTitles.push(`${c.title} (+$${payout.toFixed(0)})`);
      return {
        ...c,
        deliveredKg: nextDelivered,
        completed: true,
      };
    }

    return {
      ...c,
      deliveredKg: nextDelivered,
    };
  });

  return {
    updatedContracts,
    bonusCash: clampNum(Math.round(bonusCash * 100) / 100, 0, 1e12),
    bonusRep: clampNum(bonusRep, 0, 1_000_000),
    completedTitles,
  };
}

/** Effective printed contract bonus % including marketing + expansion uplift. */
export function effectiveContractBonusPct(
  bonusPct: number,
  marketingLevel: number,
  extraBonusPct = 0
): number {
  return Math.round(clampNum(bonusPct, 0, 100) * marketingMultFor(marketingLevel, extraBonusPct));
}

/**
 * Partial credit for contracts expiring incomplete: bonus paid in
 * proportion to delivered/target (same formula as completion), so 90%
 * delivered for 3 days no longer pays $0. Pure.
 */
export function settleExpiredContracts(
  expired: MillContract[],
  marketMultipliers: Record<MetalGradeId, number>,
  marketingLevel: number,
  extraBonusPct = 0
): { bonusCash: number; titles: string[] } {
  const marketingMult = marketingMultFor(marketingLevel, extraBonusPct);
  let bonusCash = 0;
  const titles: string[] = [];
  for (const c of expired) {
    const deliveredKg = clampNum(c.deliveredKg, 0, 1_000_000);
    const targetKg = clampNum(c.targetKg, 0, 100_000);
    if (c.completed || deliveredKg <= 0 || targetKg <= 0) continue;
    const creditedKg = Math.min(deliveredKg, targetKg);
    const baseValue =
      creditedKg *
      MATERIAL_REGISTRY[c.targetGrade].basePricePerKg *
      contractMult(marketMultipliers, c.targetGrade);
    const payout = clampNum(
      Math.round(baseValue * (clampNum(c.bonusPct, 0, 100) / 100) * marketingMult * 100) / 100,
      0, 1e12
    );
    if (payout <= 0) continue;
    bonusCash += payout;
    titles.push(`${c.title} partial (+$${payout.toFixed(0)})`);
  }
  return { bonusCash: clampNum(Math.round(bonusCash * 100) / 100, 0, 1e12), titles };
}

export interface ShiftChecklistStep {
  id: string;
  label: string;
  /** Legacy single hint (touch wording), kept for older callers. */
  hint: string;
  /** How to do it on a touch screen (Android first). */
  hintTouch: string;
  /** How to do it with keyboard + mouse. */
  hintKeys: string;
  done: boolean;
  /** World point the beacon + arrow point at; null for menu-only steps. */
  waypoint: [number, number, number] | null;
}

/**
 * One-off things the guide watches that no other save field records
 * (first walk, first grab, first forklift drive, first upgrade, first shift end).
 */
export type GuideFlag =
  | 'moved'
  | 'grabbed'
  | 'magnet_tested'
  | 'forklift_drove'
  | 'upgrade_bought'
  | 'shift_ended';

export const GUIDE_FLAGS: readonly GuideFlag[] = [
  'moved',
  'grabbed',
  'magnet_tested',
  'forklift_drove',
  'upgrade_bought',
  'shift_ended',
];

export function isGuideFlag(v: unknown): v is GuideFlag {
  return typeof v === 'string' && (GUIDE_FLAGS as readonly string[]).includes(v);
}

/**
 * Save migration for guide flags. Saves written before flags existed get the
 * flags their progress already proves (a sale means they walked and grabbed,
 * a later day means they ended a shift), so an old save never re-teaches basics.
 */
export function backfillGuideFlags(
  flags: unknown,
  progress: {
    totalSalesCount: number;
    purchaseHistoryCount: number;
    dayNumber: number;
    upgradeLevels: number;
    forkliftHours: number;
  }
): GuideFlag[] {
  if (Array.isArray(flags)) return Array.from(new Set(flags.filter(isGuideFlag)));
  const out: GuideFlag[] = [];
  const played =
    progress.totalSalesCount > 0 || progress.purchaseHistoryCount > 0 || progress.dayNumber > 1;
  if (played) out.push('moved', 'grabbed');
  if (progress.purchaseHistoryCount > 0) out.push('magnet_tested');
  if (progress.forkliftHours > 0.01) out.push('forklift_drove');
  if (progress.upgradeLevels > 0) out.push('upgrade_bought');
  if (progress.dayNumber > 1 && progress.totalSalesCount > 0) out.push('shift_ended');
  return out;
}

/** Where the "grab scrap" step points: the nearest loose yard scrap the player owns. */
function firstGrabbableWaypoint(items: ScrapItemState[]): [number, number, number] {
  const it = items.find((i) => i.owner !== 'customer_offer' && i.zone === 'yard');
  return it ? [it.position[0], 0.3, it.position[2]] : [SCALE_CENTER[0] + 2.5, 0.3, SCALE_CENTER[2] - 2];
}

export function computeShiftChecklist(params: {
  totalSalesCount: number;
  items: ScrapItemState[];
  purchaseHistoryCount: number;
  wireStripperStrippedKg: number;
  hydraulicBalerTotalBales: number;
  vehicleHistoryCount: number;
  foundryIngotsProduced: number;
  guideFlags?: readonly string[];
  /** Live forklift position, so the beacon follows it once it has been moved. */
  forkliftPosition?: readonly [number, number, number];
}): ShiftChecklistStep[] {
  const flags = new Set(params.guideFlags ?? []);
  const hasSold = params.totalSalesCount > 0;
  const hasSorted = params.items.some((i) => i.sortedBonus) || hasSold;
  const hasCustomerBuy = params.purchaseHistoryCount > 0;
  const hasStripped = params.wireStripperStrippedKg > 0;
  const hasBaledOrCar =
    params.hydraulicBalerTotalBales > 0 || params.vehicleHistoryCount > 0;
  const hasIngot = params.foundryIngotsProduced > 0;
  // Later progress proves the basics, so a skipped basic never blocks the list.
  const anyProgress = hasSorted || hasCustomerBuy || hasStripped || hasBaledOrCar || hasIngot;
  const hasMoved = flags.has('moved') || flags.has('grabbed') || anyProgress;
  const hasGrabbed = flags.has('grabbed') || anyProgress;

  const step = (
    id: string,
    label: string,
    hintTouch: string,
    hintKeys: string,
    done: boolean,
    waypoint: [number, number, number] | null
  ): ShiftChecklistStep => ({ id, label, hint: hintTouch, hintTouch, hintKeys, done, waypoint });

  return [
    step(
      'move_look',
      'Walk over to the yard apron',
      'Drag the left stick to walk (push to the edge to run). Drag anywhere on the right side to look around.',
      'W A S D to walk, Shift to run. Hold the mouse button and drag on the view to look around.',
      hasMoved,
      [SCALE_CENTER[0] + 2.5, 0.2, SCALE_CENTER[2] - 2]
    ),
    step(
      'grab',
      'Pick up a piece of scrap',
      'Point the centre dot at scrap until GRAB lights up, then tap GRAB. Tap DROP to set it down.',
      'Point the centre dot at scrap and press E to grab. F drops it, E places it where you aim.',
      hasGrabbed,
      firstGrabbableWaypoint(params.items)
    ),
    step(
      'sort_bin',
      'Sort a piece into its colour bin (+15%)',
      'Carry copper, aluminum or steel to the matching East Sorting Bin, aim at the bin and tap PLACE.',
      'Carry copper, aluminum or steel to the matching East Sorting Bin, aim at it and press E.',
      hasSorted,
      [SORTING_BINS_X, 0.2, SORTING_BIN_ZS[1]]
    ),
    step(
      'sell_scale',
      'Weigh & sell scrap on the Platform Scale',
      'Place scrap on the scale deck, aim at the green panel and tap SELL.',
      'Place scrap on the scale deck, aim at the green panel and press E to SELL.',
      hasSold,
      [SCALE_CENTER[0], 0.25, SCALE_CENTER[2]]
    ),
    step(
      'customer_buy',
      'Ring the Gate Bell & buy a delivery',
      'Tap CALL at the amber bell. Switch to MAGNET and TEST the delivery for hidden steel, then aim at the customer and tap DEAL.',
      'Press E at the amber bell. Press 2 for the magnet, E to TEST the delivery, 1 for hands, then E on the customer to DEAL.',
      hasCustomerBuy,
      [GATE_BELL_POS[0], 0.4, GATE_BELL_POS[2] - 0.4]
    ),
    step(
      'forklift_drive',
      'Take the forklift for a drive',
      'Aim at the yellow forklift seat and tap DRIVE. Tap START ENGINE, RELEASE BRAKE, then hold FWD and steer. EXIT CAB when done.',
      'Press E at the forklift seat. Press I to start, P for the brake, W/S to drive, A/D to steer, R/F forks. Q exits.',
      flags.has('forklift_drove'),
      params.forkliftPosition
        ? [params.forkliftPosition[0], 0.9, params.forkliftPosition[2]]
        : [FORKLIFT_PARK_POS[0], 0.9, FORKLIFT_PARK_POS[2]]
    ),
    step(
      'strip_wire',
      'Strip insulated copper wire in the M-200',
      'Carry insulated wire to the West Wire Stripper and tap FEED at the chute, then PANEL to run it.',
      'Carry insulated wire to the West Wire Stripper, press E at the chute to feed, then E on the panel.',
      hasStripped,
      [WIRE_STRIPPER_POS[0], 0.5, WIRE_STRIPPER_POS[2]]
    ),
    step(
      'bale_or_car',
      'Make a bale or dismantle a junk car',
      'Load aluminum cans or sheet into Baler HB-40 and compress from its panel, or tap CALL CAR at the Intake Post.',
      'Load aluminum cans or sheet into Baler HB-40 and compress from its panel, or press E at the Intake Post.',
      hasBaledOrCar,
      [BALER_POS[0], 0.5, BALER_POS[2]]
    ),
    step(
      'foundry_ingot',
      'Smelt & pour ingots in Foundry F-900',
      'Carry bare copper or aluminum to the furnace charging pad and tap CHARGE, then run the Foundry Panel.',
      'Carry bare copper or aluminum to the furnace charging pad, press E to CHARGE, then use the Foundry Panel.',
      hasIngot,
      [FOUNDRY_CHARGE_PAD_POS[0], 0.3, FOUNDRY_CHARGE_PAD_POS[2]]
    ),
    step(
      'upgrade',
      'Buy your first upgrade',
      'Tap LEDGER at the top, open Upgrades and buy one you can afford.',
      'Click LEDGER at the top (or Pause → Contracts & Upgrades), open Upgrades and buy one.',
      flags.has('upgrade_bought'),
      null
    ),
    step(
      'end_shift',
      'End the shift & bank the day',
      'Tap END SHIFT at the top to see your day report. The game autosaves; Pause → Save Now saves any time.',
      'Click END SHIFT at the top to see your day report. The game autosaves; Esc → Save Now saves any time.',
      flags.has('shift_ended'),
      null
    ),
  ];
}

/**
 * Shift-guide milestone rewards.
 *
 * Research (Firecrawl runs 46553373134 / 46553399776): Junkyard Simulator
 * reviews call out "a lack of reward when you complete mammoth tasks" and a
 * lack of direction (completexbox.co.uk), and FTUE guides stress early wins in
 * the first minutes (progamespoint.com, nastyrodent.com). Each guide step now
 * pays a one-time bonus the first time it is done. Total = $400, roughly one
 * early station upgrade, so a first session ends with a meaningful choice.
 * No timers, no premium currency: rewards are earned by playing only.
 */
export interface GuideStepReward {
  cash: number;
  xp: number;
}

export const GUIDE_STEP_REWARDS: Record<string, GuideStepReward> = {
  move_look: { cash: 5, xp: 5 },
  grab: { cash: 10, xp: 5 },
  sort_bin: { cash: 25, xp: 10 },
  sell_scale: { cash: 40, xp: 15 },
  customer_buy: { cash: 50, xp: 20 },
  strip_wire: { cash: 60, xp: 25 },
  bale_or_car: { cash: 75, xp: 30 },
  foundry_ingot: { cash: 100, xp: 40 },
  forklift_drive: { cash: 35, xp: 15 },
  upgrade: { cash: 0, xp: 20 },
  end_shift: { cash: 0, xp: 20 },
};

export interface GuideRewardPayout {
  newlyClaimed: string[];
  cash: number;
  xp: number;
}

/** Rewards for guide steps that are done but not yet paid out. Pure. */
export function computeGuideRewardPayout(
  steps: Pick<ShiftChecklistStep, 'id' | 'done'>[],
  claimed: readonly string[]
): GuideRewardPayout {
  const already = new Set(claimed);
  const newlyClaimed: string[] = [];
  let cash = 0;
  let xp = 0;
  for (const st of steps) {
    if (!st.done || already.has(st.id)) continue;
    const reward = GUIDE_STEP_REWARDS[st.id];
    if (!reward) continue;
    newlyClaimed.push(st.id);
    cash += reward.cash;
    xp += reward.xp;
  }
  return { newlyClaimed, cash, xp };
}

/**
 * Save migration for guide rewards: saves written before rewards existed have
 * no `guideRewardsClaimed`. Steps already done in such a save are treated as
 * claimed, so loading an old save never pays a retroactive lump sum.
 */
export function backfillGuideRewardsClaimed(
  claimed: string[] | undefined,
  steps: Pick<ShiftChecklistStep, 'id' | 'done'>[]
): string[] {
  if (Array.isArray(claimed)) return claimed.filter((id) => typeof id === 'string');
  return steps.filter((st) => st.done).map((st) => st.id);
}

/**
 * Distance and on-screen bearing from the player to a guide waypoint.
 * Camera forward for yaw y is (-sin y, -cos y) on the XZ plane (see PlayerRig).
 * `relativeRad` is how far the target is clockwise from straight ahead on
 * screen (0 = ahead, +PI/2 = to the right), wrapped to (-PI, PI].
 */
export function computeWaypointBearing(
  playerPos: readonly [number, number, number],
  playerYaw: number,
  waypoint: readonly [number, number, number]
): { distanceM: number; relativeRad: number } {
  const dx = waypoint[0] - playerPos[0];
  const dz = waypoint[2] - playerPos[2];
  const distanceM = Math.hypot(dx, dz);
  const targetYaw = Math.atan2(-dx, -dz);
  // yaw grows counter-clockwise (to the left) seen from above, so a target
  // with a larger yaw is to the LEFT: screen-clockwise angle is the negative.
  let rel = -(targetYaw - playerYaw);
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  if (rel === -Math.PI) rel = Math.PI;
  return { distanceM, relativeRad: rel };
}

/** How long the END SHIFT pill stays armed after the first tap. */
export const END_SHIFT_CONFIRM_MS = 3000;

/**
 * END SHIFT with time still on the clock needs a second tap within
 * END_SHIFT_CONFIRM_MS, so a stray tap can't end the day. Once the clock has
 * run out, one tap ends it.
 */
export function endShiftTapDecision(
  armedAtMs: number | null,
  nowMs: number,
  shiftTimeRemainingSec: number
): 'end' | 'arm' {
  if (shiftTimeRemainingSec <= 0) return 'end';
  if (armedAtMs !== null && nowMs - armedAtMs <= END_SHIFT_CONFIRM_MS) return 'end';
  return 'arm';
}

/**
 * Picks the single highest-priority active mill contract for subtle HUD display:
 * prefers highest completion ratio first, then fewest days left, then highest bonus.
 */
export function pickPriorityContract(contracts: readonly MillContract[]): MillContract | null {
  const active = contracts.filter((c) => !c.completed && c.targetKg > 0);
  if (active.length === 0) return null;
  return [...active].sort((a, b) => {
    const pctA = a.deliveredKg / a.targetKg;
    const pctB = b.deliveredKg / b.targetKg;
    if (pctA > 0 || pctB > 0) {
      if (Math.abs(pctB - pctA) > 0.01) return pctB - pctA;
    }
    if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft;
    return b.bonusPct - a.bonusPct;
  })[0];
}

export interface ContractOpportunity {
  contract: MillContract;
  viaProcessing: boolean;
}

const PROCESSING_GRADE_TARGETS: Partial<Record<MetalGradeId, readonly MetalGradeId[]>> = {
  insulated_copper_wire: ['bare_bright_copper', 'copper_ingot'],
  bare_bright_copper: ['copper_ingot'],
  copper_pipe: ['copper_ingot'],
  aluminum_can: ['aluminum_bale', 'aluminum_ingot'],
  aluminum_sheet: ['aluminum_bale', 'aluminum_ingot'],
  crushed_vehicle_shell: ['ferrous_steel'],
};

/**
 * Finds the best active uncompleted mill contract a scrap grade can fulfill
 * either directly on the Platform Scale or after stripping/baling/smelting/separating.
 */
export function findContractOpportunityForGrade(
  grade: MetalGradeId,
  contracts: readonly MillContract[]
): ContractOpportunity | null {
  const active = contracts.filter((c) => !c.completed && c.daysLeft > 0);
  if (active.length === 0) return null;

  const direct = active
    .filter((c) => c.targetGrade === grade)
    .sort((a, b) => b.bonusPct - a.bonusPct)[0];
  if (direct) {
    return { contract: direct, viaProcessing: false };
  }

  const refinedTargets = PROCESSING_GRADE_TARGETS[grade];
  if (!refinedTargets || refinedTargets.length === 0) return null;

  const indirect = active
    .filter((c) => refinedTargets.includes(c.targetGrade))
    .sort((a, b) => b.bonusPct - a.bonusPct)[0];
  if (indirect) {
    return { contract: indirect, viaProcessing: true };
  }

  return null;
}

