import { beforeEach, describe, expect, it } from 'vitest';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  doesItemMatchBin,
  useGameStore,
} from '../store';
import { computeEffectiveItemResaleValue } from '../materials';
import {
  WIRE_STRIPPER_POS,
  calculateStrippingOutcome,
  isValidWireInput,
} from '../wireStripper';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
  type SaveDataV2,
} from '../saveSystem';

describe('Phase 2B: Wire-Stripping Workstation & Copper Recovery', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('rejects non-wire scrap and steel-core contaminated wire from stripper chute', () => {
    expect(isValidWireInput('copper_pipe', 'none').valid).toBe(false);
    expect(isValidWireInput('bare_bright_copper', 'none').valid).toBe(false);
    expect(isValidWireInput('insulated_copper_wire', 'iron_core').valid).toBe(false);
    expect(isValidWireInput('insulated_copper_wire', 'none').valid).toBe(true);

    // Store rejects feeding non-wire item into stripper
    const alCan = useGameStore
      .getState()
      .items.find((i) => i.grade === 'aluminum_can')!;
    useGameStore.getState().pickupScrap(alCan.id);
    expect(useGameStore.getState().loadWireIntoStripper()).toBe(false);
    expect(useGameStore.getState().wireStripper.loadedWire).toBeNull();
  });

  it('blocks processing unpurchased customer wire deliveries until bought', () => {
    useGameStore.getState().spawnGateDropoff('regular');
    const customer = useGameStore.getState().activeCustomer!;
    const unboughtItem = useGameStore
      .getState()
      .items.find((i) => i.deliveryLotId === customer.id)!;

    // Even if item were insulated wire, unbought owner check must reject
    useGameStore.setState((s) => ({
      items: s.items.map((entry) =>
        entry.id === unboughtItem.id
          ? { ...entry, grade: 'insulated_copper_wire', wireCondition: 'clean_wire' }
          : entry
      ),
    }));

    expect(useGameStore.getState().loadWireIntoStripper(unboughtItem.id)).toBe(false);
    expect(useGameStore.getState().wireStripper.loadedWire).toBeNull();

    // After purchasing delivery, loading succeeds
    useGameStore.getState().acceptCustomerAsking();
    expect(useGameStore.getState().loadWireIntoStripper(unboughtItem.id)).toBe(true);
    expect(useGameStore.getState().wireStripper.loadedWire?.itemId).toBe(
      unboughtItem.id
    );
  });

  it('calculates realistic yields, blade penalties, and deterministic jams across wire conditions', () => {
    const cleanOutcome = calculateStrippingOutcome(
      {
        itemId: 'w1',
        wireCondition: 'clean_wire',
        weightKg: 4.0,
        contaminationRate: 0,
        contaminationType: 'none',
      },
      2, // ideal for clean_wire
      2,
      100
    );
    const badBladeOutcome = calculateStrippingOutcome(
      {
        itemId: 'w1',
        wireCondition: 'clean_wire',
        weightKg: 4.0,
        contaminationRate: 0,
        contaminationType: 'none',
      },
      5, // way too wide -> jam + lower yield
      2,
      100
    );

    expect(cleanOutcome.copperKg).toBeGreaterThan(badBladeOutcome.copperKg);
    expect(cleanOutcome.willJamAtProgress).toBeNull();
    expect(badBladeOutcome.willJamAtProgress).not.toBeNull();
    expect(cleanOutcome.copperKg + cleanOutcome.insulationKg).toBeLessThanOrEqual(4.0);

    // Damaged wire at high speed jams deterministically
    const damagedFast = calculateStrippingOutcome(
      {
        itemId: 'w2',
        wireCondition: 'damaged_contaminated',
        weightKg: 4.0,
        contaminationRate: 0.1,
        contaminationType: 'oil_grease',
      },
      3,
      3,
      100
    );
    expect(damagedFast.willJamAtProgress).not.toBeNull();
  });

  it('runs complete physical workflow: load -> strip -> jam/E-stop -> collect copper & waste -> sort/sell', () => {
    const starterWire = useGameStore
      .getState()
      .items.find((i) => i.grade === 'insulated_copper_wire')!;
    expect(starterWire).toBeDefined();

    // Load wire into workstation
    useGameStore.getState().pickupScrap(starterWire.id);
    expect(useGameStore.getState().loadWireIntoStripper()).toBe(true);
    expect(useGameStore.getState().heldItemId).toBeNull();

    // Force a mismatch to verify jam + E-Stop + recovery
    useGameStore.getState().setStripperBlade(5); // mismatched for clean_wire (ideal 2)
    expect(useGameStore.getState().startWireStripper()).toBe(true);

    // Advance until jam triggers
    for (let i = 0; i < 12; i += 1) {
      useGameStore.getState().tickWireStripper(0.45);
      if (useGameStore.getState().wireStripper.status === 'jammed') break;
    }
    expect(useGameStore.getState().wireStripper.status).toBe('jammed');

    // Engage E-Stop while jammed, then reset & clear jam
    useGameStore.getState().triggerWireStripperEStop();
    expect(useGameStore.getState().wireStripper.status).toBe('estop');
    useGameStore.getState().resetWireStripperEStop();
    expect(useGameStore.getState().wireStripper.status).toBe('jammed');
    useGameStore.getState().clearWireStripperJam();
    expect(useGameStore.getState().wireStripper.status).toBe('idle');

    // Correct blade setting to 2 & complete run
    useGameStore.getState().setStripperBlade(2);
    const cashBeforeRun = useGameStore.getState().cash;
    expect(useGameStore.getState().startWireStripper()).toBe(true);
    for (let i = 0; i < 30; i += 1) {
      useGameStore.getState().tickWireStripper(0.5);
      if (useGameStore.getState().wireStripper.status === 'idle') break;
    }

    const afterRun = useGameStore.getState();
    expect(afterRun.wireStripper.loadedWire).toBeNull();
    expect(afterRun.wireStripper.uncollectedCopperKg).toBeGreaterThan(0);
    expect(afterRun.wireStripper.uncollectedInsulationKg).toBeGreaterThan(0);
    expect(afterRun.cash).toBeLessThan(cashBeforeRun); // electricity deducted
    expect(afterRun.wireStripper.totalPowerCostPaid).toBeGreaterThan(0);

    // Collect Bare Copper & place in Copper Bin -> Scale -> Sell
    expect(useGameStore.getState().collectStrippedCopper()).toBe(true);
    const heldCopperId = useGameStore.getState().heldItemId!;
    const copperBin = SORTING_BINS.find((b) => b.grade === 'copper_pipe')!;
    useGameStore
      .getState()
      .placeHeldScrap([copperBin.center[0], 0.2, copperBin.center[2]]);

    const sortedBareCu = useGameStore
      .getState()
      .items.find((i) => i.id === heldCopperId)!;
    expect(sortedBareCu.grade).toBe('bare_bright_copper');
    expect(sortedBareCu.sortedBonus).toBe(true);

    useGameStore.getState().pickupScrap(heldCopperId);
    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);

    // Also collect insulation waste & verify Copper Bin does NOT give sort bonus to insulation_waste
    expect(useGameStore.getState().collectStrippedInsulation()).toBe(true);
    const wasteId = useGameStore.getState().heldItemId!;
    useGameStore
      .getState()
      .placeHeldScrap([copperBin.center[0], 0.2, copperBin.center[2]]);
    const wasteItem = useGameStore.getState().items.find((i) => i.id === wasteId)!;
    expect(wasteItem.grade).toBe('insulation_waste');
    expect(wasteItem.sortedBonus).toBe(false);

    const summary = calculateScaleSummary(
      useGameStore.getState().items,
      useGameStore.getState().marketMultipliers
    );
    expect(summary.playerCount).toBe(1);
    expect(summary.estimatedValue).toBeGreaterThan(10);

    const cashBeforeSell = useGameStore.getState().cash;
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().cash).toBeGreaterThan(cashBeforeSell);
  });

  it('enforces clean-metal sort bonus eligibility strictly on materials', () => {
    expect(doesItemMatchBin('bare_bright_copper', 'copper_pipe')).toBe(true);
    expect(doesItemMatchBin('insulation_waste', 'copper_pipe')).toBe(false);
    expect(doesItemMatchBin('insulated_copper_wire', 'copper_pipe')).toBe(false);

    const mults = useGameStore.getState().marketMultipliers;
    const bareNoBonus = computeEffectiveItemResaleValue('bare_bright_copper', 2, mults, {
      sortedBonus: false,
    });
    const bareWithBonus = computeEffectiveItemResaleValue('bare_bright_copper', 2, mults, {
      sortedBonus: true,
    });
    expect(bareWithBonus).toBeGreaterThan(bareNoBonus);

    // Even if sortedBonus flag were somehow true, waste & unstripped wire cannot receive 15% bonus
    const insNoBonus = computeEffectiveItemResaleValue('insulation_waste', 2, mults, {
      sortedBonus: false,
    });
    const insFlagged = computeEffectiveItemResaleValue('insulation_waste', 2, mults, {
      sortedBonus: true,
    });
    expect(insFlagged).toBe(insNoBonus);
  });

  it('migrates Phase 2A (schemaVersion 2) saves losslessly to schemaVersion 3 with persistent workstation position', () => {
    const v2Data: SaveDataV2 = {
      cash: 1840.25,
      reputation: 18,
      xp: 95,
      dayNumber: 3,
      totalKgSold: 42.5,
      totalSalesCount: 5,
      playerPosition: [-2, 0, 3],
      playerYaw: 1.1,
      playerPitch: -0.05,
      cameraMode: 'fps',
      equippedTool: 'magnet',
      heldItemId: null,
      marketMultipliers: {
        aluminum_can: 1.08,
        copper_pipe: 1.14,
        ferrous_steel: 0.96,
        brass_valve: 1.02,
      },
      items: [
        {
          id: 'v2_pipe_1',
          grade: 'copper_pipe',
          weightKg: 3.1,
          position: [1, 0.16, 1],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: false,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
      ],
      activeCustomer: null,
      purchaseHistory: [],
      settings: {
        fpsCap: 60,
        soundEnabled: true,
        hapticsEnabled: true,
        lookSensitivity: 1.0,
      },
    };

    const v2Payload = {
      schemaVersion: 2,
      savedAtIso: '2026-11-22T12:30:00.000Z',
      checksum: computeSaveChecksum(v2Data),
      data: v2Data,
    };

    const migrated = validateSavePayload(v2Payload);
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.cash).toBe(1840.25);
    expect(migrated?.data.equippedTool).toBe('magnet');
    expect(migrated?.data.marketMultipliers.bare_bright_copper).toBe(1.0);
    expect(migrated?.data.wireStripper.position).toEqual(WIRE_STRIPPER_POS);
    expect(migrated?.data.wireStripper.conditionPct).toBe(100);
  });

  it('applies the 12% yield specialization by recovering process loss without creating mass', () => {
    const loaded = {
      itemId: 'yield-check',
      wireCondition: 'clean_wire' as const,
      weightKg: 7.37,
      contaminationRate: 0,
      contaminationType: 'none' as const,
    };
    const base = calculateStrippingOutcome(loaded, 2, 2, 100);
    const boosted = calculateStrippingOutcome(loaded, 2, 2, 100, 12);

    expect(boosted.copperKg).toBeGreaterThan(base.copperKg);
    expect(boosted.insulationKg).toBe(base.insulationKg);
    expect(boosted.copperKg + boosted.insulationKg + boosted.lossKg).toBeCloseTo(loaded.weightKg, 2);
    expect(boosted.lossKg).toBeLessThan(base.lossKg);
  });

  it('keeps copper plus insulation at or below input even for maximum saved contamination', () => {
    const outcome = calculateStrippingOutcome(
      {
        itemId: 'contamination-cap',
        wireCondition: 'clean_wire',
        weightKg: 7.37,
        contaminationRate: 0.75,
        contaminationType: 'oil_grease',
      },
      2,
      2,
      100,
      12
    );
    expect(outcome.copperKg + outcome.insulationKg).toBeLessThanOrEqual(7.37);
    expect(outcome.lossKg).toBeGreaterThanOrEqual(0);
    expect(outcome.copperKg + outcome.insulationKg + outcome.lossKg).toBeCloseTo(7.37, 2);
  });

  it('carries a dismantled vehicle ID through stripping and onto the recovered copper sale item', () => {
    const vehicleId = 'vehicle-wire-source';
    const vehicleWire = {
      id: 'wire-from-vehicle',
      grade: 'insulated_copper_wire' as const,
      weightKg: 4,
      position: [0, 0.2, 0] as [number, number, number],
      rotationY: 0,
      zone: 'yard' as const,
      sortedBonus: false,
      owner: 'player' as const,
      contaminationRate: 0,
      contaminationType: 'none' as const,
      wireCondition: 'clean_wire' as const,
      partMeta: {
        vehicleId,
        componentId: 'copper_wiring',
        conditionPct: 82,
        label: 'Main Copper Wiring Loom',
      },
    };
    useGameStore.setState((s) => ({
      heldItemId: null,
      items: [...s.items, vehicleWire],
    }));

    expect(useGameStore.getState().loadWireIntoStripper(vehicleWire.id)).toBe(true);
    expect(useGameStore.getState().wireStripper.loadedWire?.sourceVehicleId).toBe(vehicleId);
    expect(useGameStore.getState().startWireStripper()).toBe(true);
    useGameStore.getState().tickWireStripper(100);
    expect(useGameStore.getState().wireStripper.uncollectedCopperSourceVehicleId).toBe(vehicleId);

    expect(useGameStore.getState().collectStrippedCopper()).toBe(true);
    const recoveredCopper = useGameStore.getState().items.find((item) => item.sourceVehicleId === vehicleId);
    expect(recoveredCopper?.grade).toBe('bare_bright_copper');
    expect(useGameStore.getState().wireStripper.uncollectedCopperSourceVehicleId).toBeNull();
  });

  it('does not misattribute mixed-vehicle wire batches to either car', () => {
    const makeVehicleWire = (id: string) => ({
      id,
      grade: 'insulated_copper_wire' as const,
      weightKg: 4,
      position: [0, 0.2, 0] as [number, number, number],
      rotationY: 0,
      zone: 'yard' as const,
      sortedBonus: false,
      owner: 'player' as const,
      contaminationRate: 0,
      contaminationType: 'none' as const,
      wireCondition: 'clean_wire' as const,
      partMeta: {
        vehicleId: id,
        componentId: 'copper_wiring',
        conditionPct: 82,
        label: 'Main Copper Wiring Loom',
      },
    });
    const first = makeVehicleWire('vehicle-one');
    const second = makeVehicleWire('vehicle-two');
    useGameStore.setState((s) => ({ heldItemId: null, items: [...s.items, first, second] }));

    expect(useGameStore.getState().loadWireIntoStripper(first.id)).toBe(true);
    expect(useGameStore.getState().startWireStripper()).toBe(true);
    useGameStore.getState().tickWireStripper(100);
    expect(useGameStore.getState().wireStripper.uncollectedCopperSourceVehicleId).toBe('vehicle-one');

    expect(useGameStore.getState().loadWireIntoStripper(second.id)).toBe(true);
    expect(useGameStore.getState().startWireStripper()).toBe(true);
    useGameStore.getState().tickWireStripper(100);
    expect(useGameStore.getState().wireStripper.uncollectedCopperSourceVehicleId).toBeNull();
    const beforeCollectIds = new Set(useGameStore.getState().items.map((item) => item.id));
    expect(useGameStore.getState().collectStrippedCopper()).toBe(true);
    const recoveredCopper = useGameStore.getState().items.find((item) => !beforeCollectIds.has(item.id) && item.grade === 'bare_bright_copper');
    expect(recoveredCopper?.sourceVehicleId).toBeUndefined();
  });

  it('collects exact recovered copper and insulation weights without tenth-kilogram rounding inflation', () => {
    useGameStore.setState((s) => ({
      heldItemId: null,
      wireStripper: {
        ...s.wireStripper,
        uncollectedCopperKg: 0.06,
        uncollectedInsulationKg: 0.06,
      },
    }));

    expect(useGameStore.getState().collectStrippedCopper()).toBe(true);
    const copper = useGameStore.getState().items.find((item) => item.grade === 'bare_bright_copper');
    expect(copper?.weightKg).toBe(0.06);

    useGameStore.setState({ heldItemId: null });
    expect(useGameStore.getState().collectStrippedInsulation()).toBe(true);
    const insulation = useGameStore.getState().items.find((item) => item.grade === 'insulation_waste');
    expect(insulation?.weightKg).toBe(0.06);
  });

  it('conserves wire mass across every cable condition, blade, feed speed, contamination and wear tier', () => {
    const conditions = ['clean_wire', 'mixed_wire', 'heavy_insulated', 'damaged_contaminated'] as const;
    const blades = [1, 2, 3, 4, 5] as const;
    const speeds = [1, 2, 3] as const;
    const contaminationRates = [0, 0.1, 0.35] as const;
    const machineConditions = [0, 49, 50, 100] as const;

    for (const wireCondition of conditions) {
      for (const blade of blades) {
        for (const speed of speeds) {
          for (const contaminationRate of contaminationRates) {
            for (const conditionPct of machineConditions) {
              const weightKg = 7.37;
              const outcome = calculateStrippingOutcome(
                {
                  itemId: 'mass-check',
                  wireCondition,
                  weightKg,
                  contaminationRate,
                  contaminationType: contaminationRate > 0 ? 'oil_grease' : 'none',
                },
                blade,
                speed,
                conditionPct,
              );
              expect(outcome.copperKg).toBeGreaterThanOrEqual(0);
              expect(outcome.insulationKg).toBeGreaterThanOrEqual(0);
              expect(outcome.lossKg).toBeGreaterThanOrEqual(0);
              expect(outcome.copperKg + outcome.insulationKg + outcome.lossKg).toBeCloseTo(weightKg, 2);
            }
          }
        }
      }
    }
  });

});
