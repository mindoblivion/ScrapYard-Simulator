import { beforeEach, describe, expect, it } from 'vitest';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  validateSavePayload,
  migrateV5ToV6,
  type SaveDataV5,
} from '../saveSystem';
import { useGameStore } from '../store';
import {
  calculateCrusherOutcome,
  estimateCrushedShellValues,
  validateShellForCrusher,
} from '../vehicleCrusher';
import { generateIncomingVehicle, computeRemainingShellState, type VehicleState, type VehicleVariantId } from '../vehicles';
import { FOUNDRY_CONFIG, calculateSmeltPreview, getFoundryTemperatureProfile } from '../foundry';
import { computeEffectiveItemResaleValue } from '../materials';

function createTestStrippedShell(seed = 100, variant: VehicleVariantId = 'sedan'): VehicleState {
  const mults = useGameStore.getState().marketMultipliers;
  const vehicle = generateIncomingVehicle(variant === 'van' ? 5 : variant === 'pickup' ? 3 : 1, 10, mults, {
    forcedConditionPct: 80,
    seed,
    variant,
  });

  const components = vehicle.components.map((c) => ({
    ...c,
    removed: c.stage === 'A' || c.stage === 'B' ? true : false,
  }));

  const shellStats = computeRemainingShellState({ ...vehicle, components });

  return {
    ...vehicle,
    owner: 'player',
    components,
    fluids: {
      ...vehicle.fluids,
      oilDrained: true,
      coolantDrained: true,
      spilledPenaltyApplied: false,
    },
    shellCompleted: true,
    location: 'shell_staging',
    shellRemainingWeightKg: shellStats.shellRemainingWeightKg,
    shellComposition: shellStats.shellComposition,
  };
}

describe('Foundry temperature presets and operating tradeoffs', () => {
  it('keeps max presets below trip limits and rewards superheat with faster soak at higher energy cost', () => {
    for (const stream of ['copper', 'aluminum'] as const) {
      const cfg = FOUNDRY_CONFIG[stream];
      expect(cfg.highTempC).toBeLessThan(cfg.overtempTripC);
      const optimal = getFoundryTemperatureProfile(stream, cfg.optimalTempC);
      const high = getFoundryTemperatureProfile(stream, cfg.highTempC);
      expect(high.soakRateMultiplier).toBeGreaterThan(optimal.soakRateMultiplier);
      expect(high.energyMultiplier).toBeGreaterThan(optimal.energyMultiplier);
    }

    const cfg = FOUNDRY_CONFIG.copper;
    const feed = [{
      itemId: 'bright-copper-test',
      grade: 'bare_bright_copper' as const,
      weightKg: 100,
      contaminationRate: 0,
      contaminationType: 'none' as const,
      label: 'Bare bright copper',
    }];
    const optimal = calculateSmeltPreview(feed, 100, cfg.optimalTempC)!;
    const high = calculateSmeltPreview(feed, 100, cfg.highTempC)!;
    expect(high.heatDurationSec).toBeLessThan(optimal.heatDurationSec);
    expect(high.energyCost).toBeGreaterThan(optimal.energyCost);
    expect(high.finishedIngotsKg).toBeLessThan(optimal.finishedIngotsKg);
  });
});

describe('Phase 3B: Vehicle Shell Crusher, Metal Recovery & Automotive Recycling', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('validates shell eligibility for the crusher and enforces ownership/fluid/staging interlocks', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const vehicle = generateIncomingVehicle(1, 10, mults, {
      forcedConditionPct: 70,
      seed: 999,
    });

    // Unpurchased / uncertified vehicle shell is ineligible
    const check1 = validateShellForCrusher(vehicle);
    expect(check1.eligible).toBe(false);

    // Stripped certified shell is eligible
    const stripped = createTestStrippedShell(999);
    const check2 = validateShellForCrusher(stripped);
    expect(check2.eligible).toBe(true);

    // If fluids not drained and no spill penalty, check should fail
    const undrained = {
      ...stripped,
      fluids: { ...stripped.fluids, oilDrained: false, coolantDrained: false },
    };
    expect(validateShellForCrusher(undrained).eligible).toBe(false);
  });

  it('conserves full wire and alternator mass when calculating remaining shell composition', () => {
    const shell = createTestStrippedShell(778);
    const wire = shell.components.find((c) => c.outputGrade === 'insulated_copper_wire');
    const starter = shell.components.find((c) => c.outputGrade === 'alternator_starter');
    expect(wire).toBeDefined();
    expect(starter).toBeDefined();

    const base = computeRemainingShellState({ ...shell, components: [] });
    const result = computeRemainingShellState({
      ...shell,
      components: [
        { ...wire!, present: true, removed: false, weightKg: 10 },
        { ...starter!, present: true, removed: false, weightKg: 20 },
      ],
    });

    expect(result.shellRemainingWeightKg).toBe(base.shellRemainingWeightKg + 30);
    expect(result.shellComposition.copperKg - base.shellComposition.copperKg).toBe(19.5);
    expect(result.shellComposition.nonMetallicKg - base.shellComposition.nonMetallicKg).toBe(10.5);
    expect(
      result.shellComposition.steelKg +
      result.shellComposition.aluminumKg +
      result.shellComposition.copperKg +
      result.shellComposition.nonMetallicKg
    ).toBe(result.shellRemainingWeightKg);
  });

  it('supports standard-cube crushing for sedan, pickup, and cargo-van shells', () => {
    const mults = useGameStore.getState().marketMultipliers;
    for (const variant of ['sedan', 'pickup', 'van'] as const) {
      const vehicle = generateIncomingVehicle(6, 10, mults, {
        forcedConditionPct: 80,
        seed: 2100 + variant.length,
        variant,
      });
      const components = vehicle.components.map((component) => ({
        ...component,
        removed: component.stage === 'A' || component.stage === 'B',
      }));
      const shellStats = computeRemainingShellState({ ...vehicle, components });
      const shell: VehicleState = {
        ...vehicle,
        owner: 'player',
        components,
        fluids: {
          ...vehicle.fluids,
          oilDrained: true,
          coolantDrained: true,
          spilledPenaltyApplied: false,
        },
        shellCompleted: true,
        location: 'shell_staging',
        shellRemainingWeightKg: shellStats.shellRemainingWeightKg,
        shellComposition: shellStats.shellComposition,
      };
      expect(shell.shellRemainingWeightKg).toBeLessThanOrEqual(1100);
      const outcome = calculateCrusherOutcome(shell, 'standard_cube', 100);
      expect(outcome.deterministicFault).toBeNull();
      expect(outcome.originalWeightKg).toBeGreaterThan(0);
      expect(outcome.crushedWeightKg).toBeLessThanOrEqual(outcome.originalWeightKg);
    }
  });

  it('computes deterministic crushing outcomes, compression quality, and strict material conservation across programs', () => {
    const shell = createTestStrippedShell(777);

    const outcomeStandard = calculateCrusherOutcome(shell, 'standard_cube', 100);
    expect(outcomeStandard.program).toBe('standard_cube');
    expect(outcomeStandard.crushedWeightKg).toBeLessThanOrEqual(outcomeStandard.originalWeightKg);
    expect(outcomeStandard.compressionQualityPct).toBeGreaterThan(70);

    const breakdown = outcomeStandard.recoveredBreakdown;
    const totalOutputSum =
      breakdown.steelKg +
      breakdown.aluminumKg +
      breakdown.copperKg +
      breakdown.residueKg +
      breakdown.processLossKg;

    // Strict conservation check: sum of outputs + process loss equals original shell weight within rounding tolerance
    expect(Math.abs(totalOutputSum - outcomeStandard.originalWeightKg)).toBeLessThan(1.5);

    const highDensity = calculateCrusherOutcome(shell, 'high_density_slab', 100);
    expect(highDensity.compressionQualityPct).toBeGreaterThan(outcomeStandard.compressionQualityPct);
    expect(highDensity.peakExpectedPsi).toBeGreaterThan(outcomeStandard.peakExpectedPsi);
  });

  it.each(['sedan', 'pickup', 'van'] as const)(
    'conserves shell mass for the %s shell across every crusher program',
    (variant) => {
      for (const program of ['standard_cube', 'high_density_slab', 'gentle_recovery'] as const) {
        const shell = createTestStrippedShell(779, variant);
        const wornOutcome = calculateCrusherOutcome(shell, program, 30);
        const breakdown = wornOutcome.recoveredBreakdown;
        const totalAccountedKg =
          breakdown.steelKg +
          breakdown.aluminumKg +
          breakdown.copperKg +
          breakdown.residueKg +
          breakdown.processLossKg;

        expect(breakdown.processLossKg).toBeGreaterThan(0);
        expect(Math.abs(totalAccountedKg - wornOutcome.originalWeightKg)).toBeLessThan(1.5);
        expect(
          wornOutcome.outputItems.reduce((sum, item) => sum + item.weightKg, 0)
        ).toBeCloseTo(wornOutcome.crushedWeightKg, 1);
      }
    }
  );

  it('supports interactive crusher transport, platform locking, guards, power, and cycle execution', () => {
    const stagedShell = createTestStrippedShell(555);

    useGameStore.setState({
      stagedShells: [stagedShell],
    });

    const store = useGameStore.getState();
    expect(store.startShellTransportToCrusher(stagedShell.id)).toBe(true);

    // Tick loading progress to complete transition onto sled
    for (let i = 0; i < 30; i++) {
      useGameStore.getState().tickVehicleCrusher(0.1);
    }

    const cur = useGameStore.getState().vehicleCrusher;
    expect(cur.loadedShell?.id).toBe(stagedShell.id);
    expect(cur.cyclePhase).toBe('idle');

    // Attempting to crush without locking platform or closing guards should fail
    expect(store.startCrusherCycle()).toBe(false);

    store.toggleCrusherPlatformLock();
    store.toggleCrusherGuards();
    store.toggleCrusherPower();

    expect(store.startCrusherCycle()).toBe(true);
    expect(useGameStore.getState().vehicleCrusher.cyclePhase).toBe('compressing');

    // Tick compression stroke to completion
    for (let i = 0; i < 70; i++) {
      useGameStore.getState().tickVehicleCrusher(0.1);
    }

    const finishedCrusher = useGameStore.getState().vehicleCrusher;
    expect(finishedCrusher.uncollectedOutput).not.toBeNull();
    expect(finishedCrusher.uncollectedOutput?.compressionLabel).toBeDefined();
  });

  it('preserves quality when crusher output is separated and sold', () => {
    const mults = useGameStore.getState().marketMultipliers;
    const shell = createTestStrippedShell(333);
    const outcome = calculateCrusherOutcome(shell, 'standard_cube', 100);
    const valuation = estimateCrushedShellValues(outcome, mults);
    expect(valuation.estimatedSeparatedValue).toBeGreaterThan(0);
    expect(valuation.estimatedCubeValue).toBeGreaterThan(0);

    const expectedSeparatedValue = outcome.outputItems.reduce((sum, item) => sum + computeEffectiveItemResaleValue(
      item.grade, item.weightKg, mults, {
        contaminationRate: item.contaminationRate,
        contaminationType: item.contaminationType,
        partConditionPct: item.partConditionPct,
        sortedBonus: item.grade !== 'shred_residue' && item.contaminationRate < 0.05,
      }
    ), 0);
    expect(valuation.estimatedSeparatedValue).toBe(Math.round(expectedSeparatedValue * 100) / 100);

    const currentCrusher = useGameStore.getState().vehicleCrusher;
    useGameStore.setState({ vehicleCrusher: {
      ...currentCrusher,
      dischargeOpen: true,
      uncollectedOutput: {
        crushedId: 'crushed_test', vehicleId: shell.id, modelName: shell.modelName,
        vinShort: shell.vinShort, paintColor: shell.paintColor, program: 'standard_cube',
        originalShellWeightKg: outcome.originalWeightKg, crushedWeightKg: outcome.crushedWeightKg,
        dimensionsCm: outcome.dimensionsCm, compressionQualityPct: outcome.compressionQualityPct,
        compressionLabel: outcome.compressionLabel, energyCostPaid: outcome.energyCost,
        residueDisposalFeePaid: outcome.residueDisposalFee, contaminationRate: outcome.contaminationRate,
        contaminationType: outcome.contaminationType, recoveredBreakdown: outcome.recoveredBreakdown,
        outputItems: outcome.outputItems, producedDay: 1,
        estimatedCubeValue: valuation.estimatedCubeValue, estimatedSeparatedValue: valuation.estimatedSeparatedValue,
      },
    }});
    expect(useGameStore.getState().separateCrushedShellOutput()).toBe(true);
    const separated = useGameStore.getState().items.filter(item => item.sourceVehicleId === shell.id);
    expect(separated).toHaveLength(outcome.outputItems.length);
    expect(separated.map(item => item.partConditionPct)).toEqual(outcome.outputItems.map(item => item.partConditionPct));

    // Once output is atomically transferred to yard inventory, a repeat action
    // must not mint a second set of lots.
    expect(useGameStore.getState().separateCrushedShellOutput()).toBe(false);
    expect(useGameStore.getState().items.filter(item => item.sourceVehicleId === shell.id)).toHaveLength(
      outcome.outputItems.length
    );
  });

  it('migrates save schema v5 to v6 losslessly and verifies checksums', () => {
    const v5Data: SaveDataV5 = {
      cash: 2500,
      reputation: 20,
      xp: 150,
      dayNumber: 4,
      totalKgSold: 450,
      totalSalesCount: 12,
      playerPosition: [0, 0, 0],
      playerYaw: 0,
      playerPitch: 0,
      cameraMode: 'fps',
      equippedTool: 'hands',
      heldItemId: null,
      marketMultipliers: { aluminum_can: 1.1 } as any,
      items: [],
      activeCustomer: null,
      purchaseHistory: [],
      wireStripper: useGameStore.getState().wireStripper,
      hydraulicBaler: useGameStore.getState().hydraulicBaler,
      activeVehicle: null,
      dismantlingJob: null,
      stagedShells: [],
      vehicleHistory: [],
      settings: { fpsCap: 60, soundEnabled: true, hapticsEnabled: true, lookSensitivity: 1.0 },
    };

    const v6Data = migrateV5ToV6(v5Data);
    expect(v6Data.vehicleCrusher).toBeDefined();
    expect(v6Data.vehicleCrusher.conditionPct).toBe(100);

    const payload = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      savedAtIso: new Date().toISOString(),
      checksum: computeSaveChecksum(v6Data),
      data: v6Data,
    };

    const validated = validateSavePayload(payload);
    expect(validated).not.toBeNull();
    expect(validated?.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(validated?.data.vehicleCrusher).toBeDefined();
  });
});
