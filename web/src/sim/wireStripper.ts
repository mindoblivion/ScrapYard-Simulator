import type { ContaminationType, MetalGradeId, WireCondition } from './materials';
import { WIRE_STRIPPER_POS } from './yardLayout';

export type WireStripperStatus = 'idle' | 'running' | 'jammed' | 'estop';

export interface LoadedWireSpec {
  itemId: string;
  /** Source vehicle for the vehicle-profit ledger, when this wire came from a dismantled car. */
  sourceVehicleId?: string;
  wireCondition: WireCondition;
  weightKg: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
}

export interface WireStripperState {
  position: [number, number, number];
  conditionPct: number;
  bladeSetting: 1 | 2 | 3 | 4 | 5;
  feedSpeed: 1 | 2 | 3;
  status: WireStripperStatus;
  loadedWire: LoadedWireSpec | null;
  progress: number; // 0..1
  jamClearedCount: number;
  jamReason: string | null;
  uncollectedCopperKg: number;
  uncollectedInsulationKg: number;
  /** Provenance is retained only while every batch in the tray has the same source. */
  uncollectedCopperSourceVehicleId?: string | null;
  uncollectedInsulationSourceVehicleId?: string | null;
  totalProcessedKg: number;
  totalPowerCostPaid: number;
}

export interface WireConditionSpec {
  id: WireCondition;
  label: string;
  shortHint: string;
  idealBladeSetting: 1 | 2 | 3 | 4 | 5;
  baseCopperRatio: number;
  baseInsulationRatio: number;
  baseLossRatio: number;
  baseDurationSec: number;
  jamSusceptibility: number;
}

export { WIRE_STRIPPER_POS } from './yardLayout';

export const WIRE_CONDITION_SPECS: Record<WireCondition, WireConditionSpec> = {
  clean_wire: {
    id: 'clean_wire',
    label: 'Clean #12 Copper Wire',
    shortHint: 'Thin uniform jacket — ideal Blade Setting 2',
    idealBladeSetting: 2,
    baseCopperRatio: 0.72,
    baseInsulationRatio: 0.26,
    baseLossRatio: 0.02,
    baseDurationSec: 5.0,
    jamSusceptibility: 0.05,
  },
  mixed_wire: {
    id: 'mixed_wire',
    label: 'Mixed Electrical Wire',
    shortHint: 'Varying gauges — ideal Blade Setting 3',
    idealBladeSetting: 3,
    baseCopperRatio: 0.64,
    baseInsulationRatio: 0.31,
    baseLossRatio: 0.05,
    baseDurationSec: 6.0,
    jamSusceptibility: 0.15,
  },
  heavy_insulated: {
    id: 'heavy_insulated',
    label: 'Heavy Jacketed Cable',
    shortHint: 'Thick outer sheath — ideal Blade Setting 4',
    idealBladeSetting: 4,
    baseCopperRatio: 0.54,
    baseInsulationRatio: 0.4,
    baseLossRatio: 0.06,
    baseDurationSec: 7.2,
    jamSusceptibility: 0.22,
  },
  damaged_contaminated: {
    id: 'damaged_contaminated',
    label: 'Damaged / Tangled Wire',
    shortHint: 'Kinked & dirty — ideal Blade Setting 3, Slow Feed',
    idealBladeSetting: 3,
    baseCopperRatio: 0.48,
    baseInsulationRatio: 0.36,
    baseLossRatio: 0.16,
    baseDurationSec: 7.5,
    jamSusceptibility: 0.45,
  },
};

export interface StrippingOutcome {
  copperKg: number;
  insulationKg: number;
  lossKg: number;
  powerCost: number;
  durationSec: number;
  bladeEfficiencyPct: number;
  willJamAtProgress: number | null;
  jamReason: string | null;
}

export function createInitialWireStripperState(): WireStripperState {
  return {
    position: [...WIRE_STRIPPER_POS],
    conditionPct: 100,
    bladeSetting: 2,
    feedSpeed: 2,
    status: 'idle',
    loadedWire: null,
    progress: 0,
    jamClearedCount: 0,
    jamReason: null,
    uncollectedCopperKg: 0,
    uncollectedInsulationKg: 0,
    uncollectedCopperSourceVehicleId: null,
    uncollectedInsulationSourceVehicleId: null,
    totalProcessedKg: 0,
    totalPowerCostPaid: 0,
  };
}

export function isValidWireInput(grade: MetalGradeId, contaminationType?: ContaminationType): {
  valid: boolean;
  reason?: string;
} {
  if (grade !== 'insulated_copper_wire') {
    return {
      valid: false,
      reason: 'Only insulated copper wire can enter the wire stripper feed chute',
    };
  }
  if (contaminationType === 'iron_core') {
    return {
      valid: false,
      reason: 'Ferrous steel-core cable would shatter stripper blades! Use magnet first.',
    };
  }
  return { valid: true };
}

export function calculateStrippingOutcome(
  loaded: LoadedWireSpec,
  bladeSetting: 1 | 2 | 3 | 4 | 5,
  feedSpeed: 1 | 2 | 3,
  conditionPct: number,
  yieldBonusPct = 0
): StrippingOutcome {
  const spec = WIRE_CONDITION_SPECS[loaded.wireCondition];
  const bladeDelta = bladeSetting - spec.idealBladeSetting;
  const absDelta = Math.abs(bladeDelta);

  // Too tight (< ideal) shaves/nicks copper; too loose (> ideal) leaves unstripped bits
  const bladePenalty =
    bladeDelta < 0 ? absDelta * 0.085 : bladeDelta > 0 ? absDelta * 0.06 : 0;

  // High speed slightly lowers precision on messy wire
  const speedPenalty =
    feedSpeed === 3 && loaded.wireCondition !== 'clean_wire' ? 0.04 : 0;

  // Machine condition bonus/penalty (below 50% degrades yield slightly)
  const wearPenalty = conditionPct < 50 ? (50 - conditionPct) * 0.002 : 0;

  // Extra contamination from item itself reduces usable copper & adds waste
  const extraContam = Math.max(0, Math.min(0.35, loaded.contaminationRate * 0.45));

  const baseCopperRatio = Math.max(
    0.2,
    spec.baseCopperRatio - bladePenalty - speedPenalty - wearPenalty - extraContam
  );
  const rawInsulationRatio = Math.max(
    0.1,
    spec.baseInsulationRatio + extraContam * 0.6 - (bladeDelta > 0 ? absDelta * 0.03 : 0)
  );
  // Recovery streams must share the original input mass. On highly contaminated
  // wire, the independent copper/insulation modifiers can otherwise sum above
  // 100%, creating material. Clamp insulation to the mass left after copper.
  const effectiveInsulationRatio = Math.min(
    rawInsulationRatio,
    Math.max(0, 1 - baseCopperRatio)
  );
  const availableLossRatio = Math.max(
    0,
    1 - baseCopperRatio - effectiveInsulationRatio
  );
  // The specialization's yield bonus recovers part of process loss as copper;
  // it never adds mass on top of the input.
  const safeYieldBonusPct =
    typeof yieldBonusPct === 'number' && Number.isFinite(yieldBonusPct)
      ? Math.max(0, Math.min(100, yieldBonusPct))
      : 0;
  const recoveredCopperBonus = Math.min(
    availableLossRatio,
    baseCopperRatio * (safeYieldBonusPct / 100)
  );
  const effectiveCopperRatio = baseCopperRatio + recoveredCopperBonus;

  const copperKg = Math.round(loaded.weightKg * effectiveCopperRatio * 100) / 100;
  const insulationKg =
    Math.round(loaded.weightKg * effectiveInsulationRatio * 100) / 100;
  const lossKg = Math.max(
    0,
    Math.round((loaded.weightKg - copperKg - insulationKg) * 100) / 100
  );

  const speedTimeDivisor = feedSpeed === 1 ? 0.72 : feedSpeed === 2 ? 1.0 : 1.45;
  const weightScale = 0.7 + loaded.weightKg * 0.1;
  const durationSec =
    Math.round(((spec.baseDurationSec * weightScale) / speedTimeDivisor) * 10) / 10;

  const ratePerKg = feedSpeed === 1 ? 0.04 : feedSpeed === 2 ? 0.06 : 0.09;
  const powerCost = Math.max(0.25, Math.round(loaded.weightKg * ratePerKg * 100) / 100);

  const bladeEfficiencyPct = Math.max(
    55,
    Math.round((1 - bladePenalty - speedPenalty - wearPenalty) * 100)
  );

  // Deterministic jam rules
  let willJamAtProgress: number | null = null;
  let jamReason: string | null = null;

  if (bladeDelta <= -2) {
    willJamAtProgress = 0.35;
    jamReason = 'Blade gap too tight for cable gauge — copper wedged in rollers!';
  } else if (bladeDelta >= 2) {
    willJamAtProgress = 0.5;
    jamReason = 'Blade gap too wide — loose jacket bunched up in feed guide!';
  } else if (loaded.wireCondition === 'damaged_contaminated' && feedSpeed === 3) {
    willJamAtProgress = 0.42;
    jamReason = 'Tangled/damaged wire snagged at high speed — slow feed recommended!';
  } else if (loaded.wireCondition === 'heavy_insulated' && feedSpeed === 3 && absDelta >= 1) {
    willJamAtProgress = 0.58;
    jamReason = 'Heavy cable overloaded rollers at Speed 3!';
  }

  return {
    copperKg,
    insulationKg,
    lossKg,
    powerCost,
    durationSec,
    bladeEfficiencyPct,
    willJamAtProgress,
    jamReason,
  };
}
