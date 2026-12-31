import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MATERIAL_REGISTRY } from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  migrateV8ToV9,
  validateSavePayload,
  type SaveDataV8,
} from '../saveSystem';
import {
  SHIFT_DURATION_SECONDS,
  UPGRADE_SPECS,
  applySaleToContracts,
  applyForecastToMultipliers,
  generateContractsForDay,
  generateMarketForecast,
  createInitialUpgrades,
  getUpgradeCost,
  type MillContract,
} from '../simulatorSystems';
import { SCALE_ZONE, YARD_BOUNDS, useGameStore } from '../store';
import { createInitialVehicleCrusherState } from '../vehicleCrusher';
import { createInitialForkliftState } from '../forklift';
import { createInitialFoundryState } from '../foundry';
import { resolveYardCircleCollision } from '../yardCollision';
import { WIRE_STRIPPER_POS, officeLocalToWorld } from '../yardLayout';

describe('Simulator Core Systems (Upgrades, Contracts, Shifts, Collisions & v9 Save)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  beforeEach(async () => {
    // Pin the calendar: the daily challenge is keyed to the local date, and on
    // some days (e.g. Dec 31, 2026) its reward lands at END SHIFT and moves cash.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 12, 0, 0));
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
    expect(useGameStore.getState().dailyStats.operatingExpenses).toBe(0);
    expect(useGameStore.getState().dailyStats.capitalInvestments).toBeCloseTo(lv1Cost, 2);

    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(true);
    expect(useGameStore.getState().purchaseUpgrade('stripper_motor')).toBe(true);
    expect(useGameStore.getState().upgrades.stripper_motor).toBe(spec.maxLevel);
    expect(useGameStore.getState().dailyStats.operatingExpenses).toBe(0);
    expect(useGameStore.getState().dailyStats.capitalInvestments).toBe(960);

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
      // Over-delivery (10 kg on an 8 kg order) earns bonus on delivered kg.
      Math.round(10 * MATERIAL_REGISTRY.copper_pipe.basePricePerKg * multipliers.copper_pipe * 0.25 * 100) /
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

  it('weights crushed-shell contract credit by compaction quality while preserving legacy saves', () => {
    const contract: MillContract = {
      id: 'ctr_test_shell',
      buyerName: 'Test Mill',
      title: 'Crushed Car Cube Quota',
      targetGrade: 'crushed_vehicle_shell',
      targetKg: 100,
      deliveredKg: 0,
      bonusPct: 22,
      repReward: 15,
      daysLeft: 4,
      completed: false,
    };
    const baseItem = {
      id: 'shell_cube',
      grade: 'crushed_vehicle_shell' as const,
      weightKg: 100,
      position: [0, 0.2, 0] as [number, number, number],
      rotationY: 0,
      zone: 'scale' as const,
      sortedBonus: false,
    };
    const multipliers = useGameStore.getState().marketMultipliers;
    const low = applySaleToContracts([contract], [{
      ...baseItem,
      crushedShellMeta: { compressionQualityPct: 60 } as never,
    }], multipliers, 0);
    expect(low.updatedContracts[0].deliveredKg).toBe(80);
    expect(low.updatedContracts[0].completed).toBe(false);

    const high = applySaleToContracts([contract], [{
      ...baseItem,
      crushedShellMeta: { compressionQualityPct: 94 } as never,
    }], multipliers, 0);
    expect(high.updatedContracts[0].deliveredKg).toBe(104); // actual credited kg, not capped at target
    expect(high.updatedContracts[0].completed).toBe(true);

    const legacy = applySaleToContracts([contract], [baseItem], multipliers, 0);
    expect(legacy.updatedContracts[0].completed).toBe(true);
  });

  it('closes shift with EOD accounting summary and starts next shift cleanly', () => {
    // Close today's date-seeded daily challenge so its reward cannot change the totals.
    useGameStore.setState((s) => ({
      dailyChallengeMeta: { ...s.dailyChallengeMeta, completedDate: s.dailyChallenge?.date ?? null },
    }));
    useGameStore.setState({
      dayNumber: 1,
      cash: 1000,
      dailyStats: {
        grossSales: 420,
        scrapPurchases: 120,
        vehiclePurchases: 0,
        operatingExpenses: 30,
        capitalInvestments: 0,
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
    // $420 gross clears day 1's 1-star quota: the bell bonus is paid on top (v1 content).
    expect(mid.endOfDaySummary!.stars).toBe(1);
    const bonus = mid.endOfDaySummary!.shiftBonusCash!;
    expect(bonus).toBeGreaterThan(0);
    expect(mid.cash).toBeCloseTo(980 + bonus, 2);
    expect(mid.endOfDaySummary!.netProfit).toBeCloseTo(420 + bonus - 120 - 30 - 20, 2);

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
  });
  it('generates the same mill contracts for the same shift, reputation and refresh salt', () => {
    const first = generateContractsForDay(7, 42, [], 0);
    const replay = generateContractsForDay(7, 42, [], 0);
    expect(replay).toEqual(first);
    expect(first).toHaveLength(2);
    expect(new Set(first.map((contract) => contract.id)).size).toBe(2);

    const withExisting = generateContractsForDay(7, 42, [first[0]], 0);
    expect(withExisting[0]).toEqual(first[0]);
    expect(withExisting).toHaveLength(2);

    const refreshedA = generateContractsForDay(7, 42, [], 2751);
    const refreshedB = generateContractsForDay(7, 42, [], 2751);
    expect(refreshedB).toEqual(refreshedA);
  });

  it('uses deterministic defaults when no economy seed is supplied', () => {
    const current = useGameStore.getState().marketMultipliers;
    const firstForecast = generateMarketForecast(current);
    const secondForecast = generateMarketForecast(current);
    expect(secondForecast).toEqual(firstForecast);

    const firstNext = applyForecastToMultipliers(current, firstForecast);
    const secondNext = applyForecastToMultipliers(current, firstForecast);
    expect(secondNext).toEqual(firstNext);
  });

  it('keeps market forecasts and their daily multiplier drift deterministic', () => {
    const current = useGameStore.getState().marketMultipliers;
    const forecastA = generateMarketForecast(current, 8);
    const forecastB = generateMarketForecast(current, 8);
    expect(forecastB).toEqual(forecastA);
    expect(forecastA).toHaveLength(3);

    const nextA = applyForecastToMultipliers(current, forecastA, 9);
    const nextB = applyForecastToMultipliers(current, forecastA, 9);
    expect(nextB).toEqual(nextA);
  });

});
