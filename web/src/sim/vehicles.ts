import {
  computeEffectiveItemResaleValue,
  type ContaminationType,
  type MetalGradeId,
  type WireCondition,
} from './materials';
import { VEHICLE_INTAKE_POS, PARTS_RACK_POS } from './yardLayout';
import { calculateCrusherOutcome, estimateCrushedShellValues } from './vehicleCrusher';

export type VehicleSellerPersonality =
  | 'regular_owner'
  | 'urgent_seller'
  | 'bargain_hunter'
  | 'commercial_fleet';

export type VehicleInspectionZoneId =
  | 'exterior'
  | 'damage'
  | 'wheels'
  | 'engine'
  | 'interior'
  | 'completeness';

export type VehicleDismantleStage = 'A' | 'B' | 'C';

export type VehicleComponentId =
  | 'wheel_fl'
  | 'wheel_fr'
  | 'wheel_rl'
  | 'wheel_rr'
  | 'battery'
  | 'radiator'
  | 'exterior_trim'
  | 'catalytic_converter'
  | 'alternator'
  | 'starter'
  | 'engine'
  | 'transmission'
  | 'copper_wiring'
  | 'aluminum_parts'
  | 'steel_body';

export type VehicleLocation = 'intake_pad' | 'dismantling_bay' | 'shell_staging';

export interface VehicleInspectionRecord {
  zone: VehicleInspectionZoneId;
  label: string;
  inspected: boolean;
  conditionPct: number;
  summary: string;
  hiddenDefectFound: string | null;
}

export interface VehicleComponentState {
  id: VehicleComponentId;
  label: string;
  stage: VehicleDismantleStage;
  inspectZone: VehicleInspectionZoneId;
  outputGrade: MetalGradeId;
  weightKg: number;
  conditionPct: number;
  present: boolean;
  removed: boolean;
  dismantleDurationSec: number;
  dismantleExpense: number;
  wireCondition?: WireCondition;
}

export interface VehicleFluidState {
  engineOilLiters: number;
  coolantLiters: number;
  oilDrained: boolean;
  coolantDrained: boolean;
  spilledPenaltyApplied: boolean;
  disposalCostPaid: number;
  recycledFluidCredit: number;
  spillCleanupFine: number;
}

export interface VehicleShellComposition {
  steelKg: number;
  aluminumKg: number;
  copperKg: number;
  nonMetallicKg: number;
}

export interface VehicleSellerState {
  name: string;
  personality: VehicleSellerPersonality;
  personalityLabel: string;
  jacketColor: string;
  dialogue: string;
  urgency: number;
  patience: number;
  maxRounds: number;
  round: number;
  askingPrice: number;
  currentCounterPrice: number | null;
  lastPlayerOffer: number | null;
  minAcceptablePrice: number;
  claimedConditionLabel: string;
  knownDefects: string[];
  hiddenDefects: string[];
}

export interface VehicleState {
  id: string;
  /** Body variant (absent in older saves = sedan). */
  variant?: VehicleVariantId;
  modelName: string;
  year: number;
  vinShort: string;
  paintColor: string;
  rustFactor: number;
  owner: 'seller_offer' | 'player';
  location: VehicleLocation;
  position: [number, number, number];
  rotationY: number;
  hoodOpen: boolean;
  overallConditionPct: number;
  seller: VehicleSellerState;
  purchasePrice: number;
  dismantlingExpensesPaid: number;
  revenueEarnedFromParts: number;
  estimatedTrueRecoveryValue: number;
  inspection: Record<VehicleInspectionZoneId, VehicleInspectionRecord>;
  components: VehicleComponentState[];
  fluids: VehicleFluidState;
  shellCompleted: boolean;
  shellRemainingWeightKg: number;
  shellComposition: VehicleShellComposition;
  recoveredItemIds: string[];
  crushed?: boolean;
}

export interface ActiveDismantleJob {
  vehicleId: string;
  componentId: VehicleComponentId;
  label: string;
  progress: number;
  durationSec: number;
}

export interface VehicleTransactionRecord {
  id: string;
  vehicleId: string;
  dayNumber: number;
  modelName: string;
  sellerName: string;
  personality: VehicleSellerPersonality;
  overallConditionPct: number;
  purchasePrice: number;
  estimatedRecoveryValue: number;
  dismantlingExpenses: number;
  disposalExpenses: number;
  recoveredPartsCount: number;
  revenueFromSoldParts: number;
  projectedProfit: number;
  realizedProfit: number;
  outcome: 'purchased' | 'rejected';
  shellCompleted: boolean;
  crushingExpenses?: number;
  crushedCompleted?: boolean;
  shellRecoveredKg?: number;
}

export {
  VEHICLE_INTAKE_POS,
  VEHICLE_SELLER_POS,
  DISMANTLING_BAY_POS,
  PARTS_RACK_POS,
  FLUID_STATION_POS,
  SHELL_STAGING_POS,
} from './yardLayout';

export const VEHICLE_ECONOMY = {
  oilDrainDisposalFee: 8,
  oilRecycleCredit: 14,
  coolantDrainDisposalFee: 10,
  spillCleanupFine: 45,
  spillRepPenalty: 3,
  spillContaminationRate: 0.15,
};

export function isPointInsidePartsRack(x: number, z: number): boolean {
  return (
    Math.abs(x - PARTS_RACK_POS[0]) <= 0.95 &&
    Math.abs(z - PARTS_RACK_POS[2]) <= 1.25
  );
}

const SELLER_META: Record<
  VehicleSellerPersonality,
  {
    label: string;
    names: string[];
    jacketColor: string;
    askFactorRange: [number, number];
    minFactorRange: [number, number];
    urgencyRange: [number, number];
    maxRounds: number;
  }
> = {
  regular_owner: {
    label: 'Regular Owner',
    names: ['Carl Whitman', 'Brenda Cho', 'Derek Alvarez', 'Paula Sims'],
    jacketColor: '#2563EB',
    askFactorRange: [0.64, 0.76],
    minFactorRange: [0.48, 0.58],
    urgencyRange: [0.35, 0.55],
    maxRounds: 3,
  },
  urgent_seller: {
    label: 'Urgent Seller',
    names: ['Tommy Diaz', 'Kendra Moss', 'Leo Vance'],
    jacketColor: '#D97706',
    askFactorRange: [0.5, 0.64],
    minFactorRange: [0.36, 0.46],
    urgencyRange: [0.75, 0.95],
    maxRounds: 3,
  },
  bargain_hunter: {
    label: 'Bargain Hunter',
    names: ['Harlan Wolfe', 'Veronica Pike', 'Stuart Beck'],
    jacketColor: '#7C3AED',
    askFactorRange: [0.84, 1.02],
    minFactorRange: [0.66, 0.76],
    urgencyRange: [0.15, 0.3],
    maxRounds: 3,
  },
  commercial_fleet: {
    label: 'Commercial Fleet Seller',
    names: ['Tri-County Fleet', 'Beacon Courier Ops', 'Midtown Utility'],
    jacketColor: '#0F766E',
    askFactorRange: [0.68, 0.8],
    minFactorRange: [0.55, 0.65],
    urgencyRange: [0.25, 0.45],
    maxRounds: 2,
  },
};

const SEDAN_PAINTS = ['#6B2E2E', '#2F5258', '#7A7260', '#3E4A59', '#4A5D4E'];

/**
 * Body variants (v1 content). They reuse the Crestline mesh with their own
 * proportions and paint, and change the metal mix: a heavier truck carries more
 * steel and bigger parts, a work van more copper in its loom. Unlocked by day so
 * the car lane keeps getting new deals mid-game. Old saves have no variant
 * (= sedan).
 */
export type VehicleVariantId = 'sedan' | 'pickup' | 'van' | 'boxtruck' | 'bus';

export interface VehicleVariantSpec {
  id: VehicleVariantId;
  model: string;
  /** First day the variant can roll up to the intake. */
  fromDay: number;
  /** Chance per call once unlocked (checked pickup-first after its day). */
  chance: number;
  /** Multiplier on every pulled part's weight. */
  partWeightMult: number;
  /** Extra multiplier for the copper loom and alternator (vans run more wiring). */
  copperMult: number;
  /** Multiplier on the bare shell's base mass. */
  shellMult: number;
  paints: string[];
  /** Mesh proportions (x = length, y = height, z = width). */
  meshScale: [number, number, number];
}

export const VEHICLE_VARIANTS: Record<VehicleVariantId, VehicleVariantSpec> = {
  sedan: { id: 'sedan', model: 'Crestline LX Sedan', fromDay: 1, chance: 1, partWeightMult: 1, copperMult: 1, shellMult: 1, paints: SEDAN_PAINTS, meshScale: [1, 1, 1] },
  pickup: { id: 'pickup', model: 'Brackwater 1500 Pickup', fromDay: 3, chance: 0.3, partWeightMult: 1.3, copperMult: 1.1, shellMult: 1.35, paints: ['#8C1C13', '#1F3A5F', '#D9D4C7', '#2E2E2E'], meshScale: [1.12, 1.1, 1.08] },
  van: { id: 'van', model: 'Ironvale Cargo Van', fromDay: 5, chance: 0.25, partWeightMult: 1.2, copperMult: 1.7, shellMult: 1.5, paints: ['#E8E6DF', '#B9BEC4', '#2F4F6F'], meshScale: [1.08, 1.32, 1.1] },
  boxtruck: { id: 'boxtruck', model: 'Meridian Box Truck', fromDay: 8, chance: 0.22, partWeightMult: 1.45, copperMult: 1.2, shellMult: 1.7, paints: ['#E4E2DB', '#3F5C7A', '#8C1C13', '#6E7A5A'], meshScale: [1.34, 1.5, 1.16] },
  bus: { id: 'bus', model: 'Cityline Shuttle Bus', fromDay: 12, chance: 0.18, partWeightMult: 1.6, copperMult: 1.5, shellMult: 2.0, paints: ['#D9D4C7', '#2F4F6F', '#B7791F'], meshScale: [1.6, 1.36, 1.16] },
};

export function vehicleVariantOf(v: { variant?: VehicleVariantId }): VehicleVariantSpec {
  return VEHICLE_VARIANTS[v.variant ?? 'sedan'] ?? VEHICLE_VARIANTS.sedan;
}

/** Which body rolls up on a given day; `roll` is one uniform draw. */
export function pickVehicleVariant(dayNumber: number, roll: number): VehicleVariantId {
  const bus = VEHICLE_VARIANTS.bus;
  const box = VEHICLE_VARIANTS.boxtruck;
  const van = VEHICLE_VARIANTS.van;
  const pickup = VEHICLE_VARIANTS.pickup;
  // Bands are cumulative so each new body takes its share from the low end and
  // the sedan remains the filler. Older saves never see the new ids.
  let band = 0;
  if (dayNumber >= bus.fromDay) {
    band += bus.chance;
    if (roll < band) return 'bus';
  }
  if (dayNumber >= box.fromDay) {
    band += box.chance;
    if (roll < band) return 'boxtruck';
  }
  if (dayNumber >= van.fromDay) {
    band += van.chance;
    if (roll < band) return 'van';
  }
  if (dayNumber >= pickup.fromDay && roll >= 1 - pickup.chance) return 'pickup';
  return 'sedan';
}

function randRange(min: number, max: number, rng: () => number): number {
  return min + rng() * (max - min);
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function estimateComponentValue(
  comp: VehicleComponentState,
  marketMultipliers: Record<MetalGradeId, number>
): number {
  if (!comp.present || comp.removed) return 0;
  const isPart =
    comp.outputGrade === 'auto_battery' ||
    comp.outputGrade === 'catalytic_converter' ||
    comp.outputGrade === 'engine_block' ||
    comp.outputGrade === 'transmission_unit' ||
    comp.outputGrade === 'alternator_starter' ||
    comp.outputGrade === 'wheel_tire';

  return computeEffectiveItemResaleValue(
    comp.outputGrade,
    comp.weightKg,
    marketMultipliers,
    {
      partConditionPct: isPart ? comp.conditionPct : undefined,
      contaminationRate: !isPart && comp.conditionPct < 45 ? 0.08 : 0,
    }
  );
}

export function computeVehicleValuationSummary(
  vehicle: VehicleState,
  marketMultipliers: Record<MetalGradeId, number>,
  onlyRevealed = false
): {
  recoverableComponentValue: number;
  recoverableMaterialValue: number;
  recoverableShellValue: number;
  estimatedFluidNet: number;
  estimatedDismantleExpense: number;
  estimatedCrushingExpense: number;
  grossRecoveryValue: number;
  netEstimatedValue: number;
} {
  let recoverableComponentValue = 0;
  let recoverableMaterialValue = 0;
  let estimatedDismantleExpense = 0;

  for (const comp of vehicle.components) {
    if (comp.removed) continue;
    const zoneInspected = vehicle.inspection[comp.inspectZone].inspected;

    // When estimating prior to full inspection, uninspected zones assume claimed baseline
    // and might miss hidden missing parts until inspected!
    if (onlyRevealed && !zoneInspected) {
      const assumedCond =
        vehicle.seller.claimedConditionLabel === 'Clean Runner'
          ? 78
          : vehicle.seller.claimedConditionLabel === 'Fair Driver'
            ? 62
            : 46;
      const proxyComp: VehicleComponentState = {
        ...comp,
        present: true,
        conditionPct: assumedCond,
      };
      const val = estimateComponentValue(proxyComp, marketMultipliers);
      if (comp.stage === 'C') {
        recoverableMaterialValue += val;
      } else {
        recoverableComponentValue += val;
      }
      estimatedDismantleExpense += comp.dismantleExpense;
      continue;
    }

    if (!comp.present) continue;
    const val = estimateComponentValue(comp, marketMultipliers);
    if (comp.stage === 'C') {
      recoverableMaterialValue += val;
    } else {
      recoverableComponentValue += val;
    }
    estimatedDismantleExpense += comp.dismantleExpense;
  }

  // Value only the structural shell here. Installed components are already
  // valued above and are removed from shell composition as they are dismantled.
  // Assume fluids are safely drained before crushing, as required by Stage C.
  const bareShellStats = computeRemainingShellState({ ...vehicle, components: [] });
  const bareShell: VehicleState = {
    ...vehicle,
    components: [],
    shellRemainingWeightKg: bareShellStats.shellRemainingWeightKg,
    shellComposition: bareShellStats.shellComposition,
    fluids: {
      ...vehicle.fluids,
      oilDrained: true,
      coolantDrained: true,
      spilledPenaltyApplied: false,
    },
  };
  const shellOutcome = calculateCrusherOutcome(bareShell, 'standard_cube', 100);
  const shellValuation = estimateCrushedShellValues(shellOutcome, marketMultipliers);
  // Cube and separated lots are mutually exclusive collection paths; use the
  // better estimated recovery, never their sum.
  const recoverableShellValue = Math.max(
    shellValuation.estimatedCubeValue,
    shellValuation.estimatedSeparatedValue
  );
  const estimatedCrushingExpense =
    shellOutcome.energyCost + shellOutcome.residueDisposalFee;

  const fluidFees =
    (vehicle.fluids.oilDrained ? 0 : VEHICLE_ECONOMY.oilDrainDisposalFee) +
    (vehicle.fluids.coolantDrained ? 0 : VEHICLE_ECONOMY.coolantDrainDisposalFee);
  const fluidCredits = vehicle.fluids.oilDrained ? 0 : VEHICLE_ECONOMY.oilRecycleCredit;
  const estimatedFluidNet = fluidCredits - fluidFees;

  const grossRecoveryValue =
    Math.round(
      (recoverableComponentValue + recoverableMaterialValue + recoverableShellValue) * 100
    ) / 100;
  const netEstimatedValue =
    Math.round(
      (grossRecoveryValue + estimatedFluidNet - estimatedDismantleExpense - estimatedCrushingExpense) * 100
    ) / 100;

  return {
    recoverableComponentValue: Math.round(recoverableComponentValue * 100) / 100,
    recoverableMaterialValue: Math.round(recoverableMaterialValue * 100) / 100,
    recoverableShellValue: Math.round(recoverableShellValue * 100) / 100,
    estimatedFluidNet: Math.round(estimatedFluidNet * 100) / 100,
    estimatedDismantleExpense: Math.round(estimatedDismantleExpense * 100) / 100,
    estimatedCrushingExpense: Math.round(estimatedCrushingExpense * 100) / 100,
    grossRecoveryValue,
    netEstimatedValue,
  };
}

export function computeRemainingShellState(
  vehicle: Pick<VehicleState, 'components' | 'fluids'> & { variant?: VehicleVariantId }
): {
  shellRemainingWeightKg: number;
  shellComposition: VehicleShellComposition;
} {
  // Base 1998 Crestline LX Sedan structural unibody + cabin trim: 683 kg
  const shellMult = vehicleVariantOf(vehicle).shellMult;
  let steelKg = 540 * shellMult;
  let aluminumKg = 24 * shellMult;
  let copperKg = 4 * shellMult;
  let nonMetallicKg = 115 * shellMult;

  for (const c of vehicle.components) {
    if (c.present && !c.removed) {
      if (c.outputGrade === 'ferrous_steel' || c.outputGrade === 'engine_block') {
        steelKg += c.weightKg;
      } else if (
        c.outputGrade === 'aluminum_sheet' ||
        c.outputGrade === 'transmission_unit'
      ) {
        aluminumKg += c.weightKg;
      } else if (
        c.outputGrade === 'insulated_copper_wire' ||
        c.outputGrade === 'alternator_starter'
      ) {
        // Only 65% of these assemblies is recoverable copper; keep the
        // remaining insulation/non-copper mass in the shell as non-metallic.
        const recoverableCopperKg = Math.round(c.weightKg * 0.65 * 10) / 10;
        copperKg += recoverableCopperKg;
        nonMetallicKg += Math.round((c.weightKg - recoverableCopperKg) * 10) / 10;
      } else {
        nonMetallicKg += c.weightKg;
      }
    }
  }

  const shellRemainingWeightKg =
    Math.round((steelKg + aluminumKg + copperKg + nonMetallicKg) * 10) / 10;
  return {
    shellRemainingWeightKg,
    shellComposition: {
      steelKg: Math.round(steelKg * 10) / 10,
      aluminumKg: Math.round(aluminumKg * 10) / 10,
      copperKg: Math.round(copperKg * 10) / 10,
      nonMetallicKg: Math.round(nonMetallicKg * 10) / 10,
    },
  };
}

export function generateIncomingVehicle(
  dayNumber: number,
  reputation: number,
  marketMultipliers: Record<MetalGradeId, number>,
  options?: {
    forcedPersonality?: VehicleSellerPersonality;
    forcedConditionPct?: number;
    missingCat?: boolean;
    seed?: number;
    variant?: VehicleVariantId;
  }
): VehicleState {
  const rng =
    options?.seed !== undefined ? createSeededRng(options.seed) : Math.random;

  const personalities: VehicleSellerPersonality[] = [
    'regular_owner',
    'urgent_seller',
    'bargain_hunter',
    'commercial_fleet',
  ];
  const personality = options?.forcedPersonality ?? pick(personalities, rng);
  const meta = SELLER_META[personality];

  const baseCond =
    options?.forcedConditionPct ??
    Math.round(
      personality === 'commercial_fleet'
        ? randRange(55, 86, rng)
        : personality === 'urgent_seller'
          ? randRange(38, 72, rng)
          : randRange(32, 82, rng)
    );

  const missingCat =
    options?.missingCat ??
    (personality !== 'commercial_fleet' && rng() < 0.28);
  const missingStarter = baseCond < 48 && rng() < 0.35;
  const badTransmission = baseCond < 52 && rng() < 0.45;
  const rustedFenders = baseCond < 65;

  const partCond = (offset = 0) =>
    Math.max(18, Math.min(96, Math.round(baseCond + offset + randRange(-8, 8, rng))));

  const components: VehicleComponentState[] = [
    {
      id: 'wheel_fl',
      label: 'Front-Left Alloy Wheel & Tire',
      stage: 'A',
      inspectZone: 'wheels',
      outputGrade: 'wheel_tire',
      weightKg: 10.5,
      conditionPct: partCond(2),
      present: true,
      removed: false,
      dismantleDurationSec: 1.1,
      dismantleExpense: 0,
    },
    {
      id: 'wheel_fr',
      label: 'Front-Right Alloy Wheel & Tire',
      stage: 'A',
      inspectZone: 'wheels',
      outputGrade: 'wheel_tire',
      weightKg: 10.5,
      conditionPct: partCond(0),
      present: true,
      removed: false,
      dismantleDurationSec: 1.1,
      dismantleExpense: 0,
    },
    {
      id: 'wheel_rl',
      label: 'Rear-Left Alloy Wheel & Tire',
      stage: 'A',
      inspectZone: 'wheels',
      outputGrade: 'wheel_tire',
      weightKg: 10.5,
      conditionPct: partCond(4),
      present: true,
      removed: false,
      dismantleDurationSec: 1.1,
      dismantleExpense: 0,
    },
    {
      id: 'wheel_rr',
      label: 'Rear-Right Alloy Wheel & Tire',
      stage: 'A',
      inspectZone: 'wheels',
      outputGrade: 'wheel_tire',
      weightKg: 10.5,
      conditionPct: partCond(3),
      present: true,
      removed: false,
      dismantleDurationSec: 1.1,
      dismantleExpense: 0,
    },
    {
      id: 'battery',
      label: '12V Lead-Acid Battery',
      stage: 'A',
      inspectZone: 'engine',
      outputGrade: 'auto_battery',
      weightKg: 15.5,
      conditionPct: partCond(-4),
      present: true,
      removed: false,
      dismantleDurationSec: 1.0,
      dismantleExpense: 0,
    },
    {
      id: 'radiator',
      label: 'Aluminum Radiator Core',
      stage: 'A',
      inspectZone: 'engine',
      outputGrade: 'aluminum_sheet',
      weightKg: 5.2,
      conditionPct: partCond(5),
      present: true,
      removed: false,
      dismantleDurationSec: 1.3,
      dismantleExpense: 0,
    },
    {
      id: 'exterior_trim',
      label: 'Aluminum Hood & Door Trim',
      stage: 'A',
      inspectZone: 'exterior',
      outputGrade: 'aluminum_sheet',
      weightKg: 5.6,
      conditionPct: partCond(rustedFenders ? -10 : 4),
      present: true,
      removed: false,
      dismantleDurationSec: 1.3,
      dismantleExpense: 0,
    },
    {
      id: 'catalytic_converter',
      label: 'OEM Catalytic Converter',
      stage: 'B',
      inspectZone: 'completeness',
      outputGrade: 'catalytic_converter',
      weightKg: 3.6,
      conditionPct: partCond(6),
      present: !missingCat,
      removed: false,
      dismantleDurationSec: 1.6,
      dismantleExpense: 4,
    },
    {
      id: 'alternator',
      label: 'Copper-Wound Alternator',
      stage: 'B',
      inspectZone: 'engine',
      outputGrade: 'alternator_starter',
      weightKg: 5.5,
      conditionPct: partCond(0),
      present: true,
      removed: false,
      dismantleDurationSec: 1.4,
      dismantleExpense: 2,
    },
    {
      id: 'starter',
      label: 'Starter Motor Assembly',
      stage: 'B',
      inspectZone: 'engine',
      outputGrade: 'alternator_starter',
      weightKg: 4.8,
      conditionPct: partCond(-6),
      present: !missingStarter,
      removed: false,
      dismantleDurationSec: 1.4,
      dismantleExpense: 2,
    },
    {
      id: 'engine',
      label: '2.0L DOHC 4-Cyl Engine',
      stage: 'B',
      inspectZone: 'engine',
      outputGrade: 'engine_block',
      weightKg: 25.0,
      conditionPct: partCond(badTransmission ? -8 : 4),
      present: true,
      removed: false,
      dismantleDurationSec: 2.1,
      dismantleExpense: 12,
    },
    {
      id: 'transmission',
      label: '4-Speed Auto Transmission',
      stage: 'B',
      inspectZone: 'completeness',
      outputGrade: 'transmission_unit',
      weightKg: 18.0,
      conditionPct: badTransmission ? 28 : partCond(2),
      present: true,
      removed: false,
      dismantleDurationSec: 1.9,
      dismantleExpense: 8,
    },
    {
      id: 'copper_wiring',
      label: 'Main Copper Wiring Loom',
      stage: 'C',
      inspectZone: 'interior',
      outputGrade: 'insulated_copper_wire',
      weightKg: 5.8,
      conditionPct: partCond(0),
      present: true,
      removed: false,
      dismantleDurationSec: 1.6,
      dismantleExpense: 3,
      wireCondition: baseCond >= 68 ? 'clean_wire' : 'mixed_wire',
    },
    {
      id: 'aluminum_parts',
      label: 'Aluminum Crash Bar & Brackets',
      stage: 'C',
      inspectZone: 'damage',
      outputGrade: 'aluminum_sheet',
      weightKg: 7.4,
      conditionPct: partCond(0),
      present: true,
      removed: false,
      dismantleDurationSec: 1.5,
      dismantleExpense: 2,
    },
    {
      id: 'steel_body',
      label: 'Cut Steel Doors & Quarter Panels',
      stage: 'C',
      inspectZone: 'damage',
      outputGrade: 'ferrous_steel',
      weightKg: 11.5,
      conditionPct: partCond(0),
      present: true,
      removed: false,
      dismantleDurationSec: 1.6,
      dismantleExpense: 3,
    },
  ];

  const knownDefects: string[] = [];
  const hiddenDefects: string[] = [];

  if (rustedFenders) knownDefects.push('Sun-baked clearcoat & lower rocker rust');
  if (baseCond < 58) knownDefects.push('Won’t stay running / high-mileage wear');
  if (missingCat) hiddenDefects.push('Catalytic converter sawed off undercarriage');
  if (missingStarter) hiddenDefects.push('Starter motor already stripped');
  if (badTransmission) hiddenDefects.push('Slipping torque converter & transmission case crack');

  const claimedConditionLabel =
    personality === 'bargain_hunter' && baseCond < 65
      ? 'Clean Runner'
      : baseCond >= 70
        ? 'Clean Runner'
        : baseCond >= 50
          ? 'Fair Driver'
          : 'Rough Salvage';

  const inspection: Record<VehicleInspectionZoneId, VehicleInspectionRecord> = {
    exterior: {
      zone: 'exterior',
      label: 'Exterior Body',
      inspected: false,
      conditionPct: partCond(rustedFenders ? -8 : 4),
      summary: rustedFenders
        ? 'Faded paint with blistered wheel-arch rust; aluminum hood intact.'
        : 'Straight panels, mild weather fade, intact aluminum hood & trim.',
      hiddenDefectFound: null,
    },
    damage: {
      zone: 'damage',
      label: 'Frame & Damage',
      inspected: false,
      conditionPct: partCond(baseCond < 50 ? -10 : 2),
      summary:
        baseCond < 50
          ? 'Rear bumper dent & creased front core support — salvageable steel.'
          : 'Unibody rails straight; minor parking dings only.',
      hiddenDefectFound: null,
    },
    wheels: {
      zone: 'wheels',
      label: 'Wheels & Tires',
      inspected: false,
      conditionPct: partCond(2),
      summary:
        baseCond >= 60
          ? '4 matching 15" alloy rims with decent salvage tire tread.'
          : '4 alloy wheels present; two front tires worn bald.',
      hiddenDefectFound: null,
    },
    engine: {
      zone: 'engine',
      label: 'Engine Bay',
      inspected: false,
      conditionPct: partCond(missingStarter ? -12 : 0),
      summary: missingStarter
        ? 'Battery, aluminum radiator, alternator & engine present; starter gap spotted.'
        : 'Complete 2.0L DOHC block, alternator, starter, battery & radiator intact.',
      hiddenDefectFound: missingStarter ? 'Starter motor missing from bellhousing' : null,
    },
    interior: {
      zone: 'interior',
      label: 'Interior & Loom',
      inspected: false,
      conditionPct: partCond(-2),
      summary: 'Cloth seats worn; dash copper wiring harness intact behind kick panel.',
      hiddenDefectFound: null,
    },
    completeness: {
      zone: 'completeness',
      label: 'Undercarriage',
      inspected: false,
      conditionPct: missingCat ? 28 : badTransmission ? 45 : partCond(3),
      summary: missingCat
        ? 'ALERT: Fresh exhaust pipe cuts — OEM catalytic converter is MISSING!'
        : badTransmission
          ? 'OEM catalytic converter present; transmission pan shows fluid seep.'
          : 'OEM catalytic converter & automatic transmission confirmed intact.',
      hiddenDefectFound: missingCat
        ? 'Missing OEM catalytic converter!'
        : badTransmission
          ? 'Cracked transmission pan / burnt ATF'
          : null,
    },
  };

  const fluids: VehicleFluidState = {
    engineOilLiters: 4.5,
    coolantLiters: 6.0,
    oilDrained: false,
    coolantDrained: false,
    spilledPenaltyApplied: false,
    disposalCostPaid: 0,
    recycledFluidCredit: 0,
    spillCleanupFine: 0,
  };

  const vehicleId = `veh_${Date.now().toString(36)}_${Math.floor(rng() * 999)}`;
  const year = 1996 + Math.floor(rng() * 6);
  const vinShort = `1C4LX${String(1000 + Math.floor(rng() * 8999))}`;

  const draftVehicle: VehicleState = {
    id: vehicleId,
    modelName: `${year} Crestline LX Sedan`,
    year,
    vinShort,
    paintColor: pick(SEDAN_PAINTS, rng),
    rustFactor: Math.round((1 - baseCond / 100) * 100) / 100,
    owner: 'seller_offer',
    location: 'intake_pad',
    position: [...VEHICLE_INTAKE_POS],
    rotationY: -Math.PI / 2,
    hoodOpen: false,
    overallConditionPct: baseCond,
    seller: {
      name: pick(meta.names, rng),
      personality,
      personalityLabel: meta.label,
      jacketColor: meta.jacketColor,
      dialogue: '',
      urgency: Math.round(randRange(meta.urgencyRange[0], meta.urgencyRange[1], rng) * 100) / 100,
      patience: meta.maxRounds,
      maxRounds: meta.maxRounds,
      round: 0,
      askingPrice: 0,
      currentCounterPrice: null,
      lastPlayerOffer: null,
      minAcceptablePrice: 0,
      claimedConditionLabel,
      knownDefects,
      hiddenDefects,
    },
    purchasePrice: 0,
    dismantlingExpensesPaid: 0,
    revenueEarnedFromParts: 0,
    estimatedTrueRecoveryValue: 0,
    inspection,
    components,
    fluids,
    shellCompleted: false,
    shellRemainingWeightKg: 0,
    shellComposition: { steelKg: 0, aluminumKg: 0, copperKg: 0, nonMetallicKg: 0 },
    recoveredItemIds: [],
  };

  // Body variant: drawn only once the first variant is unlocked so day 1-2
  // seeded rolls (and their tests) are unchanged.
  const variantId: VehicleVariantId =
    options?.variant ??
    (dayNumber >= VEHICLE_VARIANTS.pickup.fromDay ? pickVehicleVariant(dayNumber, rng()) : 'sedan');
  if (variantId !== 'sedan') {
    const spec = VEHICLE_VARIANTS[variantId];
    draftVehicle.variant = variantId;
    draftVehicle.modelName = `${year} ${spec.model}`;
    draftVehicle.paintColor = pick(spec.paints, rng);
    draftVehicle.components = draftVehicle.components.map((c) => {
      const copper = c.outputGrade === 'insulated_copper_wire' || c.outputGrade === 'alternator_starter';
      const mult = spec.partWeightMult * (copper ? spec.copperMult : 1);
      return { ...c, weightKg: Math.round(c.weightKg * mult * 10) / 10 };
    });
  }

  const trueVal = computeVehicleValuationSummary(draftVehicle, marketMultipliers, false);
  const assumedVal = computeVehicleValuationSummary(draftVehicle, marketMultipliers, true);

  const repDiscount = Math.min(0.06, Math.max(0, (reputation - 10) * 0.001));
  const askFactor = randRange(meta.askFactorRange[0], meta.askFactorRange[1], rng) - repDiscount;
  const minFactor = randRange(meta.minFactorRange[0], meta.minFactorRange[1], rng) - repDiscount * 0.5;

  // Bargain hunters / cars with missing cat ask closer to uninspected assumed value!
  const askBasis =
    missingCat || personality === 'bargain_hunter'
      ? assumedVal.netEstimatedValue
      : trueVal.netEstimatedValue;

  const askingPrice = Math.max(65, Math.round(askBasis * askFactor * 100) / 100);
  const minAcceptablePrice = Math.max(
    45,
    Math.round(trueVal.netEstimatedValue * minFactor * 100) / 100
  );

  draftVehicle.estimatedTrueRecoveryValue = trueVal.netEstimatedValue;
  draftVehicle.seller.askingPrice = askingPrice;
  draftVehicle.seller.minAcceptablePrice = minAcceptablePrice;
  draftVehicle.seller.dialogue =
    personality === 'urgent_seller'
      ? `"Need this ${draftVehicle.modelName} gone today — asking $${askingPrice.toFixed(2)} cash as-is."`
      : personality === 'bargain_hunter'
        ? `"Solid ${draftVehicle.modelName}, lots of good metal on it. Want $${askingPrice.toFixed(2)} firm-ish."`
        : personality === 'commercial_fleet'
          ? `"Day ${dayNumber} fleet retirement unit #${vinShort}. Clean title release for $${askingPrice.toFixed(2)}."`
          : `"Driven it for years, just retired the old ${VEHICLE_VARIANTS[variantId].model.split(' ')[0]}. Looking for $${askingPrice.toFixed(2)}."`;

  const shellInfo = computeRemainingShellState(draftVehicle);
  draftVehicle.shellRemainingWeightKg = shellInfo.shellRemainingWeightKg;
  draftVehicle.shellComposition = shellInfo.shellComposition;

  return draftVehicle;
}

export interface VehicleOfferEval {
  outcome: 'accepted' | 'counter' | 'rejected';
  finalPrice?: number;
  counterPrice?: number;
  dialogue: string;
  nextRound: number;
  nextPatience: number;
}

export function evaluateVehicleOffer(
  seller: VehicleSellerState,
  rawOffer: number
): VehicleOfferEval {
  const offer = Math.round(rawOffer * 100) / 100;
  const activeAsk = seller.currentCounterPrice ?? seller.askingPrice;

  if (!Number.isFinite(offer) || offer <= 0) {
    return {
      outcome: 'rejected',
      dialogue: `"Not giving away a whole car for free. I'll call another yard."`,
      nextRound: seller.round + 1,
      nextPatience: 0,
    };
  }

  if (seller.lastPlayerOffer !== null && offer < seller.lastPlayerOffer) {
    return {
      outcome: 'rejected',
      dialogue: `"Dropping your offer lower? Deal's off."`,
      nextRound: seller.round + 1,
      nextPatience: 0,
    };
  }

  if (offer < seller.minAcceptablePrice * 0.55) {
    return {
      outcome: 'rejected',
      dialogue: `"$${offer.toFixed(2)} is way too low for a full sedan. Taking it elsewhere."`,
      nextRound: seller.round + 1,
      nextPatience: 0,
    };
  }

  const urgencyFloor = seller.minAcceptablePrice * (1 - seller.urgency * 0.08);
  if (offer >= Math.max(25, urgencyFloor)) {
    const finalPrice = Math.min(offer, activeAsk);
    return {
      outcome: 'accepted',
      finalPrice,
      dialogue: `"Done deal at $${finalPrice.toFixed(2)}. Here are the keys and title release."`,
      nextRound: seller.round + 1,
      nextPatience: seller.patience,
    };
  }

  const nextRound = seller.round + 1;
  const nextPatience = seller.patience - 1;

  if (nextPatience <= 0 || nextRound >= seller.maxRounds) {
    return {
      outcome: 'rejected',
      dialogue: `"Can't agree on price. I'll haul the sedan to another dismantler."`,
      nextRound,
      nextPatience: 0,
    };
  }

  const concession = 0.42 + seller.urgency * 0.25;
  const rawCounter =
    activeAsk - (activeAsk - Math.max(offer, seller.minAcceptablePrice)) * concession;
  const counterPrice = Math.max(
    seller.minAcceptablePrice,
    Math.round(rawCounter * 100) / 100
  );

  return {
    outcome: 'counter',
    counterPrice,
    dialogue: `"$${offer.toFixed(2)} won't cut it. Meet me at $${counterPrice.toFixed(2)} and she's yours."`,
    nextRound,
    nextPatience,
  };
}

export function getContaminationRateForFluidState(
  fluids: VehicleFluidState
): { contaminationRate: number; contaminationType: ContaminationType } {
  if (!fluids.oilDrained || !fluids.coolantDrained) {
    return {
      contaminationRate: VEHICLE_ECONOMY.spillContaminationRate,
      contaminationType: 'oil_grease',
    };
  }
  return {
    contaminationRate: 0,
    contaminationType: 'none',
  };
}
