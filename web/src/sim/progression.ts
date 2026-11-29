import { MATERIAL_LIST, MATERIAL_REGISTRY, type MetalGradeId } from './materials';

/**
 * Phase 5A — Career progression, rotating yard contracts and equipment upgrades.
 * All contract progress is derived from lifetime stats, so it survives saves
 * without per-action bookkeeping beyond the stat counters themselves.
 */

export type ContractKind =
  | 'sell_kg'
  | 'sell_pieces'
  | 'earn_cash'
  | 'buy_deliveries'
  | 'dismantle_parts'
  | 'crush_shells'
  | 'cast_ingots';

export interface LifetimeStats {
  earnings: number;
  piecesSold: number;
  kgSold: number;
  soldKgByGrade: Record<MetalGradeId, number>;
  deliveriesPurchased: number;
  vehiclesAcquired: number;
  partsDismantled: number;
  shellsCrushed: number;
  ingotsCast: number;
  contractsCompleted: number;
  goalsCompleted: number;
}

export type UpgradeTrackId =
  | 'scale'
  | 'stripper'
  | 'baler'
  | 'crusher'
  | 'foundry'
  | 'forklift'
  | 'intake'
  | 'negotiation';

export type UpgradeState = Record<UpgradeTrackId, number>;

export interface UpgradeTrackDef {
  id: UpgradeTrackId;
  name: string;
  description: string;
  baseCost: number;
  maxTier: number;
  /** Goal that must be claimed before this track can be purchased. */
  unlockGoalId?: string;
  effectLabel: (tier: number) => string;
}

export interface ContractState {
  id: string;
  kind: ContractKind;
  title: string;
  detail: string;
  statKey: string;
  baseline: number;
  target: number;
  rewardCash: number;
  rewardXp: number;
  rewardRep: number;
  claimed: boolean;
}

export interface ProgressionState {
  stats: LifetimeStats;
  contracts: ContractState[];
  contractBoardDay: number;
  upgrades: UpgradeState;
  claimedGoals: string[];
  lastKnownLevel: number;
}

export type CareerTab = 'goals' | 'contracts' | 'upgrades' | 'crew' | 'career';

export interface YardRank {
  level: number;
  title: string;
  xpRequired: number;
}

export interface YardLevelInfo {
  level: number;
  title: string;
  nextTitle: string | null;
  xpIntoLevel: number;
  xpForNext: number;
  progressPct: number;
  isMax: boolean;
}

export interface UpgradeEffects {
  saleMultiplier: number;
  stripperYieldMultiplier: number;
  balerQualityBonusPct: number;
  crusherRecoveryBonusPct: number;
  foundryPurityBonusPct: number;
  forkliftSpeedMultiplier: number;
  forkliftCapacityMultiplier: number;
  deliveryItemBonus: number;
  purchaseDiscountPct: number;
}

export const CONTRACT_SLOTS = 3;

export const YARD_RANKS: YardRank[] = [
  { level: 1, title: 'Yard Rookie', xpRequired: 0 },
  { level: 2, title: 'Scrap Hand', xpRequired: 150 },
  { level: 3, title: 'Weighmaster', xpRequired: 400 },
  { level: 4, title: 'Shift Lead', xpRequired: 800 },
  { level: 5, title: 'Yard Boss', xpRequired: 1400 },
  { level: 6, title: 'Salvage Pro', xpRequired: 2200 },
  { level: 7, title: 'Depot Manager', xpRequired: 3200 },
  { level: 8, title: 'Salvage Baron', xpRequired: 4500 },
  { level: 9, title: 'Scrap Magnate', xpRequired: 6200 },
  { level: 10, title: 'Industrialist', xpRequired: 8200 },
  { level: 11, title: 'Metal Mogul', xpRequired: 10500 },
  { level: 12, title: 'Scrap Legend', xpRequired: 13500 },
];

export const UPGRADE_TRACKS: UpgradeTrackDef[] = [
  {
    id: 'scale',
    name: 'Certified Platform Scale',
    description: 'Calibrated load cells squeeze a little more value from every weigh-in.',
    baseCost: 450,
    maxTier: 5,
    effectLabel: (tier) => `+${tier * 2}% scale payout`,
  },
  {
    id: 'stripper',
    name: 'Precision Blade Set',
    description: 'Hardened blades recover more bare bright copper from every wire spool.',
    baseCost: 650,
    maxTier: 5,
    effectLabel: (tier) => `+${tier * 5}% copper recovery`,
  },
  {
    id: 'baler',
    name: 'Baler Power Unit',
    description: 'A stronger hydraulic pump packs denser bales that grade higher at the mill.',
    baseCost: 700,
    maxTier: 5,
    unlockGoalId: 'goal_first_payday',
    effectLabel: (tier) => `+${tier * 2} bale grade points`,
  },
  {
    id: 'crusher',
    name: 'Crusher Platen Refit',
    description: 'Hardened platen teeth tear more metal free from every crushed shell.',
    baseCost: 900,
    maxTier: 5,
    unlockGoalId: 'goal_aluminum_rush',
    effectLabel: (tier) => `+${(tier * 1.2).toFixed(1)}% metal recovery`,
  },
  {
    id: 'foundry',
    name: 'Refractory Lining',
    description: 'Hotter, cleaner melts raise ingot purity and resale value.',
    baseCost: 800,
    maxTier: 5,
    effectLabel: (tier) => `+${tier * 3}% ingot purity`,
  },
  {
    id: 'forklift',
    name: 'Forklift Tune-Up',
    description: 'Hotter hydraulics and a reinforced mast: faster laps and a heavier rated load.',
    baseCost: 600,
    maxTier: 5,
    unlockGoalId: 'goal_salvage_season',
    effectLabel: (tier) => `+${tier * 5}% speed · +${tier * 6}% capacity`,
  },
  {
    id: 'intake',
    name: 'Gate Dispatch Desk',
    description: 'A proper scale house and dispatch board pull in bigger delivery lots.',
    baseCost: 750,
    maxTier: 5,
    unlockGoalId: 'goal_flat_rate',
    effectLabel: (tier) => `+${Math.floor(tier / 2)} delivery piece${Math.floor(tier / 2) === 1 ? '' : 's'} per lot`,
  },
  {
    id: 'negotiation',
    name: 'Market Intel Network',
    description: 'Live scrap indexes give you leverage when haggling with sellers.',
    baseCost: 550,
    maxTier: 5,
    effectLabel: (tier) => `-${(tier * 1.5).toFixed(1)}% purchase price`,
  },
];

const CONTRACT_GRADE_POOL: MetalGradeId[] = [
  'copper_pipe',
  'aluminum_can',
  'ferrous_steel',
  'brass_valve',
  'bare_bright_copper',
];

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundTo(value: number, step: number): number {
  return Math.max(step, Math.round(value / step) * step);
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(input: T[], rand: () => number): T[] {
  const copy = [...input];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialStats(): LifetimeStats {
  const soldKgByGrade = Object.fromEntries(
    MATERIAL_LIST.map((mat) => [mat.id, 0])
  ) as Record<MetalGradeId, number>;

  return {
    earnings: 0,
    piecesSold: 0,
    kgSold: 0,
    soldKgByGrade,
    deliveriesPurchased: 0,
    vehiclesAcquired: 0,
    partsDismantled: 0,
    shellsCrushed: 0,
    ingotsCast: 0,
    contractsCompleted: 0,
    goalsCompleted: 0,
  };
}

export function getStatValue(stats: LifetimeStats, statKey: string): number {
  if (statKey.startsWith('grade:')) {
    const grade = statKey.slice(6) as MetalGradeId;
    return stats.soldKgByGrade[grade] ?? 0;
  }
  switch (statKey) {
    case 'earnings':
      return stats.earnings;
    case 'piecesSold':
      return stats.piecesSold;
    case 'kgSold':
      return stats.kgSold;
    case 'deliveriesPurchased':
      return stats.deliveriesPurchased;
    case 'vehiclesAcquired':
      return stats.vehiclesAcquired;
    case 'partsDismantled':
      return stats.partsDismantled;
    case 'shellsCrushed':
      return stats.shellsCrushed;
    case 'ingotsCast':
      return stats.ingotsCast;
    case 'contractsCompleted':
      return stats.contractsCompleted;
    case 'goalsCompleted':
      return stats.goalsCompleted;
    default:
      return 0;
  }
}

export function getYardLevel(xp: number): YardLevelInfo {
  let current = YARD_RANKS[0];
  for (const rank of YARD_RANKS) {
    if (xp >= rank.xpRequired) current = rank;
  }
  const next = YARD_RANKS.find((rank) => rank.level === current.level + 1) ?? null;
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      nextTitle: null,
      xpIntoLevel: Math.max(0, xp - current.xpRequired),
      xpForNext: 0,
      progressPct: 100,
      isMax: true,
    };
  }
  const span = next.xpRequired - current.xpRequired;
  const into = Math.max(0, xp - current.xpRequired);
  return {
    level: current.level,
    title: current.title,
    nextTitle: next.title,
    xpIntoLevel: into,
    xpForNext: Math.max(0, next.xpRequired - xp),
    progressPct: Math.max(0, Math.min(100, Math.round((into / span) * 100))),
    isMax: false,
  };
}

export function getUpgradeCost(track: UpgradeTrackId, currentTier: number): number {
  const def = UPGRADE_TRACKS.find((entry) => entry.id === track);
  if (!def || currentTier >= def.maxTier) return 0;
  return roundTo(def.baseCost * Math.pow(1.75, currentTier), 25);
}

export function getUpgradeEffects(upgrades: Partial<UpgradeState> | undefined): UpgradeEffects {
  const scale = upgrades?.scale ?? 0;
  const stripper = upgrades?.stripper ?? 0;
  const baler = upgrades?.baler ?? 0;
  const crusher = upgrades?.crusher ?? 0;
  const foundry = upgrades?.foundry ?? 0;
  const forklift = upgrades?.forklift ?? 0;
  const intake = upgrades?.intake ?? 0;
  const negotiation = upgrades?.negotiation ?? 0;
  return {
    saleMultiplier: 1 + scale * 0.02,
    stripperYieldMultiplier: 1 + stripper * 0.05,
    balerQualityBonusPct: baler * 2,
    crusherRecoveryBonusPct: crusher * 1.2,
    foundryPurityBonusPct: foundry * 3,
    forkliftSpeedMultiplier: 1 + forklift * 0.05,
    forkliftCapacityMultiplier: 1 + forklift * 0.06,
    deliveryItemBonus: Math.floor(intake / 2),
    purchaseDiscountPct: negotiation * 1.5,
  };
}

export function getContractProgress(contract: ContractState, stats: LifetimeStats): number {
  const value = getStatValue(stats, contract.statKey) - contract.baseline;
  return Math.max(0, Math.min(contract.target, round1(value)));
}

export function isContractComplete(contract: ContractState, stats: LifetimeStats): boolean {
  return getContractProgress(contract, stats) >= contract.target;
}

function contractForKind(
  kind: ContractKind,
  index: number,
  dayNumber: number,
  level: number,
  rand: () => number,
  stats: LifetimeStats
): ContractState {
  const levelScale = 1 + (level - 1) * 0.16;
  const id = `ctr_${dayNumber}_${index}_${kind}`;

  if (kind === 'sell_kg') {
    const grade = CONTRACT_GRADE_POOL[Math.floor(rand() * CONTRACT_GRADE_POOL.length)];
    const target = roundTo((35 + rand() * 25) * levelScale, 5);
    return {
      id,
      kind,
      title: `${MATERIAL_REGISTRY[grade].shortLabel} Mill Order`,
      detail: `Deliver ${target} kg of ${MATERIAL_REGISTRY[grade].name} to the platform scale.`,
      statKey: `grade:${grade}`,
      baseline: stats.soldKgByGrade[grade] ?? 0,
      target,
      rewardCash: roundTo(80 + target * 1.6 + level * 30, 10),
      rewardXp: Math.round(22 + target * 0.35 + level * 4),
      rewardRep: 2 + Math.floor(level / 3),
      claimed: false,
    };
  }

  if (kind === 'sell_pieces') {
    const target = Math.max(5, Math.round((5 + rand() * 3) * levelScale));
    return {
      id,
      kind,
      title: 'Apron Clearance',
      detail: `Sell ${target} pieces of scrap on the platform scale.`,
      statKey: 'piecesSold',
      baseline: stats.piecesSold,
      target,
      rewardCash: roundTo(90 + target * 12 + level * 25, 10),
      rewardXp: 20 + target * 2 + level * 3,
      rewardRep: 2 + Math.floor(level / 3),
      claimed: false,
    };
  }

  if (kind === 'earn_cash') {
    const target = roundTo((260 + rand() * 140) * levelScale, 10);
    return {
      id,
      kind,
      title: 'Cash Flow Job',
      detail: `Earn $${target} from scale sales.`,
      statKey: 'earnings',
      baseline: stats.earnings,
      target,
      rewardCash: roundTo(70 + target * 0.3 + level * 30, 10),
      rewardXp: Math.round(20 + target * 0.08 + level * 4),
      rewardRep: 2 + Math.floor(level / 3),
      claimed: false,
    };
  }

  if (kind === 'buy_deliveries') {
    const target = Math.max(2, Math.round((2 + rand() * 2) * (1 + (level - 1) * 0.1)));
    return {
      id,
      kind,
      title: 'Yard Restock',
      detail: `Purchase ${target} customer deliveries at the gate.`,
      statKey: 'deliveriesPurchased',
      baseline: stats.deliveriesPurchased,
      target,
      rewardCash: roundTo(100 + target * 60 + level * 30, 10),
      rewardXp: 22 + target * 12 + level * 4,
      rewardRep: 3 + Math.floor(level / 3),
      claimed: false,
    };
  }

  if (kind === 'dismantle_parts') {
    const target = Math.max(3, Math.round((3 + rand() * 2) * (1 + (level - 1) * 0.1)));
    return {
      id,
      kind,
      title: 'Parts Pull',
      detail: `Remove ${target} components at the Dismantling Bay.`,
      statKey: 'partsDismantled',
      baseline: stats.partsDismantled,
      target,
      rewardCash: roundTo(110 + target * 55 + level * 30, 10),
      rewardXp: 24 + target * 10 + level * 4,
      rewardRep: 3 + Math.floor(level / 3),
      claimed: false,
    };
  }

  if (kind === 'crush_shells') {
    const target = Math.max(1, Math.round((1 + rand()) * (1 + (level - 1) * 0.08)));
    return {
      id,
      kind,
      title: 'Crush Shift',
      detail: `Crush ${target} stripped vehicle shells.`,
      statKey: 'shellsCrushed',
      baseline: stats.shellsCrushed,
      target,
      rewardCash: roundTo(140 + target * 90 + level * 35, 10),
      rewardXp: 30 + target * 18 + level * 5,
      rewardRep: 3 + Math.floor(level / 3),
      claimed: false,
    };
  }

  const target = Math.max(3, Math.round((3 + rand() * 2) * (1 + (level - 1) * 0.1)));
  return {
    id,
    kind: 'cast_ingots',
    title: 'Foundry Run',
    detail: `Cast ${target} metal ingots at the foundry.`,
    statKey: 'ingotsCast',
    baseline: stats.ingotsCast,
    target,
    rewardCash: roundTo(120 + target * 55 + level * 30, 10),
    rewardXp: 26 + target * 10 + level * 4,
    rewardRep: 3 + Math.floor(level / 3),
    claimed: false,
  };
}

export function generateContractBoard(
  dayNumber: number,
  level: number,
  reputation: number,
  stats: LifetimeStats
): ContractState[] {
  const rand = mulberry32(
    Math.floor(dayNumber * 7919 + level * 131 + reputation * 17 + stats.contractsCompleted * 53)
  );
  const kinds: ContractKind[] = [
    'sell_kg',
    'sell_pieces',
    'earn_cash',
    'buy_deliveries',
    'dismantle_parts',
    'crush_shells',
    'cast_ingots',
  ];
  return shuffle(kinds, rand)
    .slice(0, CONTRACT_SLOTS)
    .map((kind, index) => contractForKind(kind, index, dayNumber, level, rand, stats));
}

export function createInitialProgression(
  dayNumber = 1,
  level = 1,
  reputation = 10
): ProgressionState {
  const stats = createInitialStats();
  return {
    stats,
    contracts: generateContractBoard(dayNumber, level, reputation, stats),
    contractBoardDay: dayNumber,
    upgrades: {
      scale: 0,
      stripper: 0,
      baler: 0,
      crusher: 0,
      foundry: 0,
      forklift: 0,
      intake: 0,
      negotiation: 0,
    },
    claimedGoals: [],
    lastKnownLevel: level,
  };
}

export function getLevelUpCashBonus(fromLevel: number, toLevel: number): number {
  let total = 0;
  for (let level = fromLevel + 1; level <= toLevel; level += 1) {
    total += level * 75;
  }
  return total;
}

export function applyScaleUpgrade(value: number, upgrades: Partial<UpgradeState> | undefined): number {
  return round2(value * getUpgradeEffects(upgrades).saleMultiplier);
}

/* ------------------------------------------------------------------ */
/* Phase 6 — Yard goals: the career spine that gives the yard a motive. */
/* ------------------------------------------------------------------ */

export interface GoalDef {
  id: string;
  title: string;
  detail: string;
  /** Lifetime stat key, or 'xp' for career-level goals. */
  statKey: string;
  target: number;
  rewardCash: number;
  rewardXp: number;
  rewardRep: number;
  /** Upgrade track this goal unlocks when claimed. */
  unlockTrack?: UpgradeTrackId;
}

export const GOAL_LADDER: GoalDef[] = [
  {
    id: 'goal_first_payday',
    title: 'First Payday',
    detail: 'Sell 10 pieces of scrap on the platform scale.',
    statKey: 'piecesSold',
    target: 10,
    rewardCash: 300,
    rewardXp: 40,
    rewardRep: 2,
    unlockTrack: 'baler',
  },
  {
    id: 'goal_aluminum_rush',
    title: 'Aluminum Rush',
    detail: 'Deliver 60 kg of aluminum cans to the scale.',
    statKey: 'grade:aluminum_can',
    target: 60,
    rewardCash: 500,
    rewardXp: 60,
    rewardRep: 2,
    unlockTrack: 'crusher',
  },
  {
    id: 'goal_salvage_season',
    title: 'Salvage Season',
    detail: 'Buy 3 customer deliveries at the gate.',
    statKey: 'deliveriesPurchased',
    target: 3,
    rewardCash: 700,
    rewardXp: 80,
    rewardRep: 3,
    unlockTrack: 'forklift',
  },
  {
    id: 'goal_flat_rate',
    title: 'Flat Rate',
    detail: 'Crush 2 stripped vehicle shells.',
    statKey: 'shellsCrushed',
    target: 2,
    rewardCash: 900,
    rewardXp: 100,
    rewardRep: 3,
    unlockTrack: 'intake',
  },
  {
    id: 'goal_foundry_hand',
    title: 'Foundry Hand',
    detail: 'Cast 5 metal ingots at the foundry.',
    statKey: 'ingotsCast',
    target: 5,
    rewardCash: 1200,
    rewardXp: 120,
    rewardRep: 3,
  },
  {
    id: 'goal_ten_grand',
    title: 'Five Figures Club',
    detail: 'Earn $10,000 from scale sales.',
    statKey: 'earnings',
    target: 10000,
    rewardCash: 2000,
    rewardXp: 200,
    rewardRep: 5,
  },
  {
    id: 'goal_ton_club',
    title: 'Ton Club',
    detail: 'Sell 1,000 kg of scrap in total.',
    statKey: 'kgSold',
    target: 1000,
    rewardCash: 3000,
    rewardXp: 300,
    rewardRep: 5,
  },
  {
    id: 'goal_parts_king',
    title: 'Parts King',
    detail: 'Pull 20 components at the Dismantling Bay.',
    statKey: 'partsDismantled',
    target: 20,
    rewardCash: 4000,
    rewardXp: 400,
    rewardRep: 6,
  },
  {
    id: 'goal_yard_boss',
    title: 'Yard Boss',
    detail: 'Reach career level 5 (1,400 XP).',
    statKey: 'xp',
    target: 1400,
    rewardCash: 5000,
    rewardXp: 500,
    rewardRep: 8,
  },
  {
    id: 'goal_scrap_legend',
    title: 'Scrap Legend',
    detail: 'Reach career level 12 (13,500 XP).',
    statKey: 'xp',
    target: 13500,
    rewardCash: 10000,
    rewardXp: 1000,
    rewardRep: 10,
  },
];

export function getGoalProgress(goal: GoalDef, stats: LifetimeStats, xp: number): number {
  if (goal.statKey === 'xp') {
    return Math.max(0, Math.min(goal.target, xp));
  }
  return Math.max(0, Math.min(goal.target, getStatValue(stats, goal.statKey)));
}

export function isGoalComplete(goal: GoalDef, stats: LifetimeStats, xp: number): boolean {
  return getGoalProgress(goal, stats, xp) >= goal.target;
}

export function getNextGoal(claimedGoals: string[] | undefined): GoalDef | null {
  const claimed = claimedGoals ?? [];
  return GOAL_LADDER.find((goal) => !claimed.includes(goal.id)) ?? null;
}

export function isTrackUnlocked(
  track: UpgradeTrackId,
  claimedGoals: string[] | undefined
): boolean {
  const def = UPGRADE_TRACKS.find((entry) => entry.id === track);
  if (!def?.unlockGoalId) return true;
  return (claimedGoals ?? []).includes(def.unlockGoalId);
}

export function getUnlockingGoal(track: UpgradeTrackId): GoalDef | null {
  const def = UPGRADE_TRACKS.find((entry) => entry.id === track);
  if (!def?.unlockGoalId) return null;
  return GOAL_LADDER.find((goal) => goal.id === def.unlockGoalId) ?? null;
}

export function formatGoalProgress(goal: GoalDef, value: number): string {
  if (goal.statKey === 'earnings') {
    return `$${Math.round(value).toLocaleString('en-US')}`;
  }
  if (goal.statKey === 'xp') {
    return `${Math.round(value).toLocaleString('en-US')} XP`;
  }
  if (goal.target >= 100) {
    return `${Math.round(value).toLocaleString('en-US')} / ${goal.target.toLocaleString('en-US')}`;
  }
  return `${Math.round(value * 10) / 10} / ${goal.target}`;
}
