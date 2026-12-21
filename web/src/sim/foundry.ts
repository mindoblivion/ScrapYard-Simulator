import {
  MATERIAL_REGISTRY,
  type ContaminationType,
  type MetalGradeId,
} from './materials';
import type { ScrapItemState } from './saveSystem';
import { FOUNDRY_CHARGE_PAD_POS, FOUNDRY_COOLING_RACK_POS } from './yardLayout';

export type FoundryStream = 'copper' | 'aluminum';

export type FoundryCyclePhase =
  | 'idle'
  | 'charging'
  | 'heating'
  | 'molten_ready'
  | 'pouring'
  | 'cooling'
  | 'ingots_ready';

export type FoundryFaultState =
  | 'none'
  | 'estop'
  | 'hatch_interlock'
  | 'overtemp'
  | 'heating_interrupted'
  | 'casting_unavailable'
  | 'cooling_incomplete'
  | 'low_utility'
  | 'wear_lockout';

export type IngotQualityGrade =
  | 'High-Purity Mill Grade'
  | 'Industrial Grade A'
  | 'Standard Alloy Ingot'
  | 'Impure / High-Dross';

export interface FoundryLoadedItem {
  itemId: string;
  grade: MetalGradeId;
  weightKg: number;
  contaminationRate: number;
  contaminationType: ContaminationType;
  label: string;
}

export interface FoundryIngotMeta {
  batchId: string;
  stream: FoundryStream;
  totalBatchFeedstockKg: number;
  ingotWeightKg: number;
  ingotIndex: number;
  ingotCount: number;
  purityPct: number;
  qualityGrade: IngotQualityGrade;
  recoveryYieldPct: number;
  sourceMaterialLabel: string;
  productionCostPaid: number;
  producedDay: number;
  contaminationRate: number;
}

export interface FoundrySmeltOutcome {
  stream: FoundryStream;
  originalFeedstockKg: number;
  finishedIngotsKg: number;
  recoverableResidueKg: number;
  accountedProcessLossKg: number;
  recoveryYieldPct: number;
  purityPct: number;
  qualityGrade: IngotQualityGrade;
  ingotCount: number;
  avgContaminationRate: number;
  meltTempC: number;
  recommendedTempC: number;
  overtempTripC: number;
  energyCost: number;
  consumableCost: number;
  totalOperatingCost: number;
  heatDurationSec: number;
  pourDurationSec: number;
  coolDurationSec: number;
  wearLoss: number;
  sourceMaterialLabel: string;
}

export interface FoundryBatchOutput {
  batchId: string;
  stream: FoundryStream;
  ingotCount: number;
  ingotWeightEachKg: number[];
  totalIngotsKg: number;
  recoverableResidueKg: number;
  accountedProcessLossKg: number;
  originalFeedstockKg: number;
  purityPct: number;
  qualityGrade: IngotQualityGrade;
  recoveryYieldPct: number;
  sourceMaterialLabel: string;
  productionCostPaid: number;
}

export interface FoundryState {
  stream: FoundryStream | null;
  hatchOpen: boolean;
  doorLocked: boolean;
  powerOn: boolean;
  cyclePhase: FoundryCyclePhase;
  faultState: FoundryFaultState;
  faultReason: string | null;
  loadedItems: FoundryLoadedItem[];
  temperatureC: number;
  targetTempC: number;
  phaseProgress: number; // 0..1 within heating soak, pouring, or cooling
  currentBatchCostPaid: number;
  activeBatchOutput: FoundryBatchOutput | null;
  uncollectedResidueKg: number;
  conditionPct: number; // 0..100 refractory lining condition
  totalBatchesCompleted: number;
  totalCopperIngotsKg: number;
  totalAluminumIngotsKg: number;
  totalResidueKg: number;
  totalOperatingCostPaid: number;
}

export {
  FOUNDRY_POS,
  FOUNDRY_CHARGE_PAD_POS,
  FOUNDRY_COOLING_RACK_POS,
  FOUNDRY_RESIDUE_POS,
} from './yardLayout';

export const FOUNDRY_CONFIG = {
  ambientTempC: 28,
  safeHandlingTempC: 85,
  maxCapacityKg: 260,
  maxItemsPerBatch: 12,
  serviceCost: 75,
  copper: {
    label: 'Copper Stream (Cu)',
    meltTempC: 1085,
    economyTempC: 1120,
    optimalTempC: 1160,
    highTempC: 1230,
    overtempTripC: 1255,
    baseIgnitionFee: 4.5,
    energyPerKg: 0.32,
    heatRateCPerSec: 185,
    soakDurationSec: 3.0,
    pourDurationSec: 2.6,
    coolDurationSec: 4.2,
  },
  aluminum: {
    label: 'Aluminum Stream (Al)',
    meltTempC: 660,
    economyTempC: 705,
    optimalTempC: 745,
    highTempC: 825,
    overtempTripC: 850,
    baseIgnitionFee: 3.0,
    energyPerKg: 0.22,
    heatRateCPerSec: 145,
    soakDurationSec: 2.6,
    pourDurationSec: 2.4,
    coolDurationSec: 3.8,
  },
} as const;

export const COPPER_STREAM_GRADES: MetalGradeId[] = [
  'bare_bright_copper',
  'copper_pipe',
];

export const ALUMINUM_STREAM_GRADES: MetalGradeId[] = [
  'aluminum_bale',
  'aluminum_sheet',
  'aluminum_can',
];

export function createInitialFoundryState(): FoundryState {
  return {
    stream: null,
    hatchOpen: true,
    doorLocked: false,
    powerOn: false,
    cyclePhase: 'idle',
    faultState: 'none',
    faultReason: null,
    loadedItems: [],
    temperatureC: FOUNDRY_CONFIG.ambientTempC,
    targetTempC: FOUNDRY_CONFIG.copper.optimalTempC,
    phaseProgress: 0,
    currentBatchCostPaid: 0,
    activeBatchOutput: null,
    uncollectedResidueKg: 0,
    conditionPct: 100,
    totalBatchesCompleted: 0,
    totalCopperIngotsKg: 0,
    totalAluminumIngotsKg: 0,
    totalResidueKg: 0,
    totalOperatingCostPaid: 0,
  };
}

export function isPointInsideFoundryChargePad(x: number, z: number): boolean {
  return (
    Math.abs(x - FOUNDRY_CHARGE_PAD_POS[0]) <= 1.25 &&
    Math.abs(z - FOUNDRY_CHARGE_PAD_POS[2]) <= 1.25
  );
}

export function isPointInsideFoundryCoolingRack(x: number, z: number): boolean {
  return (
    Math.abs(x - FOUNDRY_COOLING_RACK_POS[0]) <= 1.25 &&
    Math.abs(z - FOUNDRY_COOLING_RACK_POS[2]) <= 1.25
  );
}

export function getStreamForGrade(grade: MetalGradeId): FoundryStream | null {
  if (COPPER_STREAM_GRADES.includes(grade)) return 'copper';
  if (ALUMINUM_STREAM_GRADES.includes(grade)) return 'aluminum';
  return null;
}

export function validateFoundryFeedstock(
  item: Pick<
    ScrapItemState,
    'grade' | 'weightKg' | 'owner' | 'contaminationType'
  >,
  foundry: Pick<
    FoundryState,
    'stream' | 'loadedItems' | 'cyclePhase' | 'hatchOpen' | 'doorLocked' | 'activeBatchOutput'
  >
): { valid: boolean; stream?: FoundryStream; reason?: string } {
  if (item.owner === 'customer_offer') {
    return {
      valid: false,
      reason: 'Purchase delivery from customer before smelting their scrap.',
    };
  }

  if (foundry.cyclePhase !== 'idle' && foundry.cyclePhase !== 'charging') {
    return {
      valid: false,
      reason: 'Wait until the active smelt & casting cycle finishes before charging.',
    };
  }

  if (foundry.activeBatchOutput) {
    return {
      valid: false,
      reason: 'Collect finished ingots from the casting table before charging a new batch.',
    };
  }

  if (!foundry.hatchOpen || foundry.doorLocked) {
    return {
      valid: false,
      reason: 'Unlock and open the furnace charging hatch first.',
    };
  }

  if (item.contaminationType === 'iron_core') {
    return {
      valid: false,
      reason: 'Magnetic iron-core contaminant detected — cannot smelt in non-ferrous crucible.',
    };
  }

  if (item.grade === 'insulated_copper_wire') {
    return {
      valid: false,
      reason: 'Strip insulated copper wire on the Wire Stripper before smelting.',
    };
  }

  if (item.grade === 'copper_ingot' || item.grade === 'aluminum_ingot') {
    return {
      valid: false,
      reason: 'Finished metal ingots are ready for sale — do not re-melt.',
    };
  }

  const detectedStream = getStreamForGrade(item.grade);
  if (!detectedStream) {
    return {
      valid: false,
      reason: `${MATERIAL_REGISTRY[item.grade].shortLabel} is unsuitable for Copper/Aluminum smelting.`,
    };
  }

  if (foundry.stream && foundry.stream !== detectedStream) {
    return {
      valid: false,
      reason: `Stream separation rule: furnace holds ${foundry.stream.toUpperCase()} — cannot mix ${detectedStream.toUpperCase()}.`,
    };
  }

  if (foundry.loadedItems.length >= FOUNDRY_CONFIG.maxItemsPerBatch) {
    return {
      valid: false,
      reason: `Furnace crucible full (${FOUNDRY_CONFIG.maxItemsPerBatch} lots max per batch).`,
    };
  }

  const currentKg = foundry.loadedItems.reduce((acc, entry) => acc + entry.weightKg, 0);
  if (currentKg + item.weightKg > FOUNDRY_CONFIG.maxCapacityKg + 0.01) {
    return {
      valid: false,
      reason: `Batch exceeds ${FOUNDRY_CONFIG.maxCapacityKg} kg furnace capacity.`,
    };
  }

  return { valid: true, stream: detectedStream };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function baseYieldForGrade(grade: MetalGradeId): number {
  switch (grade) {
    case 'bare_bright_copper':
      return 0.965;
    case 'copper_pipe':
      return 0.935;
    case 'aluminum_bale':
      return 0.94;
    case 'aluminum_sheet':
      return 0.92;
    case 'aluminum_can':
      return 0.885;
    default:
      return 0.85;
  }
}

/**
 * Higher superheat accelerates the soak phase, but costs more energy and
 * extreme temperatures still incur the oxidation/recovery penalty below.
 */
export function getFoundryTemperatureProfile(
  stream: FoundryStream,
  targetTempC: number
): { soakRateMultiplier: number; energyMultiplier: number } {
  const cfg = FOUNDRY_CONFIG[stream];
  const span = Math.max(1, cfg.highTempC - cfg.economyTempC);
  const heatPosition = Math.max(
    -1,
    Math.min(1, (targetTempC - cfg.optimalTempC) / span)
  );
  return {
    soakRateMultiplier: Math.max(0.85, Math.min(1.25, 1 + heatPosition * 0.25)),
    energyMultiplier: Math.max(0.9, Math.min(1.2, 1 + heatPosition * 0.2)),
  };
}

export function classifyIngotQuality(purityPct: number): IngotQualityGrade {
  if (purityPct >= 98.0) return 'High-Purity Mill Grade';
  if (purityPct >= 94.0) return 'Industrial Grade A';
  if (purityPct >= 86.0) return 'Standard Alloy Ingot';
  return 'Impure / High-Dross';
}

export function calculateSmeltPreview(
  loadedItems: FoundryLoadedItem[],
  conditionPct: number,
  targetTempC?: number,
  /** Extra metal recovery in percent (Foundry Works specialisation). */
  yieldBonusPct = 0
): FoundrySmeltOutcome | null {
  if (loadedItems.length === 0) return null;

  const firstStream = getStreamForGrade(loadedItems[0].grade) ?? 'copper';
  const streamCfg = FOUNDRY_CONFIG[firstStream];

  const rawTotalKg = loadedItems.reduce((acc, i) => acc + i.weightKg, 0);
  const originalFeedstockKg = round2(rawTotalKg);
  if (originalFeedstockKg <= 0) return null;

  let weightedBaseYield = 0;
  let weightedContam = 0;

  for (const item of loadedItems) {
    weightedBaseYield += item.weightKg * baseYieldForGrade(item.grade);
    weightedContam += item.weightKg * Math.max(0, Math.min(0.65, item.contaminationRate));
  }

  const baseYieldRatio = weightedBaseYield / rawTotalKg;
  const avgContam = weightedContam / rawTotalKg;

  // Refractory wear below 75% causes minor dross oxidation loss (up to 4%)
  const wearPenalty = Math.max(0, (75 - conditionPct) / 75) * 0.04;

  // Excessive target temperature increases volatile oxidation loss slightly
  const chosenTarget = targetTempC ?? streamCfg.optimalTempC;
  const overheatBurnPenalty =
    chosenTarget > streamCfg.optimalTempC + 40 ? 0.015 : 0;

  // Clean inputs preserve high yield; contamination converts part of mass to slag & volatile loss
  const contamYieldPenalty = avgContam * 0.78;
  const effectiveYieldRatio = Math.max(
    0.35,
    Math.min(0.975, baseYieldRatio - contamYieldPenalty - wearPenalty - overheatBurnPenalty)
  );

  // Specialisation bonus: a tighter mould/coil setup recovers more of the charge.
  const yieldRatio = Math.max(
    0.35,
    Math.min(0.99, effectiveYieldRatio * (1 + Math.max(0, yieldBonusPct) / 100))
  );

  // Slag/dross recovers ~55% of non-ingot solid impurities, remainder is vaporized/process burn-off
  const nonIngotRatio = Math.max(0, 1 - yieldRatio);
  const slagRatio = nonIngotRatio * (0.48 + avgContam * 0.25);

  const finishedIngotsKg = round2(originalFeedstockKg * yieldRatio);
  const maxResidueAllowed = round2(Math.max(0, originalFeedstockKg - finishedIngotsKg));
  const recoverableResidueKg = Math.min(
    maxResidueAllowed,
    round2(originalFeedstockKg * slagRatio)
  );
  const accountedProcessLossKg = round2(
    Math.max(0, originalFeedstockKg - finishedIngotsKg - recoverableResidueKg)
  );

  const recoveryYieldPct = round2((finishedIngotsKg / originalFeedstockKg) * 100);

  // Purity calculation
  const basePurity =
    firstStream === 'copper'
      ? loadedItems.every((i) => i.grade === 'bare_bright_copper')
        ? 99.4
        : 97.6
      : loadedItems.some((i) => i.grade === 'aluminum_can') &&
          !loadedItems.some((i) => i.grade === 'aluminum_bale')
        ? 95.1
        : 97.2;
  const contamPurityDrop = avgContam * 48;
  const wearPurityDrop = Math.max(0, (70 - conditionPct) / 70) * 2.5;
  const purityPct = round2(
    Math.max(68, Math.min(99.8, basePurity - contamPurityDrop - wearPurityDrop))
  );
  const qualityGrade = classifyIngotQuality(purityPct);

  // Split large ingot masses into realistic individual ingots (~12–45 kg max per mould cavity, 1..6 ingots)
  const targetMaxPerIngot = firstStream === 'copper' ? 22 : 18;
  const ingotCount = Math.max(
    1,
    Math.min(6, Math.ceil(finishedIngotsKg / targetMaxPerIngot))
  );

  const consumableCost = streamCfg.baseIgnitionFee;
  const temperatureProfile = getFoundryTemperatureProfile(firstStream, chosenTarget);
  const energyCost = round2(
    originalFeedstockKg * streamCfg.energyPerKg * temperatureProfile.energyMultiplier
  );
  const totalOperatingCost = round2(consumableCost + energyCost);

  const uniqueLabels = Array.from(
    new Set(loadedItems.map((i) => MATERIAL_REGISTRY[i.grade].shortLabel))
  );
  const sourceMaterialLabel = uniqueLabels.slice(0, 2).join(' + ');

  return {
    stream: firstStream,
    originalFeedstockKg,
    finishedIngotsKg,
    recoverableResidueKg,
    accountedProcessLossKg,
    recoveryYieldPct,
    purityPct,
    qualityGrade,
    ingotCount,
    avgContaminationRate: round2(avgContam),
    meltTempC: streamCfg.meltTempC,
    recommendedTempC: streamCfg.optimalTempC,
    overtempTripC: streamCfg.overtempTripC,
    energyCost,
    consumableCost,
    totalOperatingCost,
    heatDurationSec: round2(streamCfg.soakDurationSec / temperatureProfile.soakRateMultiplier),
    pourDurationSec: streamCfg.pourDurationSec,
    coolDurationSec: streamCfg.coolDurationSec,
    wearLoss: round2(1.4 + (originalFeedstockKg / 120) * 1.1),
    sourceMaterialLabel,
  };
}

export function splitIngotMasses(totalKg: number, ingotCount: number): number[] {
  const count = Math.max(1, ingotCount);
  const base = Math.floor((totalKg / count) * 100) / 100;
  const weights: number[] = [];
  let assigned = 0;
  for (let i = 0; i < count; i += 1) {
    if (i === count - 1) {
      weights.push(round2(Math.max(0.01, totalKg - assigned)));
    } else {
      weights.push(base);
      assigned = round2(assigned + base);
    }
  }
  return weights;
}

export function computeIngotResaleUnitMultiplier(purityPct: number): number {
  if (purityPct >= 98.0) return 1.08;
  if (purityPct >= 94.0) return 1.0;
  if (purityPct >= 86.0) return 0.86;
  return 0.68;
}
