import { beforeEach, describe, expect, it } from 'vitest';
import { MATERIAL_LIST, type MetalGradeId } from '../materials';
import {
  UPGRADE_TRACKS,
  createInitialProgression,
  createInitialStats,
  generateContractBoard,
  getContractProgress,
  getLevelUpCashBonus,
  getUpgradeCost,
  getUpgradeEffects,
  getYardLevel,
  isContractComplete,
  type ContractState,
  type ProgressionState,
} from '../progression';
import {
  calculateScaleSummary,
  useGameStore,
} from '../store';
import type { ScrapItemState } from '../saveSystem';

const ALL_ONE = Object.fromEntries(
  MATERIAL_LIST.map((mat) => [mat.id, 1])
) as Record<MetalGradeId, number>;

function makeScaleItem(overrides: Partial<ScrapItemState> = {}): ScrapItemState {
  return {
    id: 'test_scale_item',
    grade: 'copper_pipe',
    weightKg: 10,
    position: [0, 0.24, -2.5],
    rotationY: 0,
    zone: 'scale',
    sortedBonus: false,
    owner: 'player',
    contaminationRate: 0,
    contaminationType: 'none',
    ...overrides,
  };
}

function withContract(contract: ContractState, stats = createInitialStats()): ProgressionState {
  return {
    ...createInitialProgression(),
    contracts: [contract],
    stats,
  };
}

const testContract: ContractState = {
  id: 'ctr_test',
  kind: 'sell_pieces',
  title: 'Test Order',
  detail: 'Sell one piece.',
  statKey: 'piecesSold',
  baseline: 0,
  target: 1,
  rewardCash: 100,
  rewardXp: 40,
  rewardRep: 2,
  claimed: false,
};

describe('Phase 5A — Yard Ranks, Contracts & Equipment Upgrades', () => {
  beforeEach(() => {
    useGameStore.setState({
      cash: 1000,
      xp: 0,
      reputation: 10,
      items: [],
      marketMultipliers: { ...ALL_ONE },
      progression: createInitialProgression(),
      contractsModalOpen: false,
      playGamesModalOpen: false,
    });
  });

  describe('1. Rank ladder & XP progression', () => {
    it('maps XP to the correct rank and reports progress toward the next rank', () => {
      const rookie = getYardLevel(0);
      expect(rookie.level).toBe(1);
      expect(rookie.title).toBe('Yard Rookie');
      expect(rookie.progressPct).toBe(0);

      const boss = getYardLevel(1400);
      expect(boss.level).toBe(5);
      expect(boss.title).toBe('Yard Boss');
      expect(boss.nextTitle).toBe('Salvage Pro');

      const legend = getYardLevel(999999);
      expect(legend.level).toBe(12);
      expect(legend.isMax).toBe(true);
      expect(legend.progressPct).toBe(100);
    });

    it('awards the correct cumulative cash bonus on a multi-level jump', () => {
      expect(getLevelUpCashBonus(1, 2)).toBe(150);
      expect(getLevelUpCashBonus(1, 3)).toBe(375);
      expect(getLevelUpCashBonus(4, 5)).toBe(375);
    });
  });

  describe('2. Rotating contract board', () => {
    it('posts three contracts with zeroed baselines and sensible rewards', () => {
      const stats = createInitialStats();
      const board = generateContractBoard(3, 2, 20, stats);
      expect(board).toHaveLength(3);
      expect(new Set(board.map((c) => c.id)).size).toBe(3);
      for (const contract of board) {
        expect(contract.target).toBeGreaterThan(0);
        expect(contract.rewardCash).toBeGreaterThan(0);
        expect(contract.rewardXp).toBeGreaterThan(0);
        expect(contract.rewardRep).toBeGreaterThanOrEqual(2);
        expect(contract.claimed).toBe(false);
      }
    });

    it('derives progress from lifetime stats and marks completion', () => {
      const stats = { ...createInitialStats(), piecesSold: 1 };
      expect(getContractProgress(testContract, stats)).toBe(1);
      expect(isContractComplete(testContract, stats)).toBe(true);

      const empty = createInitialStats();
      expect(getContractProgress(testContract, empty)).toBe(0);
      expect(isContractComplete(testContract, empty)).toBe(false);
    });
  });

  describe('3. Claiming contracts & purchasing upgrades', () => {
    it('pays cash, XP and reputation only when the objective is complete', () => {
      const stats = { ...createInitialStats(), piecesSold: 1 };
      useGameStore.setState({
        cash: 500,
        xp: 0,
        reputation: 10,
        progression: withContract(testContract, stats),
      });

      expect(useGameStore.getState().claimContract('ctr_test')).toBe(true);
      const after = useGameStore.getState();
      expect(after.cash).toBe(600);
      expect(after.xp).toBe(40);
      expect(after.reputation).toBe(12);
      expect(after.progression.contracts[0].claimed).toBe(true);
      expect(after.progression.stats.contractsCompleted).toBe(1);

      expect(useGameStore.getState().claimContract('ctr_test')).toBe(false);
    });

    it('rejects a claim while the objective is still open', () => {
      useGameStore.setState({
        cash: 500,
        progression: withContract(testContract, createInitialStats()),
      });
      expect(useGameStore.getState().claimContract('ctr_test')).toBe(false);
      expect(useGameStore.getState().cash).toBe(500);
    });

    it('buys upgrade tiers with escalating costs and caps at max tier', () => {
      useGameStore.setState({
        cash: 5000,
        progression: createInitialProgression(),
      });

      expect(getUpgradeCost('scale', 0)).toBe(450);
      expect(getUpgradeCost('scale', 1)).toBe(800);

      expect(useGameStore.getState().buyUpgrade('scale')).toBe(true);
      expect(useGameStore.getState().cash).toBe(4550);
      expect(useGameStore.getState().progression.upgrades.scale).toBe(1);

      const scale = UPGRADE_TRACKS.find((track) => track.id === 'scale')!;
      useGameStore.setState({
        cash: 99999,
        progression: {
          ...useGameStore.getState().progression,
          upgrades: { ...useGameStore.getState().progression.upgrades, scale: scale.maxTier },
        },
      });
      expect(useGameStore.getState().buyUpgrade('scale')).toBe(false);
    });

    it('turns upgrade tiers into sale, recovery, purity and discount effects', () => {
      const effects = getUpgradeEffects({
        scale: 5,
        stripper: 2,
        foundry: 3,
        negotiation: 4,
      });
      expect(effects.saleMultiplier).toBeCloseTo(1.1, 5);
      expect(effects.stripperYieldMultiplier).toBeCloseTo(1.1, 5);
      expect(effects.foundryPurityBonusPct).toBe(9);
      expect(effects.purchaseDiscountPct).toBeCloseTo(6, 5);
    });
  });

  describe('4. Progression hooks in live actions', () => {
    it('applies the certified scale bonus to the sale summary and lifetime stats', () => {
      const item = makeScaleItem();
      const base = calculateScaleSummary([item], ALL_ONE);
      const upgraded = calculateScaleSummary([item], ALL_ONE, {
        scale: 5,
        stripper: 0,
        foundry: 0,
        negotiation: 0,
      });
      expect(upgraded.estimatedValue).toBeCloseTo(base.estimatedValue * 1.1, 2);

      useGameStore.setState({
        cash: 100,
        items: [item],
        marketMultipliers: { ...ALL_ONE },
        progression: {
          ...createInitialProgression(),
          upgrades: {
            scale: 5,
            stripper: 0,
            baler: 0,
            crusher: 0,
            foundry: 0,
            forklift: 0,
            intake: 0,
            negotiation: 0,
          },
        },
      });

      useGameStore.getState().sellScaleLoad();
      const after = useGameStore.getState();
      expect(after.items).toHaveLength(0);
      expect(after.progression.stats.piecesSold).toBe(1);
      expect(after.progression.stats.kgSold).toBe(10);
      expect(after.progression.stats.soldKgByGrade.copper_pipe).toBe(10);
      expect(after.progression.stats.earnings).toBeCloseTo(upgraded.estimatedValue, 2);
    });

    it('awards the level-up cash bonus through syncProgression exactly once', () => {
      const progression = createInitialProgression();
      useGameStore.setState({
        cash: 1000,
        xp: 150,
        progression: { ...progression, lastKnownLevel: 1 },
      });

      useGameStore.getState().syncProgression();
      const after = useGameStore.getState();
      expect(after.cash).toBe(1150);
      expect(after.progression.lastKnownLevel).toBe(2);

      useGameStore.getState().syncProgression();
      expect(useGameStore.getState().cash).toBe(1150);
    });
  });
});
