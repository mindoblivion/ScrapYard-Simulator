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
}

export type UpgradeTrackId = 'scale' | 'stripper' | 'foundry' | 'negotiation';

export type UpgradeState = Record<UpgradeTrackId, number>;

export interface UpgradeTrackDef {
  id: UpgradeTrackId;
  name: string;
  description: string;
  baseCost: number;
  maxTier: number;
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
  lastKnownLevel: number;
}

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
  foundryPurityBonusPct: number;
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
    id: 'foundry',
    name: 'Refractory Lining',
    description: 'Hotter, cleaner melts raise ingot purity and resale value.',
    baseCost: 800,
    maxTier: 5,
    effectLabel: (tier) => `+${tier * 3}% ingot purity`,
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
  const foundry = upgrades?.foundry ?? 0;
  const negotiation = upgrades?.negotiation ?? 0;
  return {
    saleMultiplier: 1 + scale * 0.02,
    stripperYieldMultiplier: 1 + stripper * 0.05,
    foundryPurityBonusPct: foundry * 3,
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
    upgrades: { scale: 0, stripper: 0, foundry: 0, negotiation: 0 },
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
