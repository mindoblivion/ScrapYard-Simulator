import { beforeEach, describe, expect, it } from 'vitest';
import {
  BALER_CONFIG,
  BALER_POS,
  BALE_STORAGE_POS,
  calculateBalerCompressionOutcome,
  getBalerLoadSummary,
  isValidBalerInput,
} from '../hydraulicBaler';
import {
  MATERIAL_REGISTRY,
  computeEffectiveItemResaleValue,
} from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
  type SaveDataV3,
} from '../saveSystem';
import {
  SCALE_ZONE,
  SORTING_BINS,
  calculateScaleSummary,
  doesItemMatchBin,
  useGameStore,
} from '../store';
import { createInitialWireStripperState } from '../wireStripper';

describe('Phase 2C: Hydraulic Scrap Baler & Bale Production', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('accepts aluminum cans and sheet while rejecting incompatible grades and iron-core contamination', () => {
    expect(isValidBalerInput('aluminum_can', 'none').valid).toBe(true);
    expect(isValidBalerInput('aluminum_sheet', 'none').valid).toBe(true);
    expect(isValidBalerInput('copper_pipe', 'none').valid).toBe(false);
    expect(isValidBalerInput('ferrous_steel', 'none').valid).toBe(false);
    expect(isValidBalerInput('aluminum_bale', 'none').valid).toBe(false);
    expect(isValidBalerInput('aluminum_sheet', 'iron_core').valid).toBe(false);

    const copper = useGameStore
      .getState()
      .items.find((i) => i.grade === 'copper_pipe')!;
    expect(copper).toBeDefined();
    useGameStore.getState().pickupScrap(copper.id);
    expect(useGameStore.getState().loadScrapIntoBaler()).toBe(false);
    expect(useGameStore.getState().hydraulicBaler.loadedItems.length).toBe(0);
  });

  it('blocks loading unpurchased customer aluminum deliveries until purchased', () => {
    useGameStore.getState().spawnGateDropoff('regular');
    const customer = useGameStore.getState().activeCustomer!;
    const deliveryItem = useGameStore
      .getState()
      .items.find((i) => i.deliveryLotId === customer.id)!;

    useGameStore.setState((s) => ({
      items: s.items.map((entry) =>
        entry.id === deliveryItem.id
          ? { ...entry, grade: 'aluminum_sheet', contaminationType: 'none' }
          : entry
      ),
    }));

    expect(useGameStore.getState().loadScrapIntoBaler(deliveryItem.id)).toBe(false);
    expect(useGameStore.getState().hydraulicBaler.loadedItems.length).toBe(0);

    useGameStore.getState().acceptCustomerAsking();
    expect(useGameStore.getState().loadScrapIntoBaler(deliveryItem.id)).toBe(true);
    expect(useGameStore.getState().hydraulicBaler.loadedItems[0].itemId).toBe(
      deliveryItem.id
    );
  });

  it('enforces chamber weight & piece capacity limits and blocks overload', () => {
    // Seed heavy aluminum sheets to test 18.0 kg cap and 6-piece cap
    useGameStore.setState((s) => ({
      items: [
        ...s.items,
        {
          id: 'heavy_al_1',
          grade: 'aluminum_sheet',
          weightKg: 10.0,
          position: [-5, 0.2, 5],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: false,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
        {
          id: 'heavy_al_2',
          grade: 'aluminum_sheet',
          weightKg: 9.5,
          position: [-4.5, 0.2, 5],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: false,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
      ],
    }));

    expect(useGameStore.getState().loadScrapIntoBaler('heavy_al_1')).toBe(true);
    // 10.0 + 9.5 = 19.5 kg > 18.0 kg max -> blocked
    expect(useGameStore.getState().loadScrapIntoBaler('heavy_al_2')).toBe(false);
    expect(
      getBalerLoadSummary(useGameStore.getState().hydraulicBaler.loadedItems)
        .totalWeightKg
    ).toBeCloseTo(10.0, 2);

    // Unload back to yard works when door is open & unlocked
    useGameStore.getState().unloadLastBalerItem();
    expect(useGameStore.getState().hydraulicBaler.loadedItems.length).toBe(0);
    expect(useGameStore.getState().items.some((i) => i.id === 'heavy_al_1')).toBe(true);

    // Test 6-piece limit with light 1 kg pieces
    const smallIds: string[] = [];
    const extraItems = Array.from({ length: 7 }, (_, idx) => {
      const id = `small_can_${idx}`;
      smallIds.push(id);
      return {
        id,
        grade: 'aluminum_can' as const,
        weightKg: 1.0,
        position: [-5, 0.2, 5] as [number, number, number],
        rotationY: 0,
        zone: 'yard' as const,
        sortedBonus: false,
        owner: 'player' as const,
        contaminationRate: 0,
        contaminationType: 'none' as const,
      };
    });
    useGameStore.setState((s) => ({ items: [...s.items, ...extraItems] }));

    for (let i = 0; i < BALER_CONFIG.maxItemCount; i += 1) {
      expect(useGameStore.getState().loadScrapIntoBaler(smallIds[i])).toBe(true);
    }
    expect(useGameStore.getState().loadScrapIntoBaler(smallIds[6])).toBe(false);
  });

  it('triggers door interlock fault if compressing while unlocked/open and requires HPU power', () => {
    const cans = useGameStore
      .getState()
      .items.filter((i) => i.grade === 'aluminum_can');
    const sheets = useGameStore
      .getState()
      .items.filter((i) => i.grade === 'aluminum_sheet');
    useGameStore.getState().loadScrapIntoBaler(cans[0].id);
    useGameStore.getState().loadScrapIntoBaler(sheets[0].id);

    // Attempting compression with open door triggers door_interlock fault
    expect(useGameStore.getState().startBalerCompression()).toBe(false);
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('door_interlock');

    // Cannot lock door while door is still open
    expect(useGameStore.getState().toggleBalerDoorLock()).toBe(false);

    // Close door & lock -> interlock clears
    expect(useGameStore.getState().toggleBalerDoor()).toBe(true);
    expect(useGameStore.getState().toggleBalerDoorLock()).toBe(true);
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('none');

    // Still requires Hydraulic Power Unit ON
    expect(useGameStore.getState().startBalerCompression()).toBe(false);
    expect(useGameStore.getState().toggleBalerPower()).toBe(true);
    expect(useGameStore.getState().startBalerCompression()).toBe(true);
  });

  it('completes full cycle: load -> lock -> HPU -> compress -> retract -> unlock -> discharge -> stack/scale/sell', () => {
    const cans = useGameStore
      .getState()
      .items.filter((i) => i.grade === 'aluminum_can');
    const sheets = useGameStore
      .getState()
      .items.filter((i) => i.grade === 'aluminum_sheet');

    // Load 2 cans + 2 sheets (>= 1.5 kg)
    expect(useGameStore.getState().loadScrapIntoBaler(cans[0].id)).toBe(true);
    expect(useGameStore.getState().loadScrapIntoBaler(cans[1].id)).toBe(true);
    expect(useGameStore.getState().loadScrapIntoBaler(sheets[0].id)).toBe(true);
    expect(useGameStore.getState().loadScrapIntoBaler(sheets[1].id)).toBe(true);

    const loadedWeight = getBalerLoadSummary(
      useGameStore.getState().hydraulicBaler.loadedItems
    ).totalWeightKg;
    expect(loadedWeight).toBeGreaterThanOrEqual(BALER_CONFIG.minBaleWeightKg);

    expect(useGameStore.getState().toggleBalerDoor()).toBe(true);
    expect(useGameStore.getState().toggleBalerDoorLock()).toBe(true);
    expect(useGameStore.getState().toggleBalerPower()).toBe(true);
    useGameStore.getState().setBalerTargetPressure(2400);

    const cashBeforeCycle = useGameStore.getState().cash;
    expect(useGameStore.getState().startBalerCompression()).toBe(true);

    // Advance compression stroke to completion
    for (let i = 0; i < 30; i += 1) {
      useGameStore.getState().tickHydraulicBaler(0.4);
      if (useGameStore.getState().hydraulicBaler.ramPhase === 'compressed') break;
    }

    const compressedState = useGameStore.getState();
    expect(compressedState.hydraulicBaler.ramPhase).toBe('compressed');
    expect(compressedState.hydraulicBaler.ramPosition).toBe(1);
    expect(compressedState.hydraulicBaler.uncollectedBale).not.toBeNull();
    expect(compressedState.cash).toBeLessThan(cashBeforeCycle); // power cost charged
    expect(compressedState.hydraulicBaler.totalBalesProduced).toBe(1);

    const baleMeta = compressedState.hydraulicBaler.uncollectedBale!;
    expect(baleMeta.composition.length).toBe(2);
    expect(baleMeta.totalWeightKg).toBeLessThanOrEqual(loadedWeight);
    expect(baleMeta.compressionQuality).toBe('Mill Grade A');

    // Cannot unlock door or open discharge while ram is still extended
    expect(useGameStore.getState().toggleBalerDoorLock()).toBe(false);
    expect(useGameStore.getState().toggleBalerDischarge()).toBe(false);

    // Retract ram cleanly
    expect(useGameStore.getState().retractBalerRam()).toBe(true);
    for (let i = 0; i < 20; i += 1) {
      useGameStore.getState().tickHydraulicBaler(0.25);
      if (useGameStore.getState().hydraulicBaler.ramPhase === 'retracted') break;
    }
    expect(useGameStore.getState().hydraulicBaler.ramPosition).toBe(0);

    // Unlock latch, open discharge chute, and collect physical aluminum_bale
    expect(useGameStore.getState().toggleBalerDoorLock()).toBe(true);
    expect(useGameStore.getState().toggleBalerDischarge()).toBe(true);
    expect(useGameStore.getState().collectBalerBale()).toBe(true);

    const heldId = useGameStore.getState().heldItemId!;
    expect(heldId).toBe(baleMeta.baleId);

    // Place on South Bale Storage Pallet first
    useGameStore
      .getState()
      .placeHeldScrap([BALE_STORAGE_POS[0], 0.24, BALE_STORAGE_POS[2]]);
    const storedBale = useGameStore
      .getState()
      .items.find((i) => i.id === heldId)!;
    expect(storedBale.zone).toBe('bale_storage');
    expect(storedBale.grade).toBe('aluminum_bale');
    expect(storedBale.baleMeta?.compressionQuality).toBe('Mill Grade A');

    // Move bale to platform scale & sell through existing economy
    useGameStore.getState().pickupScrap(heldId);
    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);

    const summary = calculateScaleSummary(
      useGameStore.getState().items,
      useGameStore.getState().marketMultipliers
    );
    expect(summary.playerCount).toBe(1);
    // The scale shows 0.1 kg, the bale tag 0.01 kg: allow the scale's half-step.
    expect(Math.abs(summary.totalWeightKg - baleMeta.totalWeightKg)).toBeLessThanOrEqual(0.05 + 1e-9);

    const cashBeforeSell = useGameStore.getState().cash;
    useGameStore.getState().sellScaleLoad();
    expect(useGameStore.getState().cash).toBeGreaterThan(cashBeforeSell);
    expect(useGameStore.getState().items.some((i) => i.id === heldId)).toBe(false);
  });

  it('stacks multiple bales cleanly onto the bale storage pallet', () => {
    useGameStore.setState((s) => ({
      items: [
        ...s.items,
        {
          id: 'bale_stack_1',
          grade: 'aluminum_bale',
          weightKg: 8.2,
          position: [BALE_STORAGE_POS[0], 0.26, BALE_STORAGE_POS[2]],
          rotationY: 0,
          zone: 'bale_storage',
          sortedBonus: false,
          owner: 'player',
        },
        {
          id: 'bale_stack_2',
          grade: 'aluminum_bale',
          weightKg: 9.0,
          position: [0, 0.26, 0],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: false,
          owner: 'player',
        },
      ],
    }));

    useGameStore.getState().pickupScrap('bale_stack_2');
    useGameStore
      .getState()
      .placeHeldScrap([BALE_STORAGE_POS[0], 0.26, BALE_STORAGE_POS[2]]);

    const b1 = useGameStore.getState().items.find((i) => i.id === 'bale_stack_1')!;
    const b2 = useGameStore.getState().items.find((i) => i.id === 'bale_stack_2')!;
    expect(b2.zone).toBe('bale_storage');
    expect(b2.position[0]).not.toBe(b1.position[0]); // arranged in pallet slot 2
  });

  it('enforces overpressure protection, E-Stop safety, chamber jam clearing, and hydraulic seal service', () => {
    // 1. Overpressure at 3000 PSI with heavy sheet load
    useGameStore.setState((s) => ({
      items: [
        ...s.items,
        {
          id: 'dense_sheet_1',
          grade: 'aluminum_sheet',
          weightKg: 14.0,
          position: [-5, 0.2, 5],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: false,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
      ],
    }));
    expect(useGameStore.getState().loadScrapIntoBaler('dense_sheet_1')).toBe(true);
    useGameStore.getState().toggleBalerDoor();
    useGameStore.getState().toggleBalerDoorLock();
    useGameStore.getState().toggleBalerPower();
    useGameStore.getState().setBalerTargetPressure(3000);
    expect(useGameStore.getState().startBalerCompression()).toBe(true);

    for (let i = 0; i < 30; i += 1) {
      useGameStore.getState().tickHydraulicBaler(0.4);
      if (useGameStore.getState().hydraulicBaler.faultState === 'overpressure') break;
    }
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('overpressure');
    useGameStore.getState().bleedBalerPressure();
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('none');
    expect(useGameStore.getState().hydraulicBaler.targetPressurePsi).toBe(2400);

    // 2. E-Stop interrupts mid-retract and resets cleanly
    expect(useGameStore.getState().retractBalerRam()).toBe(true);
    useGameStore.getState().triggerBalerEStop();
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('estop');
    expect(useGameStore.getState().hydraulicBaler.hydraulicPowerOn).toBe(false);
    useGameStore.getState().resetBalerEStop();
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('none');
    useGameStore.getState().toggleBalerPower();
    useGameStore.getState().retractBalerRam();
    for (let i = 0; i < 20; i += 1) {
      useGameStore.getState().tickHydraulicBaler(0.25);
      if (useGameStore.getState().hydraulicBaler.ramPhase === 'retracted') break;
    }

    // 3. Seal wear < 25% trips hydraulic_low & serviceHydraulicBaler restores 100%
    useGameStore.setState((s) => ({
      hydraulicBaler: { ...s.hydraulicBaler, conditionPct: 20 },
    }));
    expect(useGameStore.getState().startBalerCompression()).toBe(true);
    for (let i = 0; i < 15; i += 1) {
      useGameStore.getState().tickHydraulicBaler(0.35);
      if (useGameStore.getState().hydraulicBaler.faultState === 'hydraulic_low') break;
    }
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('hydraulic_low');
    expect(useGameStore.getState().serviceHydraulicBaler()).toBe(true);
    expect(useGameStore.getState().hydraulicBaler.conditionPct).toBe(100);
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('none');

    // 4. Deterministic jam on sticky contaminated heavy load recovers via clearBalerJam
    const jamOutcome = calculateBalerCompressionOutcome(
      [
        {
          itemId: 'dirty_load',
          grade: 'aluminum_can',
          weightKg: 10,
          contaminationRate: 0.2,
          contaminationType: 'oil_grease',
          inputValueAtLoad: 12,
        },
      ],
      2400,
      100,
      0
    );
    expect(jamOutcome.deterministicFault?.faultState).toBe('jam');
    useGameStore.setState((s) => ({
      hydraulicBaler: {
        ...s.hydraulicBaler,
        faultState: 'jam',
        faultReason: jamOutcome.deterministicFault?.reason ?? 'Jam',
        ramPosition: 0.54,
      },
    }));
    useGameStore.getState().clearBalerJam();
    expect(useGameStore.getState().hydraulicBaler.faultState).toBe('none');
    expect(useGameStore.getState().hydraulicBaler.jamClearedCount).toBe(1);
    expect(useGameStore.getState().hydraulicBaler.ramPosition).toBe(0);
  });

  it('preserves sorting bonus rules: aluminum_sheet gets +15% in Aluminum Bin while aluminum_bale never double-dips', () => {
    expect(doesItemMatchBin('aluminum_sheet', 'aluminum_can')).toBe(true);
    expect(doesItemMatchBin('aluminum_bale', 'aluminum_can')).toBe(false);
    expect(MATERIAL_REGISTRY.aluminum_bale.canEarnSortBonus).toBe(false);

    const sheet = useGameStore
      .getState()
      .items.find((i) => i.grade === 'aluminum_sheet')!;
    const alBin = SORTING_BINS.find((b) => b.grade === 'aluminum_can')!;
    useGameStore.getState().pickupScrap(sheet.id);
    useGameStore
      .getState()
      .placeHeldScrap([alBin.center[0], 0.2, alBin.center[2]]);

    const sortedSheet = useGameStore
      .getState()
      .items.find((i) => i.id === sheet.id)!;
    expect(sortedSheet.sortedBonus).toBe(true);

    // Verify aluminum_bale price scaling responds to compression quality & never applies sortedBonus
    const mults = useGameStore.getState().marketMultipliers;
    const millAVal = computeEffectiveItemResaleValue('aluminum_bale', 10, mults, {
      sortedBonus: true,
      compressionQualityPct: 95,
    });
    const millANoFlag = computeEffectiveItemResaleValue('aluminum_bale', 10, mults, {
      sortedBonus: false,
      compressionQualityPct: 95,
    });
    const gradeBVal = computeEffectiveItemResaleValue('aluminum_bale', 10, mults, {
      compressionQualityPct: 76,
    });
    expect(millAVal).toBe(millANoFlag);
    expect(millAVal).toBeGreaterThan(gradeBVal);
  });

  it('migrates Phase 2B (schemaVersion 3) saves losslessly to schemaVersion 4 with hydraulicBaler state', () => {
    const v3Data: SaveDataV3 = {
      cash: 3120.75,
      reputation: 34,
      xp: 260,
      dayNumber: 6,
      totalKgSold: 118.4,
      totalSalesCount: 11,
      playerPosition: [-1.5, 0, 1.8],
      playerYaw: 0.75,
      playerPitch: -0.1,
      cameraMode: 'fps',
      equippedTool: 'hands',
      heldItemId: null,
      marketMultipliers: {
        aluminum_can: 1.12,
        copper_pipe: 1.05,
        ferrous_steel: 0.98,
        brass_valve: 1.04,
        insulated_copper_wire: 1.1,
        bare_bright_copper: 1.16,
        insulation_waste: 1.0,
      },
      items: [
        {
          id: 'v3_cu_1',
          grade: 'bare_bright_copper',
          weightKg: 3.8,
          position: [0, 0.2, 0],
          rotationY: 0,
          zone: 'yard',
          sortedBonus: true,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
      ],
      activeCustomer: null,
      purchaseHistory: [],
      wireStripper: createInitialWireStripperState(),
      settings: {
        fpsCap: 60,
        soundEnabled: true,
        hapticsEnabled: true,
        lookSensitivity: 1.1,
      },
    };

    const v3Payload = {
      schemaVersion: 3,
      savedAtIso: '2026-11-22T13:00:00.000Z',
      checksum: computeSaveChecksum(v3Data),
      data: v3Data,
    };

    const migrated = validateSavePayload(v3Payload);
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.cash).toBe(3120.75);
    expect(migrated?.data.wireStripper.conditionPct).toBe(100);
    expect(migrated?.data.marketMultipliers.aluminum_sheet).toBe(1.0);
    expect(migrated?.data.marketMultipliers.aluminum_bale).toBe(1.0);
    expect(migrated?.data.hydraulicBaler.position).toEqual(BALER_POS);
    expect(migrated?.data.hydraulicBaler.doorState).toBe('open');
    expect(migrated?.data.hydraulicBaler.faultState).toBe('none');
  });

  it('conserves aluminum mass across contamination, pressure and machine-wear combinations', () => {
    const contaminationRates = [0, 0.03, 0.1, 0.2] as const;
    const pressures = [1800, 2400, 3000] as const;
    const conditions = [20, 55, 100] as const;
    const grades = ['aluminum_can', 'aluminum_sheet'] as const;

    for (const grade of grades) {
      for (const contaminationRate of contaminationRates) {
        for (const targetPressure of pressures) {
          for (const conditionPct of conditions) {
            const loadedItems = [{
              itemId: 'mass-check',
              grade,
              weightKg: 7.37,
              contaminationRate,
              contaminationType: contaminationRate > 0 ? 'oil_grease' as const : 'none' as const,
              inputValueAtLoad: 7.37,
            }];
            const inputKg = getBalerLoadSummary(loadedItems).totalWeightKg;
            const outcome = calculateBalerCompressionOutcome(loadedItems, targetPressure, conditionPct, 0);
            expect(outcome.finishedWeightKg).toBeGreaterThanOrEqual(0);
            expect(outcome.lossKg).toBeGreaterThanOrEqual(0);
            expect(outcome.finishedWeightKg + outcome.lossKg).toBeCloseTo(inputKg, 2);
          }
        }
      }
    }
  });

});
