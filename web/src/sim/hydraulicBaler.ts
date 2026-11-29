import type { ContaminationType, MetalGradeId } from './materials';

export type BalerDoorState = 'open' | 'closed';
export type BalerRamPhase = 'retracted' | 'extending' | 'compressed' | 'retracting';
export type BalerFaultState =
  | 'none'
  | 'estop'
  | 'door_interlock'
  | 'overpressure'
  | 'overload'
  | 'jam'
  | 'hydraulic_low';

export interface BalerLoadedItem {
  itemId: string;
  grade: MetalGradeId;
  weightKg: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  inputValueAtLoad: number;
}

export interface FinishedBaleMeta {
  baleId: string;
  materialType: 'aluminum';
  composition: Array<{ grade: MetalGradeId; weightKg: number; ratio: number }>;
  totalWeightKg: number;
  dimensionsCm: [number, number, number];
  compressionQuality: 'Mill Grade A' | 'Standard Grade B' | 'Contaminated / Loose';
  compressionQualityPct: number;
  producedDay: number;
  estimatedResaleValue: number;
  powerCostPaid: number;
}

export interface HydraulicBalerState {
  position: [number, number, number];
  conditionPct: number;
  doorState: BalerDoorState;
  doorLocked: boolean;
  hydraulicPowerOn: boolean;
  targetPressurePsi: 1800 | 2400 | 3000;
  currentPressurePsi: number;
  ramPhase: BalerRamPhase;
  ramPosition: number; // 0 = retracted, 1 = full compression stroke
  dischargeOpen: boolean;
  faultState: BalerFaultState;
  faultReason: string | null;
  loadedItems: BalerLoadedItem[];
  uncollectedBale: FinishedBaleMeta | null;
  jamClearedCount: number;
  totalBalesProduced: number;
  totalBaledKg: number;
  totalPowerCostPaid: number;
}

export const BALER_POS: [number, number, number] = [-6.4, 0, 5.0];
export const BALE_STORAGE_POS: [number, number, number] = [-6.4, 0, 7.8];

export const BALER_CONFIG = {
  maxCapacityKg: 18.0,
  maxItemCount: 6,
  minBaleWeightKg: 1.5,
  nominalPressurePsi: 2400,
  overpressureTripPsi: 2950,
  baseStrokeDurationSec: 5.5,
  energyCostPerKg: 0.05,
  minEnergyCost: 0.3,
  processLossRatioClean: 0.02,
  processLossRatioContam: 0.06,
  wearPerCycleBase: 1.4,
  serviceCost: 30,
};

export function createInitialHydraulicBalerState(): HydraulicBalerState {
  return {
    position: [...BALER_POS],
    conditionPct: 100,
    doorState: 'open',
    doorLocked: false,
    hydraulicPowerOn: false,
    targetPressurePsi: 2400,
    currentPressurePsi: 0,
    ramPhase: 'retracted',
    ramPosition: 0,
    dischargeOpen: false,
    faultState: 'none',
    faultReason: null,
    loadedItems: [],
    uncollectedBale: null,
    jamClearedCount: 0,
    totalBalesProduced: 0,
    totalBaledKg: 0,
    totalPowerCostPaid: 0,
  };
}

export function isValidBalerInput(
  grade: MetalGradeId,
  contaminationType: ContaminationType = 'none'
): { valid: boolean; reason?: string } {
  if (grade !== 'aluminum_can' && grade !== 'aluminum_sheet') {
    return {
      valid: false,
      reason:
        'Hydraulic Baler only accepts Aluminum Cans and Aluminum Sheet scrap!',
    };
  }
  if (contaminationType === 'iron_core') {
    return {
      valid: false,
      reason:
        'Ferrous iron-core contamination detected! Remove steel before baling.',
    };
  }
  return { valid: true };
}

export function getBalerLoadSummary(items: BalerLoadedItem[]): {
  itemCount: number;
  totalWeightKg: number;
  fillRatio: number;
  canKg: number;
  sheetKg: number;
  avgContaminationRate: number;
  totalInputValue: number;
} {
  let totalWeightKg = 0;
  let canKg = 0;
  let sheetKg = 0;
  let weightedContam = 0;
  let totalInputValue = 0;

  for (const item of items) {
    totalWeightKg += item.weightKg;
    if (item.grade === 'aluminum_can') canKg += item.weightKg;
    if (item.grade === 'aluminum_sheet') sheetKg += item.weightKg;
    weightedContam += item.weightKg * item.contaminationRate;
    totalInputValue += item.inputValueAtLoad;
  }

  const roundedWeight = Math.round(totalWeightKg * 100) / 100;
  return {
    itemCount: items.length,
    totalWeightKg: roundedWeight,
    fillRatio: Math.min(1, roundedWeight / BALER_CONFIG.maxCapacityKg),
    canKg: Math.round(canKg * 100) / 100,
    sheetKg: Math.round(sheetKg * 100) / 100,
    avgContaminationRate:
      totalWeightKg > 0 ? Math.round((weightedContam / totalWeightKg) * 1000) / 1000 : 0,
    totalInputValue: Math.round(totalInputValue * 100) / 100,
  };
}

export interface BalerSimulationOutcome {
  finishedWeightKg: number;
  lossKg: number;
  dimensionsCm: [number, number, number];
  compressionQuality: 'Mill Grade A' | 'Standard Grade B' | 'Contaminated / Loose';
  compressionQualityPct: number;
  qualityPriceFactor: number;
  powerCost: number;
  strokeDurationSec: number;
  peakExpectedPsi: number;
  deterministicFault: {
    faultState: BalerFaultState;
    atRamPos: number;
    reason: string;
  } | null;
}

export function calculateBalerCompressionOutcome(
  loadedItems: BalerLoadedItem[],
  targetPressurePsi: 1800 | 2400 | 3000,
  conditionPct: number,
  jamClearedCount: number,
  /** Extra bale grade points from the Baler Power Unit upgrade. */
  qualityBonusPct = 0
): BalerSimulationOutcome {
  const summary = getBalerLoadSummary(loadedItems);
  const rawWeight = summary.totalWeightKg;

  const lossRatio =
    summary.avgContaminationRate >= 0.08
      ? BALER_CONFIG.processLossRatioContam
      : BALER_CONFIG.processLossRatioClean;
  const finishedWeightKg = Math.max(
    0.5,
    Math.round(rawWeight * (1 - lossRatio) * 100) / 100
  );
  const lossKg = Math.max(0, Math.round((rawWeight - finishedWeightKg) * 100) / 100);

  const pressureFactor =
    targetPressurePsi === 3000 ? 1.05 : targetPressurePsi === 2400 ? 1.0 : 0.88;
  const wearPenalty = conditionPct < 55 ? (55 - conditionPct) * 0.35 : 0;
  const contamPenalty = summary.avgContaminationRate * 90;

  const compressionQualityPct = Math.max(
    45,
    Math.min(
      100,
      Math.round(92 * pressureFactor - wearPenalty - contamPenalty + qualityBonusPct)
    )
  );

  let compressionQuality: FinishedBaleMeta['compressionQuality'] = 'Standard Grade B';
  if (summary.avgContaminationRate >= 0.08 || compressionQualityPct < 70) {
    compressionQuality = 'Contaminated / Loose';
  } else if (compressionQualityPct >= 88) {
    compressionQuality = 'Mill Grade A';
  }

  const qualityPriceFactor =
    compressionQuality === 'Mill Grade A'
      ? 1.04
      : compressionQuality === 'Standard Grade B'
        ? 0.96
        : 0.78;

  const heightCm = Math.max(
    26,
    Math.min(58, Math.round(24 + (finishedWeightKg / BALER_CONFIG.maxCapacityKg) * 32))
  );
  const depthCm = targetPressurePsi === 1800 ? 46 : targetPressurePsi === 2400 ? 40 : 36;
  const dimensionsCm: [number, number, number] = [60, heightCm, depthCm];

  const pressureSpeedFactor =
    targetPressurePsi === 1800 ? 0.85 : targetPressurePsi === 2400 ? 1.0 : 1.18;
  const strokeDurationSec =
    Math.round(
      BALER_CONFIG.baseStrokeDurationSec *
        (0.75 + (rawWeight / BALER_CONFIG.maxCapacityKg) * 0.55) *
        pressureSpeedFactor *
        10
    ) / 10;

  const pressurePowerMult =
    targetPressurePsi === 1800 ? 0.8 : targetPressurePsi === 2400 ? 1.0 : 1.35;
  const powerCost = Math.max(
    BALER_CONFIG.minEnergyCost,
    Math.round(rawWeight * BALER_CONFIG.energyCostPerKg * pressurePowerMult * 100) / 100
  );

  // Peak expected hydraulic pressure rises with dense sheet fraction & high target setting
  const sheetShare = rawWeight > 0 ? summary.sheetKg / rawWeight : 0;
  const loadResistancePsi = Math.round(
    (rawWeight / BALER_CONFIG.maxCapacityKg) * 180 + sheetShare * 110
  );
  const peakExpectedPsi = targetPressurePsi + loadResistancePsi;

  // Deterministic faults for realistic safety training & testing
  let deterministicFault: BalerSimulationOutcome['deterministicFault'] = null;
  if (conditionPct < 25) {
    deterministicFault = {
      faultState: 'hydraulic_low',
      atRamPos: 0.2,
      reason: 'Hydraulic seals & fluid pressure too low (<25% condition) — service pump!',
    };
  } else if (targetPressurePsi === 3000 && peakExpectedPsi >= BALER_CONFIG.overpressureTripPsi) {
    deterministicFault = {
      faultState: 'overpressure',
      atRamPos: 0.72,
      reason: `Chamber resistance spiked pressure to ${peakExpectedPsi} PSI (limit ${BALER_CONFIG.overpressureTripPsi} PSI)! Bleed relief valve & drop to 2400 PSI.`,
    };
  } else if (
    jamClearedCount === 0 &&
    summary.avgContaminationRate >= 0.15 &&
    rawWeight >= 8.0
  ) {
    deterministicFault = {
      faultState: 'jam',
      atRamPos: 0.54,
      reason: 'Sticky/contaminated scrap bridged against chamber wall — clear jam!',
    };
  }

  return {
    finishedWeightKg,
    lossKg,
    dimensionsCm,
    compressionQuality,
    compressionQualityPct,
    qualityPriceFactor,
    powerCost,
    strokeDurationSec,
    peakExpectedPsi,
    deterministicFault,
  };
}

export function isPointInsideBaleStorage(x: number, z: number): boolean {
  return (
    Math.abs(x - BALE_STORAGE_POS[0]) <= 1.25 &&
    Math.abs(z - BALE_STORAGE_POS[2]) <= 1.15
  );
}
