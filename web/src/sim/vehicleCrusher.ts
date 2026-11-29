import {
  computeEffectiveItemResaleValue,
  type ContaminationType,
  type MetalGradeId,
} from './materials';
import type { VehicleShellComposition, VehicleState } from './vehicles';

export type CrusherProgram =
  | 'standard_cube'
  | 'high_density_slab'
  | 'gentle_recovery';

export type CrusherCyclePhase =
  | 'idle'
  | 'loading'
  | 'compressing'
  | 'compressed'
  | 'retracting';

export type CrusherFaultState =
  | 'none'
  | 'estop'
  | 'platform_interlock'
  | 'guard_interlock'
  | 'discharge_interlock'
  | 'overpressure'
  | 'overload'
  | 'hydraulic_low';

export interface CrushedOutputMaterialSpec {
  grade: MetalGradeId;
  label: string;
  weightKg: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  partConditionPct: number;
}

export interface CrushedVehicleShellMeta {
  crushedId: string;
  vehicleId: string;
  modelName: string;
  vinShort: string;
  paintColor: string;
  program: CrusherProgram;
  originalShellWeightKg: number;
  crushedWeightKg: number;
  dimensionsCm: [number, number, number];
  compressionQualityPct: number;
  compressionLabel: 'High-Density Slab' | 'Standard Car Cube' | 'Low-Compaction Bale';
  energyCostPaid: number;
  residueDisposalFeePaid: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  recoveredBreakdown: {
    steelKg: number;
    aluminumKg: number;
    copperKg: number;
    residueKg: number;
    processLossKg: number;
  };
  outputItems: CrushedOutputMaterialSpec[];
  producedDay: number;
  estimatedCubeValue: number;
  estimatedSeparatedValue: number;
}

export interface VehicleCrusherState {
  position: [number, number, number];
  conditionPct: number;
  platformLocked: boolean;
  guardsClosed: boolean;
  dischargeOpen: boolean;
  hydraulicPowerOn: boolean;
  program: CrusherProgram;
  cyclePhase: CrusherCyclePhase;
  crushProgress: number; // 0 = retracted, 1 = full downward crush stroke
  transportProgress: number; // 0 = staging pad, 1 = seated inside crusher sled
  currentPressurePsi: number;
  faultState: CrusherFaultState;
  faultReason: string | null;
  transportingShell: VehicleState | null;
  loadedShell: VehicleState | null;
  uncollectedOutput: CrushedVehicleShellMeta | null;
  totalShellsCrushed: number;
  totalCrushedKg: number;
  totalEnergyCostPaid: number;
  totalDisposalCostPaid: number;
}

export const CRUSHER_POS: [number, number, number] = [7.25, 0, 8.0];
export const CRUSHER_LOAD_POS: [number, number, number] = [7.25, 0.34, 8.0];
export const CRUSHER_OUTPUT_POS: [number, number, number] = [4.65, 0, 8.35];

export const CRUSHER_CONFIG = {
  maxSafeWeightKg: 820,
  overloadFaultWeightKg: 890,
  overpressureTripPsi: 3420,
  transportDurationSec: 2.4,
  wearPerCycleBase: 2.2,
  serviceCost: 48,
  residueDisposalFeePerKg: 0.09,
};

export const CRUSHER_PROGRAMS: Record<
  CrusherProgram,
  {
    label: string;
    shortLabel: string;
    targetPsi: number;
    strokeDurationSec: number;
    energyCostPerKg: number;
    metalRecoveryFactor: number;
    qualityPctBase: number;
    wearMultiplier: number;
    heightScale: number;
    compressionLabel: CrushedVehicleShellMeta['compressionLabel'];
  }
> = {
  standard_cube: {
    label: 'Standard Car Cube (2600 PSI)',
    shortLabel: 'STANDARD CUBE',
    targetPsi: 2600,
    strokeDurationSec: 5.2,
    energyCostPerKg: 0.032,
    metalRecoveryFactor: 0.96,
    qualityPctBase: 84,
    wearMultiplier: 1.0,
    heightScale: 0.28,
    compressionLabel: 'Standard Car Cube',
  },
  high_density_slab: {
    label: 'High-Density Slab (3250 PSI)',
    shortLabel: 'HIGH DENSITY',
    targetPsi: 3250,
    strokeDurationSec: 6.4,
    energyCostPerKg: 0.046,
    metalRecoveryFactor: 0.94,
    qualityPctBase: 94,
    wearMultiplier: 1.45,
    heightScale: 0.22,
    compressionLabel: 'High-Density Slab',
  },
  gentle_recovery: {
    label: 'Recovery Crush (2050 PSI)',
    shortLabel: 'RECOVERY MODE',
    targetPsi: 2050,
    strokeDurationSec: 4.5,
    energyCostPerKg: 0.024,
    metalRecoveryFactor: 0.985,
    qualityPctBase: 76,
    wearMultiplier: 0.72,
    heightScale: 0.34,
    compressionLabel: 'Low-Compaction Bale',
  },
};

export function createInitialVehicleCrusherState(): VehicleCrusherState {
  return {
    position: [...CRUSHER_POS],
    conditionPct: 100,
    platformLocked: false,
    guardsClosed: false,
    dischargeOpen: false,
    hydraulicPowerOn: false,
    program: 'standard_cube',
    cyclePhase: 'idle',
    crushProgress: 0,
    transportProgress: 0,
    currentPressurePsi: 0,
    faultState: 'none',
    faultReason: null,
    transportingShell: null,
    loadedShell: null,
    uncollectedOutput: null,
    totalShellsCrushed: 0,
    totalCrushedKg: 0,
    totalEnergyCostPaid: 0,
    totalDisposalCostPaid: 0,
  };
}

export function isPointInsideCrusherOutputBench(x: number, z: number): boolean {
  return (
    Math.abs(x - CRUSHER_OUTPUT_POS[0]) <= 0.95 &&
    Math.abs(z - CRUSHER_OUTPUT_POS[2]) <= 0.85
  );
}

export function validateShellForCrusher(
  shell: VehicleState | null | undefined
): { eligible: boolean; reason?: string } {
  if (!shell) {
    return { eligible: false, reason: 'No stripped vehicle shell selected.' };
  }
  if (shell.owner !== 'player') {
    return {
      eligible: false,
      reason: 'Ownership check failed: only player-owned vehicles may enter the crusher.',
    };
  }
  if (shell.crushed) {
    return {
      eligible: false,
      reason: 'This vehicle shell has already been crushed.',
    };
  }
  if (!shell.shellCompleted || shell.location !== 'shell_staging') {
    return {
      eligible: false,
      reason:
        'Only certified stripped shells staged on the Crusher Staging Pad can enter the crusher.',
    };
  }

  const remainingValuable = shell.components.filter(
    (c) => c.present && !c.removed && (c.stage === 'A' || c.stage === 'B')
  );
  if (remainingValuable.length > 0) {
    return {
      eligible: false,
      reason: `Remove ${remainingValuable.length} remaining Stage A/B valuable part(s) before crushing.`,
    };
  }

  if (
    (!shell.fluids.oilDrained || !shell.fluids.coolantDrained) &&
    !shell.fluids.spilledPenaltyApplied
  ) {
    return {
      eligible: false,
      reason: 'Drain engine oil and coolant before loading shell into the crusher.',
    };
  }

  const compTotal =
    shell.shellComposition.steelKg +
    shell.shellComposition.aluminumKg +
    shell.shellComposition.copperKg +
    shell.shellComposition.nonMetallicKg;

  if (shell.shellRemainingWeightKg <= 50 || compTotal <= 50) {
    return {
      eligible: false,
      reason: 'Shell composition weight is invalid or already depleted.',
    };
  }

  return { eligible: true };
}

export interface CrusherSimulationOutcome {
  program: CrusherProgram;
  originalWeightKg: number;
  crushedWeightKg: number;
  dimensionsCm: [number, number, number];
  compressionQualityPct: number;
  compressionLabel: CrushedVehicleShellMeta['compressionLabel'];
  energyCost: number;
  residueDisposalFee: number;
  wearLoss: number;
  peakExpectedPsi: number;
  strokeDurationSec: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  recoveredBreakdown: CrushedVehicleShellMeta['recoveredBreakdown'];
  outputItems: CrushedOutputMaterialSpec[];
  deterministicFault: {
    faultState: CrusherFaultState;
    atProgress: number;
    reason: string;
  } | null;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function calculateCrusherOutcome(
  shell: VehicleState,
  program: CrusherProgram,
  conditionPct: number,
  /** Extra metal recovery percentage from the Crusher Platen Refit upgrade. */
  recoveryBonusPct = 0
): CrusherSimulationOutcome {
  const spec = CRUSHER_PROGRAMS[program];
  const comp: VehicleShellComposition = shell.shellComposition;

  const originalCompTotal =
    comp.steelKg + comp.aluminumKg + comp.copperKg + comp.nonMetallicKg;
  const originalWeightKg = round1(
    Math.min(shell.shellRemainingWeightKg, originalCompTotal)
  );

  // Fluid spill in Stage C adds oil/grease residue across recovered outputs
  const hadFluidSpill =
    !shell.fluids.oilDrained || !shell.fluids.coolantDrained;
  const contaminationRate = hadFluidSpill ? 0.14 : 0;
  const contaminationType: ContaminationType = hadFluidSpill
    ? 'oil_grease'
    : 'none';

  // Machine wear slightly reduces metallic separation efficiency, never exceeding input composition
  const wearPenaltyFactor = conditionPct < 60 ? (60 - conditionPct) * 0.002 : 0;
  const effectiveRecovery = Math.max(
    0.78,
    Math.min(0.99, spec.metalRecoveryFactor - wearPenaltyFactor + recoveryBonusPct / 100)
  );

  // Strict conservation: each recovered metal <= original composition category
  const steelKg = round1(Math.min(comp.steelKg, comp.steelKg * effectiveRecovery));
  const aluminumKg = round1(
    Math.min(comp.aluminumKg, comp.aluminumKg * effectiveRecovery)
  );
  const copperKg = round1(
    Math.min(comp.copperKg, comp.copperKg * Math.max(0.82, effectiveRecovery - 0.02))
  );

  const metalInputTotal = comp.steelKg + comp.aluminumKg + comp.copperKg;
  const metalRecoveredTotal = steelKg + aluminumKg + copperKg;
  const unrecoveredMetalRemainder = Math.max(0, metalInputTotal - metalRecoveredTotal);

  // Small moisture/rust scale flake loss (1.5% - 2.5%) leaves total output strictly <= originalWeightKg
  const processLossRatio = program === 'high_density_slab' ? 0.022 : 0.015;
  const processLossKg = round1(Math.max(0.5, originalWeightKg * processLossRatio));
  const maxAllowedResidue = Math.max(
    0,
    round1(originalWeightKg - metalRecoveredTotal - processLossKg)
  );
  const rawResidue = comp.nonMetallicKg + unrecoveredMetalRemainder * 0.65;
  const residueKg = round1(Math.max(0, Math.min(maxAllowedResidue, rawResidue)));

  const crushedWeightKg = round1(metalRecoveredTotal + residueKg);

  const qualityWearDrop = conditionPct < 60 ? (60 - conditionPct) * 0.32 : 0;
  const compressionQualityPct = Math.max(
    45,
    Math.min(
      100,
      Math.round(spec.qualityPctBase - qualityWearDrop - (hadFluidSpill ? 8 : 0))
    )
  );

  const heightCm =
    program === 'high_density_slab' ? 42 : program === 'standard_cube' ? 54 : 66;
  const lengthCm = program === 'high_density_slab' ? 195 : 215;
  const widthCm = 148;
  const dimensionsCm: [number, number, number] = [lengthCm, heightCm, widthCm];

  const energyCost = Math.max(
    8,
    round2(originalWeightKg * spec.energyCostPerKg)
  );
  const residueDisposalFee = round2(
    residueKg * CRUSHER_CONFIG.residueDisposalFeePerKg
  );
  const wearLoss = round1(CRUSHER_CONFIG.wearPerCycleBase * spec.wearMultiplier);

  // Hydraulic peak pressure scales with remaining shell weight & density program
  const weightOverloadFactor = Math.max(
    0,
    (originalWeightKg - 660) / 140
  );
  const peakExpectedPsi = Math.round(spec.targetPsi + weightOverloadFactor * 260);
  const strokeDurationSec =
    Math.round(
      spec.strokeDurationSec * (0.9 + (originalWeightKg / 850) * 0.25) * 10
    ) / 10;

  let deterministicFault: CrusherSimulationOutcome['deterministicFault'] = null;
  if (conditionPct < 25) {
    deterministicFault = {
      faultState: 'hydraulic_low',
      atProgress: 0.22,
      reason:
        'Main crusher hydraulic seals & fluid pressure critical (<25%) — service HPU!',
    };
  } else if (originalWeightKg >= CRUSHER_CONFIG.overloadFaultWeightKg) {
    deterministicFault = {
      faultState: 'overload',
      atProgress: 0.45,
      reason: `Shell mass (${originalWeightKg.toFixed(0)} kg) exceeds structural platen limit (${CRUSHER_CONFIG.overloadFaultWeightKg} kg) — abort & verify weight!`,
    };
  } else if (peakExpectedPsi >= CRUSHER_CONFIG.overpressureTripPsi) {
    deterministicFault = {
      faultState: 'overpressure',
      atProgress: 0.72,
      reason: `High-density relief tripped at ${peakExpectedPsi} PSI (limit ${CRUSHER_CONFIG.overpressureTripPsi} PSI) — bleed pressure & switch to Standard Cube!`,
    };
  }

  const outputItems: CrushedOutputMaterialSpec[] = [];
  if (steelKg > 0) {
    outputItems.push({
      grade: 'ferrous_steel',
      label: `Crushed Shell Steel (${shell.vinShort})`,
      weightKg: steelKg,
      contaminationRate,
      contaminationType,
      partConditionPct: Math.max(40, compressionQualityPct),
    });
  }
  if (aluminumKg > 0) {
    outputItems.push({
      grade: 'aluminum_sheet',
      label: `Recovered Shell Aluminum (${shell.vinShort})`,
      weightKg: aluminumKg,
      contaminationRate,
      contaminationType,
      partConditionPct: Math.max(45, compressionQualityPct),
    });
  }
  if (copperKg > 0) {
    outputItems.push({
      grade: 'copper_pipe',
      label: `Recovered Shell Copper (${shell.vinShort})`,
      weightKg: copperKg,
      contaminationRate,
      contaminationType,
      partConditionPct: Math.max(45, compressionQualityPct),
    });
  }
  if (residueKg > 0) {
    outputItems.push({
      grade: 'shred_residue',
      label: `Automotive Shred Residue (${shell.vinShort})`,
      weightKg: residueKg,
      contaminationRate: 0,
      contaminationType: 'none',
      partConditionPct: 50,
    });
  }

  return {
    program,
    originalWeightKg,
    crushedWeightKg,
    dimensionsCm,
    compressionQualityPct,
    compressionLabel: spec.compressionLabel,
    energyCost,
    residueDisposalFee,
    wearLoss,
    peakExpectedPsi,
    strokeDurationSec,
    contaminationRate,
    contaminationType,
    recoveredBreakdown: {
      steelKg,
      aluminumKg,
      copperKg,
      residueKg,
      processLossKg,
    },
    outputItems,
    deterministicFault,
  };
}

export function estimateCrushedShellValues(
  outcome: CrusherSimulationOutcome,
  marketMultipliers: Record<MetalGradeId, number>
): { estimatedCubeValue: number; estimatedSeparatedValue: number } {
  const estimatedCubeValue = computeEffectiveItemResaleValue(
    'crushed_vehicle_shell',
    outcome.crushedWeightKg,
    marketMultipliers,
    {
      contaminationRate: outcome.contaminationRate,
      contaminationType: outcome.contaminationType,
      compressionQualityPct: outcome.compressionQualityPct,
    }
  );

  let separatedTotal = 0;
  for (const out of outcome.outputItems) {
    separatedTotal += computeEffectiveItemResaleValue(
      out.grade,
      out.weightKg,
      marketMultipliers,
      {
        contaminationRate: out.contaminationRate,
        contaminationType: out.contaminationType,
        sortedBonus: out.grade !== 'shred_residue' && out.contaminationRate < 0.05,
      }
    );
  }

  return {
    estimatedCubeValue: round2(estimatedCubeValue),
    estimatedSeparatedValue: round2(separatedTotal),
  };
}
