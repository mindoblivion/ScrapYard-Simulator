import { beforeEach, describe, expect, it } from 'vitest';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
} from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  migrateV8ToV9,
  migrateV9ToV10,
  validateSavePayload,
  type SaveDataV8,
} from '../saveSystem';
import {
  HOT_COMMODITY_BONUS_PCT,
  SHIFT_DURATION_SECONDS,
  UPGRADE_SPECS,
  applySaleToContracts,
  createDailyGoalForDay,
  createInitialUpgrades,
  getUpgradeCost,
  getYardRankInfo,
  pickHotCommodityForDay,
  updateDailyGoalProgress,
  type MillContract,
} from '../simulatorSystems';
import {
  SCALE_ZONE,
  YARD_BOUNDS,
  calculateScaleSummary,
  useGameStore,
} from '../store';
import { createInitialVehicleCrusherState } from '../vehicleCrusher';
import { createInitialForkliftState } from '../forklift';
import { createInitialFoundryState } from '../foundry';
import { resolveYardCircleCollision } from '../yardCollision';
import { WIRE_STRIPPER_POS, officeLocalToWorld } from '../yardLayout';

describe('Simulator Core Systems (Upgrades, Contracts, Shifts, Ranks, Goals & v10 Save)', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('purchases station upgrades up to maxLevel, deducts cash, and increases XP', () => {
    const spec = UPGRADE_SPECS.find((u) => u.id === 'stripper_motor')!;
    useGameStore.setState({ cash: 2000, xp: 0 });

    const lv1Cost = getUpgradeCost(spec, 0);
    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(true);
    expect(useGameStore.getState().upgrades.stripper_motor).toBe(1);
    expect(useGameStore.getState().cash).toBeCloseTo(2000 - lv1Cost, 2);
    expect(useGameStore.getState().xp).toBe(25);
    expect(useGameStore.getState().dailyStats.operatingExpenses).toBeCloseTo(lv1Cost, 2);

    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(true);
    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(true);
    expect(useGameStore.getState().upgrades.stripper_motor).toBe(spec.maxLevel);

    // Reject beyond max level
    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(false);
    expect(useGameStore.getState().upgrades.stripper_motor).toBe(spec.maxLevel);
  });

  it('prevents purchasing upgrades with insufficient funds', () => {
    useGameStore.setState({ cash: 25, upgrades: createInitialUpgrades() });
    const bought = useGameStore.getState().purchaseUpgrade('foundry_coils');
    expect(bought).toBe(false);
    expect(useGameStore.getState().upgrades.foundry_coils).toBe(0);
    expect(useGameStore.getState().cash).toBe(25);
  });

  it('tracks mill contracts and pays bonus cash & reputation upon scale sale completion', () => {
    const contract: MillContract = {
      id: 'ctr_test_cu',
      buyerName: 'Test Mill',
      title: 'Copper Pipe Quota',
      targetGrade: 'copper_pipe',
      targetKg: 8,
      deliveredKg: 0,
      bonusPct: 25,
      repReward: 10,
      daysLeft: 3,
      completed: false,
    };

    const multipliers = useGameStore.getState().marketMultipliers;
    const itemA = {
      id: 'cu_scale_a',
      grade: 'copper_pipe' as const,
      weightKg: 10,
      position: [SCALE_ZONE.center[0], 0.25, SCALE_ZONE.center[2]] as [number, number, number],
      rotationY: 0,
      zone: 'scale' as const,
      sortedBonus: false,
    };

    const preview = applySaleToContracts([contract], [itemA], multipliers, 0);
    expect(preview.updatedContracts[0].completed).toBe(true);
    expect(preview.completedTitles.length).toBe(1);
    const expectedBonus =
      Math.round(8 * MATERIAL_REGISTRY.copper_pipe.basePricePerKg * multipliers.copper_pipe * 0.25 * 100) /
      100;
    expect(preview.bonusCash).toBeCloseTo(expectedBonus, 2);
    expect(preview.bonusRep).toBe(10);

    // Full store integration
    const startCash = 500;
    const startRep = 12;
    useGameStore.setState({
      cash: startCash,
      reputation: startRep,
      contracts: [contract],
      items: [itemA],
    });
    useGameStore.getState().sellScaleLoad();

    const after = useGameStore.getState();
    expect(after.contracts[0].completed).toBe(true);
    expect(after.dailyStats.contractsCompleted).toBe(1);
    expect(after.dailyStats.kgSold).toBeCloseTo(10, 1);
    expect(after.reputation).toBeGreaterThanOrEqual(startRep + 10);
    expect(after.cash).toBeGreaterThan(startCash + expectedBonus);
  });

  it('closes shift with EOD accounting summary and starts next shift cleanly', () => {
    useGameStore.setState({
      dayNumber: 1,
      cash: 1000,
      dailyStats: {
        grossSales: 420,
        scrapPurchases: 120,
        vehiclePurchases: 0,
        operatingExpenses: 30,
        itemsSoldCount: 6,
        kgSold: 54,
        contractsCompleted: 1,
      },
      marketForecast: [
        { grade: 'bare_bright_copper', deltaPct: 18, headline: 'Copper surge (+18%)' },
      ],
    });

    useGameStore.getState().endCurrentShift();
    const mid = useGameStore.getState();
    expect(mid.endOfDayModalOpen).toBe(true);
    expect(mid.endOfDaySummary).not.toBeNull();
    expect(mid.endOfDaySummary!.upkeepCharged).toBe(20);
    expect(mid.cash).toBeCloseTo(980, 2);
    expect(mid.endOfDaySummary!.netProfit).toBeCloseTo(420 - 120 - 30 - 20, 2);

    const oldCu = mid.marketMultipliers.bare_bright_copper;
    useGameStore.getState().startNextShift();
    const next = useGameStore.getState();
    expect(next.endOfDayModalOpen).toBe(false);
    expect(next.endOfDaySummary).toBeNull();
    expect(next.dayNumber).toBe(2);
    expect(next.shiftTimeRemainingSec).toBe(SHIFT_DURATION_SECONDS);
    expect(next.dailyStats.grossSales).toBe(0);
    expect(next.marketMultipliers.bare_bright_copper).toBeGreaterThan(oldCu);
  });

  it('resolves solid yard collisions while keeping doorways and open yard passable', () => {
    // Open central yard remains unchanged
    const [ox, oz] = resolveYardCircleCollision(0, 0, 0.42, YARD_BOUNDS);
    expect(ox).toBeCloseTo(0, 4);
    expect(oz).toBeCloseTo(0, 4);

    // Yard office shed front doorway (shed-local z~2.1 on the door wall) remains open
    const [doorX, doorZ] = officeLocalToWorld(0, 2.1);
    const [dx, dz] = resolveYardCircleCollision(doorX, doorZ, 0.42, YARD_BOUNDS);
    expect(dx).toBeCloseTo(doorX, 2);
    expect(dz).toBeCloseTo(doorZ, 2);

    // Wire stripper solid bench pushes player out
    const [sx, , sz] = WIRE_STRIPPER_POS;
    const [wx, wz] = resolveYardCircleCollision(sx, sz, 0.42, YARD_BOUNDS);
    const outsideStripper = wx < sx - 1.15 || wx > sx + 1.15 || wz < sz - 1.55 || wz > sz + 1.55;
    expect(outsideStripper).toBe(true);

    // Clamps inside yard bounds
    const [bx, bz] = resolveYardCircleCollision(99, -99, 0.95, YARD_BOUNDS);
    expect(bx).toBeLessThanOrEqual(YARD_BOUNDS.maxX - 0.95 + 0.001);
    expect(bz).toBeGreaterThanOrEqual(YARD_BOUNDS.minZ + 0.95 - 0.001);
  });

  it('migrates v8 save payloads losslessly to schemaVersion 9 with simulator state', () => {
    const base = useGameStore.getState();
    const v8Data: SaveDataV8 = {
      cash: 1450,
      reputation: 24,
      xp: 310,
      dayNumber: 4,
      totalKgSold: 240,
      totalSalesCount: 18,
      playerPosition: [1, 0, 2],
      playerYaw: 0.4,
      playerPitch: -0.1,
      cameraMode: 'fps',
      equippedTool: 'hands',
      heldItemId: null,
      marketMultipliers: base.marketMultipliers,
      items: base.items,
      activeCustomer: null,
      purchaseHistory: [],
      wireStripper: base.wireStripper,
      hydraulicBaler: base.hydraulicBaler,
      activeVehicle: null,
      dismantlingJob: null,
      stagedShells: [],
      vehicleHistory: [],
      vehicleCrusher: createInitialVehicleCrusherState(),
      forklift: createInitialForkliftState(),
      foundry: createInitialFoundryState(),
      settings: {
        soundEnabled: true,
        hapticsEnabled: true,
        lookSensitivity: 1,
        fpsCap: 60,
      },
    };

    const rawV8 = {
      schemaVersion: 8,
      savedAtIso: new Date().toISOString(),
      checksum: computeSaveChecksum(v8Data),
      data: v8Data,
    };

    const migrated = validateSavePayload(rawV8);
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated!.data.cash).toBe(1450);
    expect(migrated!.data.dayNumber).toBe(4);
    expect(migrated!.data.upgrades.stripper_motor).toBe(0);
    expect(migrated!.data.contracts.length).toBeGreaterThan(0);
    expect(migrated!.data.shiftTimeRemainingSec).toBe(SHIFT_DURATION_SECONDS);
    expect(migrated!.data.settings.invertY).toBe(false);
    expect(migrated!.data.settings.leftHandedHud).toBe(false);

    const directV9 = migrateV8ToV9(v8Data);
    expect(directV9.marketForecast.length).toBe(3);

    const directV10 = migrateV9ToV10(directV9);
    expect(directV10.profitableStreakDays).toBe(0);
    expect(directV10.dailyGoal.target).toBeGreaterThan(0);
    expect(directV10.hotCommodity).toBe(pickHotCommodityForDay(4));
    expect(directV10.settings.graphicsQuality).toBe('high');
  });

  it('computes Yard License Ranks, Sale Bonuses, Daily Rush Goals, and Hot/Rare payouts', () => {
    expect(getYardRankInfo(0).level).toBe(1);
    expect(getYardRankInfo(0).saleBonusPct).toBe(0);
    expect(getYardRankInfo(120).level).toBe(2);
    expect(getYardRankInfo(120).saleBonusPct).toBe(3);
    expect(getYardRankInfo(2600).level).toBe(8);
    expect(getYardRankInfo(2600).saleBonusPct).toBe(21);

    const normalVal = computeEffectiveItemResaleValue(
      'brass_valve',
      10,
      useGameStore.getState().marketMultipliers
    );
    const rareVal = computeEffectiveItemResaleValue(
      'brass_valve',
      10,
      useGameStore.getState().marketMultipliers,
      { rareBonus: true }
    );
    expect(rareVal).toBeCloseTo(normalVal * 1.25, 2);

    const scaleItems = [
      {
        id: 'brass_hot_test',
        grade: 'brass_valve' as const,
        weightKg: 10,
        position: [SCALE_ZONE.center[0], 0.25, SCALE_ZONE.center[2]] as [number, number, number],
        rotationY: 0,
        zone: 'scale' as const,
        sortedBonus: false,
      },
    ];
    const baseScale = calculateScaleSummary(scaleItems, useGameStore.getState().marketMultipliers);
    const hotScale = calculateScaleSummary(
      scaleItems,
      useGameStore.getState().marketMultipliers,
      'brass_valve'
    );
    expect(hotScale.estimatedValue).toBeCloseTo(
      baseScale.estimatedValue * (1 + HOT_COMMODITY_BONUS_PCT / 100),
      2
    );

    const goal = createDailyGoalForDay(1, 2);
    expect(goal.metric).toBe('kg_sold');
    const step1 = updateDailyGoalProgress(goal, { kgSold: goal.target });
    expect(step1.justCompleted).toBe(true);
    expect(step1.updatedGoal.completed).toBe(true);

    // Store payout includes rank bonus + hot commodity + daily goal completion
    useGameStore.setState({
      cash: 100,
      xp: 300, // Lv.3 (+6% sales)
      hotCommodity: 'brass_valve',
      dailyGoal: {
        id: 'g_test',
        title: 'Sell 5 kg',
        metric: 'kg_sold',
        target: 5,
        progress: 0,
        rewardCash: 80,
        rewardXp: 45,
        completed: false,
      },
      contracts: [],
      items: scaleItems,
    });
    useGameStore.getState().sellScaleLoad();
    const after = useGameStore.getState();
    expect(after.dailyGoal.completed).toBe(true);
    expect(after.cash).toBeCloseTo(100 + hotScale.estimatedValue * 1.06 + 80, 1);
    expect(after.lastCashDelta).not.toBeNull();
  });

  it('tracks profitable streak across shifts and awards opening streak bonus', () => {
    useGameStore.setState({
      dayNumber: 1,
      cash: 500,
      profitableStreakDays: 1,
      dailyStats: {
        grossSales: 200,
        scrapPurchases: 50,
        vehiclePurchases: 0,
        operatingExpenses: 0,
        itemsSoldCount: 4,
        kgSold: 25,
        contractsCompleted: 0,
      },
      marketForecast: [],
    });

    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().profitableStreakDays).toBe(2);
    expect(useGameStore.getState().endOfDaySummary?.streakDays).toBe(2);

    const cashBeforeNext = useGameStore.getState().cash;
    useGameStore.getState().startNextShift();
    // 2 days streak => +$50 opening shift bonus
    expect(useGameStore.getState().cash).toBeCloseTo(cashBeforeNext + 50, 2);

    // Losing shift resets streak
    useGameStore.setState({
      dailyStats: {
        grossSales: 0,
        scrapPurchases: 120,
        vehiclePurchases: 0,
        operatingExpenses: 0,
        itemsSoldCount: 0,
        kgSold: 0,
        contractsCompleted: 0,
      },
    });
    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().profitableStreakDays).toBe(0);
  });
});
