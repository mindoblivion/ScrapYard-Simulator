import {
  BALER_POS,
  FOUNDRY_CHARGE_PAD_POS,
  GATE_BELL_POS,
  SCALE_CENTER,
  SORTING_BINS_X,
  SORTING_BIN_ZS,
  WIRE_STRIPPER_POS,
} from './yardLayout';
import { MATERIAL_LIST, MATERIAL_REGISTRY, type MetalGradeId } from './materials';
import type { ScrapItemState } from './saveSystem';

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
  return Math.round(spec.baseCost + currentLevel * spec.costStep);
}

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
  itemsSoldCount: number;
  kgSold: number;
  contractsCompleted: number;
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
  upkeepCharged: number;
  netProfit: number;
  kgSold: number;
  contractsCompleted: number;
  forecast: MarketForecastItem[];
}

export const SHIFT_DURATION_SECONDS = 240;

export function createEmptyDailyStats(): ShiftDailyStats {
  return {
    grossSales: 0,
    scrapPurchases: 0,
    vehiclePurchases: 0,
    operatingExpenses: 0,
    itemsSoldCount: 0,
    kgSold: 0,
    contractsCompleted: 0,
  };
}

export function generateMarketForecast(
  currentMultipliers: Record<MetalGradeId, number>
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

  // Pick 3 distinct grades based on a random shuffle
  const pool = [...spotlightGrades];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, 3).map((grade) => {
    const cur = currentMultipliers[grade] ?? 1.0;
    // Mean-reverting realistic market swing between -18% and +26%
    const rawDelta =
      cur > 1.18
        ? -0.08 - Math.random() * 0.1
        : cur < 0.9
          ? 0.1 + Math.random() * 0.16
          : (Math.random() - 0.35) * 0.24;
    const deltaPct = Math.round(rawDelta * 100);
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
  forecast: MarketForecastItem[]
): Record<MetalGradeId, number> {
  const next: Record<MetalGradeId, number> = { ...current };
  const forecastMap = new Map<MetalGradeId, number>(
    forecast.map((f) => [f.grade, f.deltaPct / 100])
  );

  for (const def of MATERIAL_LIST) {
    const fDelta = forecastMap.get(def.id);
    const delta = fDelta !== undefined ? fDelta : (Math.random() - 0.48) * 0.1;
    const clamped = Math.max(0.75, Math.min(1.48, (current[def.id] ?? 1.0) + delta));
    next[def.id] = Math.round(clamped * 100) / 100;
  }
  return next;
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

let contractSeq = 1;

export function generateContractsForDay(
  dayNumber: number,
  reputation: number,
  existing: MillContract[] = []
): MillContract[] {
  const active = existing.filter((c) => !c.completed && c.daysLeft > 0);
  const result = [...active];

  const availableTemplates = CONTRACT_TEMPLATES.filter((t) => {
    if (reputation < 15 && (t.targetGrade === 'copper_ingot' || t.targetGrade === 'crushed_vehicle_shell')) {
      return false;
    }
    return !result.some((c) => c.targetGrade === t.targetGrade);
  });

  while (result.length < 2 && availableTemplates.length > 0) {
    const idx = Math.floor(Math.random() * availableTemplates.length);
    const tpl = availableTemplates.splice(idx, 1)[0];
    contractSeq += 1;
    const scaleFactor = 1 + Math.min(0.6, Math.floor(reputation / 25) * 0.15);
    const targetKg = Math.round(
      (tpl.minKg + Math.random() * (tpl.maxKg - tpl.minKg)) * scaleFactor
    );
    result.push({
      id: `ctr_d${dayNumber}_${contractSeq}`,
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
  marketingLevel: number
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
    kgByGrade[item.grade] = (kgByGrade[item.grade] ?? 0) + item.weightKg;
  }

  const marketingMult = 1 + marketingLevel * 0.1;

  const updatedContracts = contracts.map((c) => {
    if (c.completed) return c;
    const addedKg = kgByGrade[c.targetGrade] ?? 0;
    if (addedKg <= 0) return c;

    const nextDelivered = Math.round((c.deliveredKg + addedKg) * 10) / 10;
    if (nextDelivered >= c.targetKg) {
      const baseValue =
        c.targetKg *
        MATERIAL_REGISTRY[c.targetGrade].basePricePerKg *
        (marketMultipliers[c.targetGrade] ?? 1.0);
      const payout = Math.round(baseValue * (c.bonusPct / 100) * marketingMult * 100) / 100;
      bonusCash += payout;
      bonusRep += Math.round(c.repReward * (1 + marketingLevel * 0.25));
      completedTitles.push(`${c.title} (+$${payout.toFixed(0)})`);
      return {
        ...c,
        deliveredKg: c.targetKg,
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
    bonusCash: Math.round(bonusCash * 100) / 100,
    bonusRep,
    completedTitles,
  };
}

export interface ShiftChecklistStep {
  id: string;
  label: string;
  hint: string;
  done: boolean;
  waypoint: [number, number, number];
}

export function computeShiftChecklist(params: {
  totalSalesCount: number;
  items: ScrapItemState[];
  purchaseHistoryCount: number;
  wireStripperStrippedKg: number;
  hydraulicBalerTotalBales: number;
  vehicleHistoryCount: number;
  foundryIngotsProduced: number;
}): ShiftChecklistStep[] {
  const hasSorted = params.items.some((i) => i.sortedBonus) || params.totalSalesCount > 0;
  const hasSold = params.totalSalesCount > 0;
  const hasCustomerBuy = params.purchaseHistoryCount > 0;
  const hasStripped = params.wireStripperStrippedKg > 0;
  const hasBaledOrCar =
    params.hydraulicBalerTotalBales > 0 || params.vehicleHistoryCount > 0;
  const hasIngot = params.foundryIngotsProduced > 0;

  return [
    {
      id: 'sort_bin',
      label: 'Sort 1 scrap piece into a color bin (+15%)',
      hint: 'Carry copper/aluminum/steel to the matching East Sorting Bin',
      done: hasSorted,
      waypoint: [SORTING_BINS_X, 0.2, SORTING_BIN_ZS[1]],
    },
    {
      id: 'sell_scale',
      label: 'Weigh & sell scrap on Platform Scale',
      hint: 'Drop scrap on scale deck and press green WEIGH & SELL button',
      done: hasSold,
      waypoint: [SCALE_CENTER[0], 0.25, SCALE_CENTER[2]],
    },
    {
      id: 'customer_buy',
      label: 'Ring Gate Bell & buy a delivery lot',
      hint: 'Ring amber Gate Bell at South Gate, test with Magnet, negotiate deal',
      done: hasCustomerBuy,
      waypoint: [GATE_BELL_POS[0], 0.4, GATE_BELL_POS[2] - 0.4],
    },
    {
      id: 'strip_wire',
      label: 'Strip insulated copper wire in M-200',
      hint: 'Carry insulated wire to West Benchtop Wire Stripper',
      done: hasStripped,
      waypoint: [WIRE_STRIPPER_POS[0], 0.5, WIRE_STRIPPER_POS[2]],
    },
    {
      id: 'bale_or_car',
      label: 'Compress a Bale or Dismantle a Junk Car',
      hint: 'Feed aluminum into Baler HB-40 or summon a car at Intake Post',
      done: hasBaledOrCar,
      waypoint: [BALER_POS[0], 0.5, BALER_POS[2]],
    },
    {
      id: 'foundry_ingot',
      label: 'Smelt & pour pure ingots in Foundry F-900',
      hint: 'Charge Bare Copper or Aluminum into East Foundry Furnace',
      done: hasIngot,
      waypoint: [FOUNDRY_CHARGE_PAD_POS[0], 0.3, FOUNDRY_CHARGE_PAD_POS[2]],
    },
  ];
}

/**
 * Shift-guide milestone rewards.
 *
 * Research (Firecrawl runs 46553373134 / 46553399776): Junkyard Simulator
 * reviews call out "a lack of reward when you complete mammoth tasks" and a
 * lack of direction (completexbox.co.uk), and FTUE guides stress early wins in
 * the first minutes (progamespoint.com, nastyrodent.com). Each guide step now
 * pays a one-time bonus the first time it is done. Total = $350, roughly one
 * early station upgrade, so a first session ends with a meaningful choice.
 * No timers, no premium currency: rewards are earned by playing only.
 */
export interface GuideStepReward {
  cash: number;
  xp: number;
}

export const GUIDE_STEP_REWARDS: Record<string, GuideStepReward> = {
  sort_bin: { cash: 25, xp: 10 },
  sell_scale: { cash: 40, xp: 15 },
  customer_buy: { cash: 50, xp: 20 },
  strip_wire: { cash: 60, xp: 25 },
  bale_or_car: { cash: 75, xp: 30 },
  foundry_ingot: { cash: 100, xp: 40 },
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
