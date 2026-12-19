import { beforeEach, describe, expect, it } from 'vitest';
import {
  SCALE_ZONE,
  SORTING_BINS,
  buildSaveData,
  calculateScaleSummary,
  stateFromSaveData,
  useGameStore,
} from '../store';
import { createSavePayload, validateSavePayload } from '../saveSystem';

describe('Scrap Yard Simulator Headless Core', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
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

  it('remembers a repeat seller across the save round-trip', () => {
    useGameStore.setState({ cash: 100000 });
    useGameStore.getState().spawnGateDropoff('regular');
    const customer = useGameStore.getState().activeCustomer;
    expect(customer).not.toBeNull();

    useGameStore.getState().acceptCustomerAsking();
    const after = useGameStore.getState();
    const entry = after.customerMemory[customer!.customerKey];
    expect(entry).toBeDefined();
    expect(entry.visits).toBe(1);
    expect(entry.purchases).toBe(1);
    expect(entry.history[0].outcome).toBe('purchased');

    const validated = validateSavePayload(createSavePayload(buildSaveData(after)));
    expect(validated).not.toBeNull();
    const loaded = stateFromSaveData(validated!.data);
    expect(loaded.customerMemory?.[customer!.customerKey]).toEqual(entry);
  });
});
