import { beforeEach, describe, expect, it } from 'vitest';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  buildSaveData,
  stateFromSaveData,
  useGameStore,
} from '../store';
import { computeSaveChecksum, createSavePayload, pickNewestValidSave, SAVE_SCHEMA_VERSION, validateSavePayload } from '../saveSystem';

describe('Scrap Yard Simulator Headless Core', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('repositions a valid carried load onto the forklift after save hydration', () => {
    const state = useGameStore.getState();
    const cargo = { ...state.items[0], id: 'saved-forklift-cargo', zone: 'forklift_forks' as const };
    const forklift = {
      ...state.forklift,
      position: [3, 0, -4] as [number, number, number],
      rotationY: 0.35,
      forkHeight: 0.82,
      mastTilt: 0.12,
      carriedLoad: {
        loadType: 'crushed_cube' as const,
        itemIds: [cargo.id],
        label: 'Saved test cargo',
        totalWeightKg: 500,
        dimensionsCm: [210, 50, 140] as [number, number, number],
      },
    };
    const payload = buildSaveData({ ...state, forklift, items: [cargo] });
    const restored = stateFromSaveData(payload);
    const restoredCargo = restored.items?.find((item) => item.id === cargo.id);

    expect(restored.forklift?.carriedLoad?.itemIds).toEqual([cargo.id]);
    expect(restoredCargo?.zone).toBe('forklift_forks');
    expect(restoredCargo?.position).not.toEqual(cargo.position);
    expect(restoredCargo?.rotationY).toBe(forklift.rotationY);
  });

  it('preserves incomplete carried-load records during save hydration', () => {
    const state = useGameStore.getState();
    const forklift = {
      ...state.forklift,
      carriedLoad: {
        loadType: 'crushed_cube' as const,
        itemIds: ['missing-saved-cargo'],
        label: 'Incomplete saved cargo',
        totalWeightKg: 500,
        dimensionsCm: [210, 50, 140] as [number, number, number],
      },
    };
    const payload = buildSaveData({ ...state, forklift, items: [] });
    const restored = stateFromSaveData(payload);

    expect(restored.forklift?.carriedLoad?.itemIds).toEqual(['missing-saved-cargo']);
    expect(restored.items).toEqual([]);
  });

  it('picks up scrap, places onto scale, and sells for profit', () => {
    const startCash = useGameStore.getState().cash;
    const target = useGameStore.getState().items[0];
    expect(target).toBeDefined();

    useGameStore.getState().pickupScrap(target.id);
    expect(useGameStore.getState().heldItemId).toBe(target.id);

    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);
    expect(useGameStore.getState().heldItemId).toBeNull();

    const updatedItem = useGameStore
      .getState()
      .items.find((i) => i.id === target.id);
    expect(updatedItem?.zone).toBe('scale');

    const summary = calculateScaleSummary(
      useGameStore.getState().items,
      useGameStore.getState().marketMultipliers
    );
    expect(summary.count).toBe(1);
    expect(summary.totalWeightKg).toBeCloseTo(target.weightKg, 1);

    useGameStore.getState().sellScaleLoad();
    const after = useGameStore.getState();
    expect(after.cash).toBeGreaterThan(startCash);
    expect(after.totalSalesCount).toBe(1);
    expect(after.items.find((i) => i.id === target.id)).toBeUndefined();
  });

  it('awards +15% sorted bonus when placed into matching bin first', () => {
    const copper = useGameStore
      .getState()
      .items.find((i) => i.grade === 'copper_pipe');
    expect(copper).toBeDefined();
    const copperBin = SORTING_BINS.find((b) => b.grade === 'copper_pipe')!;

    useGameStore.getState().pickupScrap(copper!.id);
    useGameStore
      .getState()
      .placeHeldScrap([copperBin.center[0], 0.2, copperBin.center[2]]);

    const sortedCopper = useGameStore
      .getState()
      .items.find((i) => i.id === copper!.id);
    expect(sortedCopper?.sortedBonus).toBe(true);
  });

  it('flags recovery when only the inactive IndexedDB copy survives', () => {
    const data = { cash: 725, items: [] };
    const inactiveCopy = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAtIso: '2026-12-11T10:00:00.000Z',
      checksum: computeSaveChecksum(data),
      data,
    };

    const picked = pickNewestValidSave([null, null, inactiveCopy, null]);

    expect(picked.payload?.data.cash).toBe(725);
    expect(picked.index).toBe(2);
    expect(picked.usedBackup).toBe(true);
  });

  it('flags recovery when a newer inactive save beats the active save by timestamp', () => {
    const makePayload = (cash: number, savedAtIso: string) => {
      const data = { cash, items: [] };
      return {
        schemaVersion: SAVE_SCHEMA_VERSION,
        savedAtIso,
        checksum: computeSaveChecksum(data),
        data,
      };
    };
    const activeCopy = makePayload(100, '2026-12-11T10:00:00.000Z');
    const newerInactiveCopy = makePayload(250, '2026-12-11T10:01:00.000Z');

    const picked = pickNewestValidSave([activeCopy, null, newerInactiveCopy]);

    expect(picked.payload?.data.cash).toBe(250);
    expect(picked.index).toBe(2);
    expect(picked.usedBackup).toBe(true);
  });

  it('flags recovery when the primary save is corrupt and a backup is selected', () => {
    const data = { cash: 400, items: [] };
    const backup = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAtIso: '2026-12-11T10:00:00.000Z',
      checksum: computeSaveChecksum(data),
      data,
    };
    const corruptPrimary = { ...backup, checksum: 'bad-checksum' };

    const picked = pickNewestValidSave([corruptPrimary, backup]);

    expect(picked.payload?.data.cash).toBe(400);
    expect(picked.index).toBe(1);
    expect(picked.usedBackup).toBe(true);
  });

  it('migrates a valid v10 save to v11 without resetting player XP or market rates', () => {
    const legacyData = {
      cash: 2450,
      xp: 875,
      items: [],
      marketMultipliers: { aluminum_can: 1.35 },
    };
    const legacyPayload = {
      schemaVersion: 10,
      savedAtIso: '2026-12-01T12:00:00.000Z',
      checksum: computeSaveChecksum(legacyData),
      data: legacyData,
    };

    const migrated = validateSavePayload(legacyPayload);

    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.cash).toBe(2450);
    expect(migrated?.data.xp).toBe(875);
    expect(migrated?.data.shiftStartXp).toBe(875);
    expect(migrated?.data.marketMultipliers.aluminum_can).toBe(1.35);
    expect(migrated?.data.marketMultipliers.copper_pipe).toBe(1);
    expect(migrated?.data.yardRank).toBeDefined();
    expect(migrated?.data.dailyStreak).toBeDefined();
  });

  it('spawns walk-in delivery lots at gate and validates save checksums', () => {
    const initialCount = useGameStore.getState().items.length;
    useGameStore.getState().spawnGateDropoff();
    expect(useGameStore.getState().items.length).toBeGreaterThanOrEqual(initialCount + 3);
    expect(useGameStore.getState().activeCustomer).not.toBeNull();
    expect(useGameStore.getState().dayNumber).toBe(1); // calling a customer no longer advances the day (was a bug)

    const s = useGameStore.getState();
    const payload = createSavePayload({
      cash: s.cash,
      reputation: s.reputation,
      xp: s.xp,
      dayNumber: s.dayNumber,
      totalKgSold: s.totalKgSold,
      totalSalesCount: s.totalSalesCount,
      playerPosition: s.playerPosition,
      playerYaw: s.playerYaw,
      playerPitch: s.playerPitch,
      cameraMode: s.cameraMode,
      equippedTool: s.equippedTool,
      heldItemId: s.heldItemId,
      marketMultipliers: s.marketMultipliers,
      items: s.items,
      activeCustomer: s.activeCustomer,
      purchaseHistory: s.purchaseHistory,
      wireStripper: s.wireStripper,
      hydraulicBaler: s.hydraulicBaler,
      activeVehicle: s.activeVehicle,
      dismantlingJob: s.dismantlingJob,
      stagedShells: s.stagedShells,
      vehicleHistory: s.vehicleHistory,
      vehicleCrusher: s.vehicleCrusher,
      forklift: s.forklift,
      foundry: s.foundry,
      upgrades: s.upgrades,
      contracts: s.contracts,
      shiftTimeRemainingSec: s.shiftTimeRemainingSec,
      dailyStats: s.dailyStats,
      marketForecast: s.marketForecast,
      shiftGuideDismissed: s.shiftGuideDismissed,
      settings: s.settings,
    });

    expect(validateSavePayload(payload)).not.toBeNull();
    const tampered = { ...payload, data: { ...payload.data, cash: 999999 } };
    expect(validateSavePayload(tampered)).toBeNull();
  });
});
