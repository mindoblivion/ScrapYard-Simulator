import { beforeEach, describe, expect, it } from 'vitest';
import { MATERIAL_LIST, type MetalGradeId } from '../materials';
import {
  GOAL_LADDER,
  UPGRADE_TRACKS,
  createInitialProgression,
  createInitialStats,
  getGoalProgress,
  getNextGoal,
  getUnlockingGoal,
  getUpgradeCost,
  getUpgradeEffects,
  isGoalComplete,
  isTrackUnlocked,
} from '../progression';
import {
  CREW_ROLES,
  createInitialCrewState,
  getCrewEffects,
  getHireCost,
  type CrewState,
} from '../crew';
import {
  calculateBalerCompressionOutcome,
  createInitialHydraulicBalerState,
  type BalerLoadedItem,
} from '../hydraulicBaler';
import { calculateCrusherOutcome, createInitialVehicleCrusherState } from '../vehicleCrusher';
import {
  createInitialForkliftState,
  updateForkliftKinematics,
} from '../forklift';
import { createInitialFoundryState } from '../foundry';
import { createInitialWireStripperState } from '../wireStripper';
import { generateCustomerDelivery } from '../customers';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
} from '../saveSystem';
import { useGameStore } from '../store';
import type { ScrapItemState } from '../saveSystem';

function makeScaleItem(id = 'crew_sale_item'): ScrapItemState {
  return {
    id,
    grade: 'copper_pipe',
    weightKg: 10,
    position: [0, 0.24, -2.5],
    rotationY: 0,
    zone: 'scale',
    sortedBonus: false,
    owner: 'player',
    contaminationRate: 0,
    contaminationType: 'none',
  };
}

function sellOnce(crew: CrewState): number {
  useGameStore.setState({
    cash: 0,
    items: [makeScaleItem(`sale_${Math.random().toString(36).slice(2)}`)],
    marketMultipliers: { ...ALL_ONE },
    progression: createInitialProgression(),
    crew,
  });
  useGameStore.getState().sellScaleLoad();
  return useGameStore.getState().cash;
}

const ALL_ONE = Object.fromEntries(
  MATERIAL_LIST.map((mat) => [mat.id, 1])
) as Record<MetalGradeId, number>;

const YARD_BOUNDS = { minX: -9.8, maxX: 14.8, minZ: -9.8, maxZ: 9.8 };

function aluminumBaleLoad(): BalerLoadedItem[] {
  return [
    {
      itemId: 'can_a',
      grade: 'aluminum_can',
      weightKg: 3,
      contaminationRate: 0,
      contaminationType: 'none',
      inputValueAtLoad: 6,
    },
    {
      itemId: 'can_b',
      grade: 'aluminum_can',
      weightKg: 3,
      contaminationRate: 0,
      contaminationType: 'none',
      inputValueAtLoad: 6,
    },
    {
      itemId: 'can_c',
      grade: 'aluminum_can',
      weightKg: 3,
      contaminationRate: 0,
      contaminationType: 'none',
      inputValueAtLoad: 6,
    },
  ];
}

describe('Phase 6 — Yard goals, expanded upgrades & crew', () => {
  beforeEach(() => {
    useGameStore.setState({
      cash: 5000,
      xp: 0,
      reputation: 10,
      items: [],
      marketMultipliers: { ...ALL_ONE },
      progression: createInitialProgression(),
      crew: createInitialCrewState(),
      careerTab: 'contracts',
      contractsModalOpen: false,
    });
  });

  describe('1. Goal ladder', () => {
    it('defines an ordered, uniquely identified career spine', () => {
      expect(GOAL_LADDER.length).toBeGreaterThanOrEqual(10);
      expect(new Set(GOAL_LADDER.map((g) => g.id)).size).toBe(GOAL_LADDER.length);
      for (const goal of GOAL_LADDER) {
        expect(goal.target).toBeGreaterThan(0);
        expect(goal.rewardCash).toBeGreaterThan(0);
        expect(goal.rewardXp).toBeGreaterThan(0);
      }
    });

    it('derives progress from lifetime stats and career XP', () => {
      const stats = {
        ...createInitialStats(),
        piecesSold: 4,
        soldKgByGrade: { ...createInitialStats().soldKgByGrade, aluminum_can: 20 },
      };
      const first = GOAL_LADDER[0];
      const second = GOAL_LADDER[1];
      expect(getGoalProgress(first, stats, 0)).toBe(4);
      expect(isGoalComplete(first, stats, 0)).toBe(false);
      expect(getGoalProgress(second, stats, 0)).toBe(20);

      const boss = GOAL_LADDER.find((g) => g.id === 'goal_yard_boss')!;
      expect(isGoalComplete(boss, createInitialStats(), 1400)).toBe(true);
      expect(isGoalComplete(boss, createInitialStats(), 1399)).toBe(false);
    });

    it('walks the ladder in order and reports the unlocking goal for a track', () => {
      expect(getNextGoal([])?.id).toBe(GOAL_LADDER[0].id);
      expect(getNextGoal([GOAL_LADDER[0].id])?.id).toBe(GOAL_LADDER[1].id);
      expect(getNextGoal(GOAL_LADDER.map((g) => g.id))).toBeNull();

      const baler = UPGRADE_TRACKS.find((t) => t.id === 'baler')!;
      expect(getUnlockingGoal('baler')?.id).toBe(baler.unlockGoalId);
      expect(isTrackUnlocked('scale', [])).toBe(true);
      expect(isTrackUnlocked('baler', [])).toBe(false);
      expect(isTrackUnlocked('baler', ['goal_first_payday'])).toBe(true);
    });

    it('pays a completed goal once and unlocks its upgrade track', () => {
      useGameStore.setState({
        cash: 0,
        xp: 0,
        reputation: 10,
        progression: {
          ...createInitialProgression(),
          stats: { ...createInitialStats(), piecesSold: 10 },
        },
      });

      expect(useGameStore.getState().claimGoal('goal_first_payday')).toBe(true);
      const after = useGameStore.getState();
      expect(after.cash).toBe(300);
      expect(after.xp).toBe(40);
      expect(after.reputation).toBe(12);
      expect(after.progression.claimedGoals).toContain('goal_first_payday');
      expect(after.progression.stats.goalsCompleted).toBe(1);
      expect(isTrackUnlocked('baler', after.progression.claimedGoals)).toBe(true);

      expect(useGameStore.getState().claimGoal('goal_first_payday')).toBe(false);
      expect(useGameStore.getState().cash).toBe(300);
    });

    it('refuses to pay an incomplete goal', () => {
      expect(useGameStore.getState().claimGoal('goal_ten_grand')).toBe(false);
      expect(useGameStore.getState().progression.claimedGoals).toHaveLength(0);
    });
  });

  describe('2. Expanded upgrade tracks', () => {
    it('registers eight tracks and reports combined effects', () => {
      expect(UPGRADE_TRACKS).toHaveLength(8);
      const effects = getUpgradeEffects({
        scale: 5,
        stripper: 2,
        baler: 3,
        crusher: 4,
        foundry: 1,
        forklift: 2,
        intake: 5,
        negotiation: 2,
      });
      expect(effects.saleMultiplier).toBeCloseTo(1.1, 5);
      expect(effects.balerQualityBonusPct).toBe(6);
      expect(effects.crusherRecoveryBonusPct).toBeCloseTo(4.8, 5);
      expect(effects.forkliftSpeedMultiplier).toBeCloseTo(1.1, 5);
      expect(effects.forkliftCapacityMultiplier).toBeCloseTo(1.12, 5);
      expect(effects.deliveryItemBonus).toBe(2);
    });

    it('blocks a locked track until its goal is claimed, then allows purchase', () => {
      useGameStore.setState({
        cash: 100000,
        progression: createInitialProgression(),
      });
      expect(useGameStore.getState().buyUpgrade('crusher')).toBe(false);
      expect(useGameStore.getState().progression.upgrades.crusher).toBe(0);

      useGameStore.setState({
        cash: 100000,
        progression: {
          ...createInitialProgression(),
          claimedGoals: ['goal_aluminum_rush'],
        },
      });
      const cost = getUpgradeCost('crusher', 0);
      expect(useGameStore.getState().buyUpgrade('crusher')).toBe(true);
      expect(useGameStore.getState().progression.upgrades.crusher).toBe(1);
      expect(useGameStore.getState().cash).toBe(100000 - cost);
    });

    it('improves baler bale grade with the Power Unit upgrade', () => {
      const base = calculateBalerCompressionOutcome(aluminumBaleLoad(), 2400, 100, 0, 0);
      const upgraded = calculateBalerCompressionOutcome(aluminumBaleLoad(), 2400, 100, 0, 10);
      expect(upgraded.compressionQualityPct).toBeGreaterThan(base.compressionQualityPct);
      expect(upgraded.qualityPriceFactor).toBeGreaterThanOrEqual(base.qualityPriceFactor);
    });

    it('recovers more metal from a crushed shell with the Platen Refit upgrade', () => {
      const shell = {
        id: 'shell_test',
        modelName: 'Test Sedan',
        vinShort: 'TEST123',
        paintColor: '#888888',
        shellRemainingWeightKg: 700,
        shellComposition: {
          steelKg: 420,
          aluminumKg: 120,
          copperKg: 20,
          nonMetallicKg: 140,
        },
        fluids: { oilDrained: true, coolantDrained: true },
      } as unknown as Parameters<typeof calculateCrusherOutcome>[0];

      const base = calculateCrusherOutcome(shell, 'standard_cube', 100, 0);
      const upgraded = calculateCrusherOutcome(shell, 'standard_cube', 100, 12);
      expect(upgraded.crushedWeightKg).toBeGreaterThanOrEqual(base.crushedWeightKg);
    });

    it('raises forklift top speed and pickup capacity with the Tune-Up upgrade', () => {
      const base = {
        ...createInitialForkliftState(),
        isMounted: true,
        engineRunning: true,
        parkingBrake: false,
        fuelLiters: 40,
      };
      const inputs = {
        throttle: 1,
        steer: 0,
        brake: false,
        forkRaise: false,
        forkLower: false,
        tiltFwd: false,
        tiltBack: false,
      };
      const slow = updateForkliftKinematics(base, inputs, 1, YARD_BOUNDS);
      const fast = updateForkliftKinematics(base, inputs, 1, YARD_BOUNDS, {
        speedMultiplier: 1.25,
      });
      expect(fast.speed).toBeGreaterThan(slow.speed);
    });

    it('applies the Power Unit upgrade to the bale produced by the live baler cycle', () => {
      const prog = createInitialProgression();
      useGameStore.setState({
        cash: 5000,
        progression: {
          ...prog,
          claimedGoals: ['goal_first_payday'],
          upgrades: { ...prog.upgrades, baler: 5 },
        },
        hydraulicBaler: {
          ...createInitialHydraulicBalerState(),
          doorState: 'closed',
          doorLocked: true,
          hydraulicPowerOn: true,
          targetPressurePsi: 2400,
          loadedItems: aluminumBaleLoad(),
          conditionPct: 100,
        },
      });

      expect(useGameStore.getState().startBalerCompression()).toBe(true);
      for (
        let i = 0;
        i < 500 && !useGameStore.getState().hydraulicBaler.uncollectedBale;
        i += 1
      ) {
        useGameStore.getState().tickHydraulicBaler(0.1);
      }

      const bale = useGameStore.getState().hydraulicBaler.uncollectedBale;
      expect(bale).not.toBeNull();
      expect(bale!.compressionQualityPct).toBe(100);
      expect(bale!.compressionQuality).toBe('Mill Grade A');
    });

    it('adds extra delivery pieces from the Gate Dispatch Desk upgrade', () => {
      const plain = generateCustomerDelivery(3, 20, { ...ALL_ONE }, 'regular', 0);
      const bigger = generateCustomerDelivery(3, 20, { ...ALL_ONE }, 'regular', 2);
      expect(plain.worldItems).toHaveLength(3);
      expect(bigger.worldItems).toHaveLength(5);
    });
  });

  describe('3. Crew hiring', () => {
    it('prices hires by role and escalates with each hand', () => {
      expect(CREW_ROLES).toHaveLength(3);
      expect(getHireCost('sorter', 0)).toBe(450);
      expect(getHireCost('sorter', 1)).toBe(800);
      expect(getHireCost('sorter', 3)).toBe(0);
    });

    it('hires hands, charges cash and applies their effects', () => {
      useGameStore.setState({ cash: 5000, crew: createInitialCrewState() });
      expect(useGameStore.getState().hireCrew('sorter')).toBe(true);
      expect(useGameStore.getState().crew.hands.sorter).toBe(1);
      expect(useGameStore.getState().cash).toBe(5000 - 450);
      expect(getCrewEffects(useGameStore.getState().crew).scalePayoutBonusPct).toBe(4);

      expect(useGameStore.getState().hireCrew('mechanic')).toBe(true);
      expect(getCrewEffects(useGameStore.getState().crew).serviceCostMultiplier).toBeCloseTo(
        0.75,
        5
      );

      expect(useGameStore.getState().hireCrew('scout')).toBe(true);
      expect(getCrewEffects(useGameStore.getState().crew).deliveryItemBonus).toBe(1);
      expect(useGameStore.getState().crew.totalHires).toBe(3);
    });

    it('pays the Sorting Hand bonus on a real scale sale', () => {
      const base = sellOnce(createInitialCrewState());
      const withSorter = sellOnce({
        hands: { sorter: 1, mechanic: 0, scout: 0 },
        totalHires: 1,
      });
      expect(base).toBeGreaterThan(0);
      expect(withSorter).toBeCloseTo(base * 1.04, 2);
    });

    it('refuses to hire past the role cap or without cash', () => {
      useGameStore.setState({
        cash: 100,
        crew: { hands: { sorter: 0, mechanic: 0, scout: 0 }, totalHires: 0 },
      });
      expect(useGameStore.getState().hireCrew('scout')).toBe(false);

      useGameStore.setState({
        cash: 100000,
        crew: { hands: { sorter: 3, mechanic: 0, scout: 0 }, totalHires: 3 },
      });
      expect(useGameStore.getState().hireCrew('sorter')).toBe(false);
      expect(useGameStore.getState().crew.hands.sorter).toBe(3);
    });
  });

  describe('4. Save schema v10', () => {
    it('migrates a v9 payload, defaulting crew and goal state losslessly', () => {
      const legacyProgression = {
        ...createInitialProgression(),
        claimedGoals: undefined,
        upgrades: { scale: 2 },
        stats: { ...createInitialStats(), piecesSold: 7 },
      };
      const v9Data = {
        cash: 640,
        reputation: 14,
        xp: 200,
        dayNumber: 4,
        totalKgSold: 120,
        totalSalesCount: 9,
        playerPosition: [0, 0, 5.5],
        playerYaw: 0,
        playerPitch: 0,
        cameraMode: 'fps',
        equippedTool: 'hands',
        heldItemId: null,
        marketMultipliers: { ...ALL_ONE },
        items: [],
        activeCustomer: null,
        purchaseHistory: [],
        wireStripper: createInitialWireStripperState(),
        hydraulicBaler: createInitialHydraulicBalerState(),
        activeVehicle: null,
        dismantlingJob: null,
        stagedShells: [],
        vehicleHistory: [],
        vehicleCrusher: createInitialVehicleCrusherState(),
        forklift: createInitialForkliftState(),
        foundry: createInitialFoundryState(),
        progression: legacyProgression,
        settings: { fpsCap: 60, soundEnabled: true, hapticsEnabled: true, lookSensitivity: 1 },
      };
      const payload = {
        schemaVersion: 9,
        savedAtIso: new Date().toISOString(),
        checksum: computeSaveChecksum(v9Data),
        data: v9Data,
      };

      const migrated = validateSavePayload(payload);
      expect(migrated).not.toBeNull();
      expect(migrated!.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      expect(migrated!.data.cash).toBe(640);
      expect(migrated!.data.crew).toEqual(createInitialCrewState());
      expect(migrated!.data.progression.claimedGoals).toEqual([]);
      expect(migrated!.data.progression.upgrades.scale).toBe(2);
      expect(migrated!.data.progression.upgrades.baler).toBe(0);
      expect(migrated!.data.progression.stats.piecesSold).toBe(7);
      expect(migrated!.data.progression.stats.goalsCompleted).toBe(0);
    });
  });
});
