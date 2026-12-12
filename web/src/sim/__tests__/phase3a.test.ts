import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialHydraulicBalerState } from '../hydraulicBaler';
import { computeEffectiveItemResaleValue } from '../materials';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
  type SaveDataV4,
} from '../saveSystem';
import { SCALE_ZONE, useGameStore } from '../store';
import {
  DISMANTLING_BAY_POS,
  PARTS_RACK_POS,
  SHELL_STAGING_POS,
  VEHICLE_ECONOMY,
  VEHICLE_INTAKE_POS,
  computeRemainingShellState,
  computeVehicleValuationSummary,
  evaluateVehicleOffer,
  generateIncomingVehicle,
} from '../vehicles';
import { createInitialWireStripperState } from '../wireStripper';

describe('Phase 3A: Vehicle Purchasing, Intake, Inspection & Physical Dismantling', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('spawns a purchasable sedan on the intake pad across seller personalities and blocks unpurchased dismantling', () => {
    expect(
      useGameStore.getState().callVehicleSeller({
        forcedPersonality: 'urgent_seller',
        forcedConditionPct: 74,
        missingCat: false,
        seed: 101,
      })
    ).toBe(true);

    const v = useGameStore.getState().activeVehicle!;
    expect(v).not.toBeNull();
    expect(v.owner).toBe('seller_offer');
    expect(v.location).toBe('intake_pad');
    expect(v.position).toEqual(VEHICLE_INTAKE_POS);
    expect(v.seller.personality).toBe('urgent_seller');

    // Ownership protection: cannot move, drain fluids, or strip before buying
    expect(useGameStore.getState().moveVehicleToDismantlingBay()).toBe(false);
    expect(useGameStore.getState().drainVehicleFluid('oil')).toBe(false);
    expect(useGameStore.getState().startDismantleComponent('battery')).toBe(false);
  });

  it('includes only the structural shell in projected recovery and deducts one crusher cost', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const vehicle = generateIncomingVehicle(1, 10, mults, {
      forcedPersonality: 'regular_owner',
      forcedConditionPct: 76,
      missingCat: false,
      seed: 1404,
    });
    const valuation = computeVehicleValuationSummary(vehicle, mults, false);
    expect(valuation.recoverableShellValue).toBeGreaterThan(0);
    expect(valuation.estimatedCrushingExpense).toBeGreaterThan(0);
    expect(valuation.grossRecoveryValue).toBeCloseTo(
      valuation.recoverableComponentValue +
        valuation.recoverableMaterialValue +
        valuation.recoverableShellValue,
      2
    );
    expect(valuation.netEstimatedValue).toBeCloseTo(
      valuation.grossRecoveryValue +
        valuation.estimatedFluidNet -
        valuation.estimatedDismantleExpense -
        valuation.estimatedCrushingExpense,
      2
    );
  });

  it('reveals hidden defects via 6-zone inspection and updates estimated recovery valuation', () => {
    useGameStore.getState().callVehicleSeller({
      forcedPersonality: 'bargain_hunter',
      forcedConditionPct: 58,
      missingCat: true,
      seed: 202,
    });

    const beforeInspect = useGameStore.getState().activeVehicle!;
    const mults = useGameStore.getState().marketMultipliers;
    const uninspectedEst = computeVehicleValuationSummary(
      beforeInspect,
      mults,
      true
    ).netEstimatedValue;

    const rec = useGameStore.getState().inspectVehicleZone('completeness');
    expect(rec?.inspected).toBe(true);
    expect(rec?.hiddenDefectFound).toContain('catalytic converter');

    const afterInspect = useGameStore.getState().activeVehicle!;
    const inspectedEst = computeVehicleValuationSummary(
      afterInspect,
      mults,
      true
    ).netEstimatedValue;
    // Discovering missing OEM catalytic converter drops revealed valuation noticeably
    expect(inspectedEst).toBeLessThan(uninspectedEst);

    // Engine bay inspection pops hood open cleanly
    const engRec = useGameStore.getState().inspectVehicleZone('engine');
    expect(engRec?.inspected).toBe(true);
    expect(useGameStore.getState().activeVehicle?.hoodOpen).toBe(true);
  });

  it('handles seller negotiation, counteroffers, anti-exploit guards, and decline cleanup', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const sample = generateIncomingVehicle(1, 10, mults, {
      forcedPersonality: 'regular_owner',
      forcedConditionPct: 72,
      missingCat: false,
      seed: 303,
    });

    expect(evaluateVehicleOffer(sample.seller, 0).outcome).toBe('rejected');
    expect(
      evaluateVehicleOffer(sample.seller, sample.seller.minAcceptablePrice * 0.3).outcome
    ).toBe('rejected');

    const lowOffer = Math.round(sample.seller.minAcceptablePrice * 0.8 * 100) / 100;
    const counter = evaluateVehicleOffer(sample.seller, lowOffer);
    expect(counter.outcome).toBe('counter');
    expect(counter.counterPrice).toBeGreaterThanOrEqual(sample.seller.minAcceptablePrice);

    // Lowering bid after prior offer triggers rejection
    expect(
      evaluateVehicleOffer(
        { ...sample.seller, lastPlayerOffer: lowOffer },
        lowOffer - 5
      ).outcome
    ).toBe('rejected');

    // Declining via store removes active vehicle & logs rejection in vehicleHistory
    useGameStore.getState().callVehicleSeller({
      forcedPersonality: 'regular_owner',
      seed: 303,
    });
    useGameStore.getState().declineVehicleSeller();
    expect(useGameStore.getState().activeVehicle).toBeNull();
    expect(useGameStore.getState().vehicleHistory[0].outcome).toBe('rejected');
  });

  it('executes full salvage loop: buy -> move to bay -> drain fluids -> strip Stages A/B/C -> wire stripper & scale sale -> shell staging', () => {
    // Give comfortable working capital to cover any sedan condition/purchase price
    useGameStore.setState({ cash: 2500 });
    useGameStore.getState().callVehicleSeller({
      forcedPersonality: 'regular_owner',
      forcedConditionPct: 76,
      missingCat: false,
      seed: 404,
    });

    const vOffer = useGameStore.getState().activeVehicle!;
    const ask = vOffer.seller.askingPrice;
    useGameStore.getState().acceptVehicleAsking();

    const afterBuy = useGameStore.getState();
    expect(afterBuy.cash).toBeCloseTo(2500 - ask, 2);
    expect(afterBuy.activeVehicle?.owner).toBe('player');
    expect(afterBuy.vehicleHistory[0].outcome).toBe('purchased');

    // Move to Dismantling Bay
    expect(useGameStore.getState().moveVehicleToDismantlingBay()).toBe(true);
    expect(useGameStore.getState().activeVehicle?.location).toBe('dismantling_bay');
    expect(useGameStore.getState().activeVehicle?.position).toEqual(DISMANTLING_BAY_POS);

    // Stage C & Shell completion blocked until oil & coolant are safely drained
    expect(useGameStore.getState().startDismantleComponent('copper_wiring')).toBe(false);
    expect(useGameStore.getState().completeVehicleShell()).toBe(false);

    // Drain Engine Oil (-$8 fee + $14 credit = +$6 net) and Coolant (-$10)
    const cashPreFluid = useGameStore.getState().cash;
    expect(useGameStore.getState().drainVehicleFluid('oil')).toBe(true);
    expect(useGameStore.getState().drainVehicleFluid('coolant')).toBe(true);
    expect(useGameStore.getState().cash).toBeCloseTo(
      cashPreFluid -
        VEHICLE_ECONOMY.oilDrainDisposalFee +
        VEHICLE_ECONOMY.oilRecycleCredit -
        VEHICLE_ECONOMY.coolantDrainDisposalFee,
      2
    );

    const initialShellKg = useGameStore.getState().activeVehicle!.shellRemainingWeightKg;

    // Strip all present components across Stages A, B & C
    const compsToStrip = useGameStore
      .getState()
      .activeVehicle!.components.filter((c) => c.present)
      .map((c) => c.id);

    for (const cid of compsToStrip) {
      expect(useGameStore.getState().startDismantleComponent(cid)).toBe(true);
      // Advance wrench job until complete
      for (let t = 0; t < 20; t += 1) {
        useGameStore.getState().tickDismantlingJob(0.35);
        if (!useGameStore.getState().dismantlingJob) break;
      }
      // If auto-held, place onto Parts Rack to test physical storage!
      if (useGameStore.getState().heldItemId) {
        useGameStore
          .getState()
          .placeHeldScrap([PARTS_RACK_POS[0], 0.42, PARTS_RACK_POS[2]]);
      }
    }

    // Duplicate removal guard must reject re-removing already stripped part
    expect(useGameStore.getState().startDismantleComponent('battery')).toBe(false);

    const afterStrip = useGameStore.getState().activeVehicle!;
    expect(afterStrip.shellRemainingWeightKg).toBeLessThan(initialShellKg);
    expect(afterStrip.recoveredItemIds.length).toBe(compsToStrip.length);

    // Verify recovered wiring loom works inside existing Phase 2B Wire Stripper!
    const harnessItem = useGameStore
      .getState()
      .items.find((i) => i.partMeta?.componentId === 'copper_wiring')!;
    expect(harnessItem).toBeDefined();
    expect(harnessItem.zone).toBe('parts_rack');
    expect(harnessItem.grade).toBe('insulated_copper_wire');
    expect(useGameStore.getState().loadWireIntoStripper(harnessItem.id)).toBe(true);

    // Move Catalytic Converter & Engine onto Platform Scale and sell -> verify Vehicle P&L update
    const catItem = useGameStore
      .getState()
      .items.find((i) => i.partMeta?.componentId === 'catalytic_converter')!;
    const engItem = useGameStore
      .getState()
      .items.find((i) => i.partMeta?.componentId === 'engine')!;

    useGameStore.getState().pickupScrap(catItem.id);
    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0], 0.24, SCALE_ZONE.center[2]]);
    useGameStore.getState().pickupScrap(engItem.id);
    useGameStore
      .getState()
      .placeHeldScrap([SCALE_ZONE.center[0] + 0.1, 0.24, SCALE_ZONE.center[2]]);

    const cashBeforeSell = useGameStore.getState().cash;
    useGameStore.getState().sellScaleLoad();
    const afterSell = useGameStore.getState();
    expect(afterSell.cash).toBeGreaterThan(cashBeforeSell);
    expect(afterSell.vehicleHistory[0].revenueFromSoldParts).toBeGreaterThan(
      VEHICLE_ECONOMY.oilRecycleCredit
    );

    // Finalize stripped shell & move to Crusher Staging Pad
    expect(useGameStore.getState().completeVehicleShell()).toBe(true);
    expect(useGameStore.getState().moveShellToStaging()).toBe(true);
    const finalState = useGameStore.getState();
    expect(finalState.activeVehicle).toBeNull();
    expect(finalState.stagedShells.length).toBe(1);
    expect(finalState.stagedShells[0].location).toBe('shell_staging');
    expect(finalState.stagedShells[0].position[0]).toBe(SHELL_STAGING_POS[0]);
  });

  it('applies spill cleanup fine, rep penalty, and oil contamination if fluids are bypassed during Stage C', () => {
    useGameStore.setState({ cash: 2000, reputation: 20 });
    useGameStore.getState().callVehicleSeller({
      forcedPersonality: 'urgent_seller',
      forcedConditionPct: 70,
      missingCat: false,
      seed: 505,
    });
    useGameStore.getState().acceptVehicleAsking();
    useGameStore.getState().moveVehicleToDismantlingBay();

    const cashBeforeBypass = useGameStore.getState().cash;
    const repBeforeBypass = useGameStore.getState().reputation;
    expect(useGameStore.getState().startDismantleComponent('steel_body', true)).toBe(
      true
    );
    for (let t = 0; t < 20; t += 1) {
      useGameStore.getState().tickDismantlingJob(0.35);
      if (!useGameStore.getState().dismantlingJob) break;
    }

    const afterBypass = useGameStore.getState();
    expect(afterBypass.activeVehicle?.fluids.spilledPenaltyApplied).toBe(true);
    expect(afterBypass.reputation).toBe(
      repBeforeBypass - VEHICLE_ECONOMY.spillRepPenalty
    );
    // Cash paid $45 spill cleanup fine + $3 steel_body cutting expense
    expect(afterBypass.cash).toBeCloseTo(
      cashBeforeBypass - VEHICLE_ECONOMY.spillCleanupFine - 3,
      2
    );

    const dirtySteel = afterBypass.items.find(
      (i) => i.partMeta?.componentId === 'steel_body'
    )!;
    expect(dirtySteel.contaminationRate).toBe(VEHICLE_ECONOMY.spillContaminationRate);
    expect(dirtySteel.contaminationType).toBe('oil_grease');
  });

  it('scales automotive part value by condition percentage and updates shell weight accurately', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const wornCat = computeEffectiveItemResaleValue(
      'catalytic_converter',
      3.6,
      mults,
      { partConditionPct: 30 }
    );
    const mintCat = computeEffectiveItemResaleValue(
      'catalytic_converter',
      3.6,
      mults,
      { partConditionPct: 92 }
    );
    expect(mintCat).toBeGreaterThan(wornCat);

    const v = generateIncomingVehicle(1, 10, mults, { missingCat: false, seed: 606 });
    const fullShell = computeRemainingShellState(v);
    const strippedV = {
      ...v,
      components: v.components.map((c) =>
        c.id === 'engine' || c.id === 'transmission' ? { ...c, removed: true } : c
      ),
    };
    const partialShell = computeRemainingShellState(strippedV);
    expect(partialShell.shellRemainingWeightKg).toBeLessThan(
      fullShell.shellRemainingWeightKg
    );
  });

  it('migrates Phase 2C (schemaVersion 4) saves losslessly to schemaVersion 5', () => {
    const v4Data: SaveDataV4 = {
      cash: 4250.5,
      reputation: 42,
      xp: 410,
      dayNumber: 9,
      totalKgSold: 185.0,
      totalSalesCount: 16,
      playerPosition: [0.5, 0, -1.2],
      playerYaw: 0.4,
      playerPitch: -0.08,
      cameraMode: 'fps',
      equippedTool: 'hands',
      heldItemId: null,
      marketMultipliers: {
        aluminum_can: 1.05,
        aluminum_sheet: 1.02,
        aluminum_bale: 1.12,
        copper_pipe: 1.08,
        ferrous_steel: 0.99,
        brass_valve: 1.03,
        insulated_copper_wire: 1.06,
        bare_bright_copper: 1.15,
        insulation_waste: 1.0,
      },
      items: [
        {
          id: 'v4_bale_1',
          grade: 'aluminum_bale',
          weightKg: 10.4,
          position: [-6.4, 0.28, 7.8],
          rotationY: 0,
          zone: 'bale_storage',
          sortedBonus: false,
          owner: 'player',
          contaminationRate: 0,
          contaminationType: 'none',
        },
      ],
      activeCustomer: null,
      purchaseHistory: [],
      wireStripper: createInitialWireStripperState(),
      hydraulicBaler: createInitialHydraulicBalerState(),
      settings: {
        fpsCap: 60,
        soundEnabled: true,
        hapticsEnabled: true,
        lookSensitivity: 1.0,
      },
    };

    const v4Payload = {
      schemaVersion: 4,
      savedAtIso: '2026-11-22T14:00:00.000Z',
      checksum: computeSaveChecksum(v4Data),
      data: v4Data,
    };

    const migrated = validateSavePayload(v4Payload);
    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated?.data.cash).toBe(4250.5);
    expect(migrated?.data.marketMultipliers.catalytic_converter).toBe(1.0);
    expect(migrated?.data.marketMultipliers.auto_battery).toBe(1.0);
    expect(migrated?.data.activeVehicle).toBeNull();
    expect(migrated?.data.dismantlingJob).toBeNull();
    expect(migrated?.data.stagedShells).toEqual([]);
    expect(migrated?.data.vehicleHistory).toEqual([]);
  });
});
