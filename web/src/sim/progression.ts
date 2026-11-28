/**
 * Yard jobs & machine upgrades — the long-term progression spine.
 *
 * Jobs are issued in sets of three. Progress is measured against a snapshot
 * of the yard counters taken when the set was posted, so claiming and rolling
 * never depends on wall-clock days. Upgrades are permanent cash sinks whose
 * effects are applied where the machines are ticked / negotiated in the store.
 */

export type ContractMetric =
  | 'kgSold'
  | 'sales'
  | 'delivered'
  | 'stripRuns'
  | 'bales'
  | 'shells'
  | 'ingots';

export interface ContractCounters {
  kgSold: number;
  sales: number;
  delivered: number;
  stripRuns: number;
  bales: number;
  shells: number;
  ingots: number;
}

export type ProgressStats = Omit<ContractCounters, 'kgSold' | 'sales'>;

export interface DailyContract {
  id: string;
  title: string;
  metric: ContractMetric;
  target: number;
  rewardCash: number;
  rewardRep: number;
  claimed: boolean;
}

export type UpgradeId = 'stripper' | 'baler' | 'negotiation';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}

export interface ProgressionState {
  cycle: number;
  contracts: DailyContract[];
  baseline: ContractCounters;
  stats: ProgressStats;
  upgrades: Record<UpgradeId, number>;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'stripper',
    name: 'Carbide Blade Set',
    description: '+12% wire-stripper feed throughput per level',
    maxLevel: 3,
    baseCost: 220,
    costStep: 180,
  },
  {
    id: 'baler',
    name: 'High-Pressure HPU',
    description: '+12% baler ram speed per level',
    maxLevel: 3,
    baseCost: 260,
    costStep: 200,
  },
  {
    id: 'negotiation',
    name: 'Negotiation Coach',
    description: '−3% purchase price on customer deals per level',
    maxLevel: 3,
    baseCost: 300,
    costStep: 220,
  },
];

export function upgradeCost(def: UpgradeDef, level: number): number {
  return def.baseCost + def.costStep * level;
}

export function stripperSpeedMultiplier(level: number): number {
  return 1 + 0.12 * level;
}

export function balerSpeedMultiplier(level: number): number {
  return 1 + 0.12 * level;
}

export function negotiationDiscount(level: number): number {
  return 0.03 * level;
}

export function emptyCounters(): ContractCounters {
  return {
    kgSold: 0,
    sales: 0,
    delivered: 0,
    stripRuns: 0,
    bales: 0,
    shells: 0,
    ingots: 0,
  };
}

/** Small deterministic PRNG so a given cycle always posts the same jobs. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const METRIC_ORDER: ContractMetric[] = [
  'kgSold',
  'sales',
  'delivered',
  'stripRuns',
  'bales',
  'shells',
  'ingots',
];

const METRIC_RATE: Record<ContractMetric, number> = {
  kgSold: 2.2,
  sales: 24,
  delivered: 55,
  stripRuns: 38,
  bales: 42,
  shells: 60,
  ingots: 70,
};

function metricTarget(metric: ContractMetric, cycle: number): number {
  switch (metric) {
    case 'kgSold':
      return 40 + Math.min(120, cycle * 12);
    case 'sales':
      return 2 + Math.min(6, cycle);
    case 'delivered':
      return 1 + Math.min(4, Math.floor(cycle / 2));
    case 'stripRuns':
      return 1 + Math.min(5, cycle);
    case 'bales':
      return 1 + Math.min(4, Math.floor(cycle / 2));
    case 'shells':
      return 1 + Math.min(3, Math.floor(cycle / 3));
    case 'ingots':
      return 1 + Math.min(3, Math.floor(cycle / 3));
    default:
      return 1;
  }
}

function metricTitle(metric: ContractMetric, target: number): string {
  switch (metric) {
    case 'kgSold':
      return `Move ${target} kg of scrap through the platform scale`;
    case 'sales':
      return `Complete ${target} scale sales`;
    case 'delivered':
      return `Buy ${target} customer deliver${target === 1 ? 'y' : 'ies'}`;
    case 'stripRuns':
      return `Strip ${target} wire run${target === 1 ? '' : 's'} on the M-200`;
    case 'bales':
      return `Collect ${target} compressed aluminum bale${target === 1 ? '' : 's'}`;
    case 'shells':
      return `Crush ${target} vehicle shell${target === 1 ? '' : 's'}`;
    case 'ingots':
      return `Cast ${target} foundry ingot batch${target === 1 ? '' : 'es'}`;
    default:
      return 'Yard job';
  }
}

export function generateContracts(cycle: number, reputation: number): DailyContract[] {
  const rnd = seededRandom(7919 + cycle * 131);
  const pool = [...METRIC_ORDER];
  const picked: ContractMetric[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(rnd() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }

  return picked.map((metric, i) => {
    const target = metricTarget(metric, cycle);
    const repBonus = reputation >= 60 ? 2 : reputation >= 25 ? 1 : 0;
    const rewardCash = Math.round(target * METRIC_RATE[metric] + 40 + cycle * 15);
    return {
      id: `job_${cycle}_${metric}_${i}`,
      title: metricTitle(metric, target),
      metric,
      target,
      rewardCash,
      rewardRep: 1 + repBonus,
      claimed: false,
    };
  });
}

export function contractProgress(
  contract: DailyContract,
  current: ContractCounters,
  baseline: ContractCounters
): number {
  const delta = current[contract.metric] - baseline[contract.metric];
  return Math.max(0, Math.min(contract.target, Math.round(delta * 10) / 10));
}

export function createInitialProgression(): ProgressionState {
  return {
    cycle: 1,
    contracts: generateContracts(1, 10),
    baseline: emptyCounters(),
    stats: { delivered: 0, stripRuns: 0, bales: 0, shells: 0, ingots: 0 },
    upgrades: { stripper: 0, baler: 0, negotiation: 0 },
  };
}
