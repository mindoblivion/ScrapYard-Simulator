export type MetalGradeId =
  | 'aluminum_can'
  | 'aluminum_sheet'
  | 'aluminum_bale'
  | 'copper_pipe'
  | 'ferrous_steel'
  | 'brass_valve'
  | 'insulated_copper_wire'
  | 'bare_bright_copper'
  | 'insulation_waste'
  | 'auto_battery'
  | 'catalytic_converter'
  | 'engine_block'
  | 'transmission_unit'
  | 'alternator_starter'
  | 'wheel_tire'
  | 'crushed_vehicle_shell'
  | 'shred_residue'
  | 'copper_ingot'
  | 'aluminum_ingot'
  | 'foundry_slag'
  | 'stainless_steel'
  | 'copper_radiator';

export type ScrapShape =
  | 'can'
  | 'sheet'
  | 'bale'
  | 'pipe'
  | 'beam'
  | 'valve'
  | 'wire_coil'
  | 'bare_copper'
  | 'insulation_bag'
  | 'battery'
  | 'cat_converter'
  | 'engine'
  | 'transmission'
  | 'alternator'
  | 'wheel'
  | 'crushed_shell'
  | 'residue_bag'
  | 'ingot_copper'
  | 'ingot_aluminum'
  | 'slag_drum';

export type ContaminationType =
  | 'none'
  | 'oil_grease'
  | 'insulation_coat'
  | 'iron_core';

export type WireCondition =
  | 'clean_wire'
  | 'mixed_wire'
  | 'heavy_insulated'
  | 'damaged_contaminated';

export interface MaterialDef {
  id: MetalGradeId;
  name: string;
  shortLabel: string;
  category: 'non_ferrous' | 'ferrous' | 'waste';
  isFerrous: boolean;
  isWireInput: boolean;
  isBaleInput?: boolean;
  canEarnSortBonus: boolean;
  basePricePerKg: number;
  minWeightKg: number;
  maxWeightKg: number;
  colorHex: string;
  metalness: number;
  roughness: number;
  shape: ScrapShape;
  carrySlowdown: number;
}

export const MATERIAL_REGISTRY: Record<MetalGradeId, MaterialDef> = {
  aluminum_can: {
    id: 'aluminum_can',
    name: 'Crushed Aluminum Cans',
    shortLabel: 'ALUMINUM',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    isBaleInput: true,
    canEarnSortBonus: true,
    basePricePerKg: 1.45,
    minWeightKg: 0.6,
    maxWeightKg: 1.6,
    colorHex: '#C9D3DC',
    metalness: 0.85,
    roughness: 0.28,
    shape: 'can',
    carrySlowdown: 0.02,
  },
  aluminum_sheet: {
    id: 'aluminum_sheet',
    name: 'Aluminum Sheet & Trim',
    shortLabel: 'AL. SHEET',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    isBaleInput: true,
    canEarnSortBonus: true,
    basePricePerKg: 1.85,
    minWeightKg: 1.1,
    maxWeightKg: 3.2,
    colorHex: '#DCE4EC',
    metalness: 0.88,
    roughness: 0.24,
    shape: 'sheet',
    carrySlowdown: 0.06,
  },
  aluminum_bale: {
    id: 'aluminum_bale',
    name: 'Compressed Aluminum Bale',
    shortLabel: 'AL. BALE',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    isBaleInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 2.15,
    minWeightKg: 2.0,
    maxWeightKg: 18.0,
    colorHex: '#AEB9C4',
    metalness: 0.86,
    roughness: 0.34,
    shape: 'bale',
    carrySlowdown: 0.2,
  },
  copper_pipe: {
    id: 'copper_pipe',
    name: '#1 Copper Tubing',
    shortLabel: 'COPPER',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: true,
    basePricePerKg: 7.4,
    minWeightKg: 1.8,
    maxWeightKg: 4.5,
    colorHex: '#C96A3B',
    metalness: 0.88,
    roughness: 0.3,
    shape: 'pipe',
    carrySlowdown: 0.08,
  },
  ferrous_steel: {
    id: 'ferrous_steel',
    name: 'Heavy Melt Steel',
    shortLabel: 'STEEL',
    category: 'ferrous',
    isFerrous: true,
    isWireInput: false,
    canEarnSortBonus: true,
    basePricePerKg: 0.34,
    minWeightKg: 5.5,
    maxWeightKg: 12.5,
    colorHex: '#6E4736',
    metalness: 0.55,
    roughness: 0.78,
    shape: 'beam',
    carrySlowdown: 0.22,
  },
  brass_valve: {
    id: 'brass_valve',
    name: 'Yellow Brass Fitting',
    shortLabel: 'BRASS',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: true,
    basePricePerKg: 4.9,
    minWeightKg: 1.4,
    maxWeightKg: 3.6,
    colorHex: '#C8A348',
    metalness: 0.84,
    roughness: 0.34,
    shape: 'valve',
    carrySlowdown: 0.07,
  },
  insulated_copper_wire: {
    id: 'insulated_copper_wire',
    name: 'Insulated Copper Wire',
    shortLabel: 'INS. WIRE',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: true,
    canEarnSortBonus: false,
    basePricePerKg: 2.85,
    minWeightKg: 2.5,
    maxWeightKg: 6.5,
    colorHex: '#2563EB',
    metalness: 0.25,
    roughness: 0.68,
    shape: 'wire_coil',
    carrySlowdown: 0.1,
  },
  bare_bright_copper: {
    id: 'bare_bright_copper',
    name: 'Bare Bright Copper (#1)',
    shortLabel: 'BARE COPPER',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: true,
    basePricePerKg: 8.4,
    minWeightKg: 1.2,
    maxWeightKg: 5.0,
    colorHex: '#E06D3B',
    metalness: 0.94,
    roughness: 0.2,
    shape: 'bare_copper',
    carrySlowdown: 0.08,
  },
  insulation_waste: {
    id: 'insulation_waste',
    name: 'Stripped PVC Insulation',
    shortLabel: 'INSULATION',
    category: 'waste',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 0.12,
    minWeightKg: 0.5,
    maxWeightKg: 3.0,
    colorHex: '#334155',
    metalness: 0.05,
    roughness: 0.92,
    shape: 'insulation_bag',
    carrySlowdown: 0.04,
  },
  auto_battery: {
    id: 'auto_battery',
    name: 'Lead-Acid Auto Battery',
    shortLabel: 'BATTERY',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 1.75,
    minWeightKg: 14.0,
    maxWeightKg: 18.0,
    colorHex: '#1E293B',
    metalness: 0.25,
    roughness: 0.65,
    shape: 'battery',
    carrySlowdown: 0.16,
  },
  catalytic_converter: {
    id: 'catalytic_converter',
    name: 'Catalytic Converter (PGM)',
    shortLabel: 'CAT CONV',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 36.0,
    minWeightKg: 3.0,
    maxWeightKg: 4.5,
    colorHex: '#94A3B8',
    metalness: 0.78,
    roughness: 0.42,
    shape: 'cat_converter',
    carrySlowdown: 0.05,
  },
  engine_block: {
    id: 'engine_block',
    name: 'Complete 4-Cyl Engine',
    shortLabel: 'ENGINE',
    category: 'ferrous',
    isFerrous: true,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 2.1,
    minWeightKg: 22.0,
    maxWeightKg: 28.0,
    colorHex: '#64748B',
    metalness: 0.75,
    roughness: 0.5,
    shape: 'engine',
    carrySlowdown: 0.26,
  },
  transmission_unit: {
    id: 'transmission_unit',
    name: 'Auto Transmission Core',
    shortLabel: 'TRANSMISSION',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 2.35,
    minWeightKg: 16.0,
    maxWeightKg: 21.0,
    colorHex: '#A8B3C0',
    metalness: 0.8,
    roughness: 0.4,
    shape: 'transmission',
    carrySlowdown: 0.22,
  },
  alternator_starter: {
    id: 'alternator_starter',
    name: 'Alternator / Starter Core',
    shortLabel: 'ALT/STARTER',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 3.9,
    minWeightKg: 4.5,
    maxWeightKg: 6.5,
    colorHex: '#9A8C7A',
    metalness: 0.72,
    roughness: 0.45,
    shape: 'alternator',
    carrySlowdown: 0.06,
  },
  wheel_tire: {
    id: 'wheel_tire',
    name: 'Alloy Wheel & Tire',
    shortLabel: 'WHEEL/TIRE',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 1.85,
    minWeightKg: 9.0,
    maxWeightKg: 12.5,
    colorHex: '#27272A',
    metalness: 0.35,
    roughness: 0.78,
    shape: 'wheel',
    carrySlowdown: 0.12,
  },
  crushed_vehicle_shell: {
    id: 'crushed_vehicle_shell',
    name: 'Crushed Vehicle Shell Cube',
    shortLabel: 'CRUSHED SHELL',
    category: 'ferrous',
    isFerrous: true,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 0.36,
    minWeightKg: 450,
    maxWeightKg: 1100,
    colorHex: '#5A6470',
    metalness: 0.68,
    roughness: 0.56,
    shape: 'crushed_shell',
    carrySlowdown: 0.28,
  },
  shred_residue: {
    id: 'shred_residue',
    name: 'Automotive Shred Residue',
    shortLabel: 'ASR RESIDUE',
    category: 'waste',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 0.06,
    minWeightKg: 40,
    maxWeightKg: 160,
    colorHex: '#3B3734',
    metalness: 0.08,
    roughness: 0.94,
    shape: 'residue_bag',
    carrySlowdown: 0.1,
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: 'Cast Copper Ingot (Cu)',
    shortLabel: 'CU INGOT',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 11.4,
    minWeightKg: 2.0,
    maxWeightKg: 45.0,
    colorHex: '#D97236',
    metalness: 0.96,
    roughness: 0.18,
    shape: 'ingot_copper',
    carrySlowdown: 0.14,
  },
  aluminum_ingot: {
    id: 'aluminum_ingot',
    name: 'Cast Aluminum Ingot (Al)',
    shortLabel: 'AL INGOT',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 3.45,
    minWeightKg: 2.0,
    maxWeightKg: 45.0,
    colorHex: '#D8E2EC',
    metalness: 0.92,
    roughness: 0.2,
    shape: 'ingot_aluminum',
    carrySlowdown: 0.11,
  },
  foundry_slag: {
    id: 'foundry_slag',
    name: 'Foundry Dross & Slag',
    shortLabel: 'SLAG/DROSS',
    category: 'waste',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 0.08,
    minWeightKg: 0.2,
    maxWeightKg: 50.0,
    colorHex: '#47433F',
    metalness: 0.18,
    roughness: 0.92,
    shape: 'slag_drum',
    carrySlowdown: 0.08,
  },
  // Mid-game gate scrap (v1 content). Both reuse the sheet mesh with their own tint.
  // 300-series stainless is NOT magnetic: the magnet test reads "non-ferrous",
  // yet it pays a fraction of copper. No sorting bin takes it (no sort bonus).
  stainless_steel: {
    id: 'stainless_steel',
    name: 'Stainless Steel Sinks & Pans',
    shortLabel: 'STAINLESS',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 0.95,
    minWeightKg: 6,
    maxWeightKg: 16,
    colorHex: '#D3D9DF',
    metalness: 0.9,
    roughness: 0.24,
    shape: 'sheet',
    carrySlowdown: 0.16,
  },
  // Copper-brass radiator cores: heavier than brass fittings, between brass and
  // bare copper per kg. Contractors bring them once the yard has a name.
  copper_radiator: {
    id: 'copper_radiator',
    name: 'Copper-Brass Radiator',
    shortLabel: 'RADIATOR',
    category: 'non_ferrous',
    isFerrous: false,
    isWireInput: false,
    canEarnSortBonus: false,
    basePricePerKg: 4.3,
    minWeightKg: 5,
    maxWeightKg: 11,
    colorHex: '#B8743A',
    metalness: 0.7,
    roughness: 0.42,
    shape: 'sheet',
    carrySlowdown: 0.12,
  },
};

export const MATERIAL_LIST: MaterialDef[] = Object.values(MATERIAL_REGISTRY);

export const CORE_YARD_BIN_GRADES: MetalGradeId[] = [
  'aluminum_can',
  'copper_pipe',
  'brass_valve',
  'ferrous_steel',
];

/** Gate scrap that only shows up once the yard is established (customer lots). */
export const MIDGAME_GATE_GRADES: Array<{ grade: MetalGradeId; fromDay: number }> = [
  { grade: 'stainless_steel', fromDay: 3 },
  { grade: 'copper_radiator', fromDay: 5 },
];

export function computeMaterialSpotPrice(
  grade: MetalGradeId,
  marketMultipliers: Record<MetalGradeId, number>
): number {
  const def = MATERIAL_REGISTRY[grade];
  // A corrupt multiplier must never price scrap negative or at Infinity:
  // non-finite falls back to spot (x1), finite clamps to the save cap (x10).
  const raw = marketMultipliers?.[grade];
  const mult = typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(10, raw))
    : 1;
  return Math.round(def.basePricePerKg * mult * 100) / 100;
}

/**
 * Insulated copper wire (ICW) is graded by copper recovery: yards price each
 * wire class roughly in proportion to the copper left after stripping
 * (e.g. Reliable Recycling: #1 Insulated 80%+ $3.10/lb, Romex 65% $2.45,
 * Communication 50% $1.50; Rockaway Recycling: THHN 74-78% $3.20, Romex 64-68%
 * $2.35, ICW 45-50% $1.50 - Firecrawl research run 46553382264).
 *
 * The recovery figures match the Wire Stripper's base copper ratios, and the
 * registry base price stays the "mixed wire" reference so un-graded wire (old
 * saves, customer claims) is valued exactly as before.
 */
export const ICW_COPPER_RECOVERY: Record<WireCondition, number> = {
  clean_wire: 0.72,
  mixed_wire: 0.64,
  heavy_insulated: 0.54,
  damaged_contaminated: 0.48,
};

/** Short yard-style grade label for a wire class, e.g. "#1 ICW ~72% Cu". */
export const ICW_GRADE_LABEL: Record<WireCondition, string> = {
  clean_wire: '#1 ICW',
  mixed_wire: '#2 ICW',
  heavy_insulated: 'Heavy Jacket ICW',
  damaged_contaminated: 'Low-Grade ICW',
};

export function icwGradeLabel(condition: WireCondition): string {
  return `${ICW_GRADE_LABEL[condition]} ~${Math.round(ICW_COPPER_RECOVERY[condition] * 100)}% Cu`;
}

/** Price multiplier for an insulated wire class, relative to mixed wire. */
export function icwRecoveryMultiplier(condition: WireCondition | undefined): number {
  if (!condition) return 1;
  return ICW_COPPER_RECOVERY[condition] / ICW_COPPER_RECOVERY.mixed_wire;
}

export function isItemMagnetic(
  grade: MetalGradeId,
  contaminationType: ContaminationType = 'none'
): boolean {
  return MATERIAL_REGISTRY[grade].isFerrous || contaminationType === 'iron_core';
}

/** Sorted-bonus multiplier for metal sorted into the correct bin (+15%). */
export const SORT_BONUS_MULT = 1.15;

/**
 * Owner's Touch: metal the player personally sorts into the correct bin
 * sells at +25% instead of the +15% sorted bonus. Crew / pass-conveyor
 * sorting stays at SORT_BONUS_MULT.
 */
export const OWNER_TOUCH_SORT_MULT = 1.25;

export function computeEffectiveItemResaleValue(
  grade: MetalGradeId,
  weightKg: number,
  marketMultipliers: Record<MetalGradeId, number>,
  options?: {
    sortedBonus?: boolean;
    /** Owner's Touch: the player personally sorted this item (see OWNER_TOUCH_SORT_MULT). */
    ownerSorted?: boolean;
    contaminationRate?: number;
    contaminationType?: ContaminationType;
    compressionQualityPct?: number;
    partConditionPct?: number;
    ingotPurityPct?: number;
    wireCondition?: WireCondition;
  }
): number {
  const def = MATERIAL_REGISTRY[grade];
  const clampOpt = (v: number | undefined, lo: number, hi: number, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fb;
  const contaminationRate = clampOpt(options?.contaminationRate, 0, 0.75, 0);
  // Weight is capped well above the save sanitizer's per-item cap so a
  // poisoned ledger cannot overflow the payout to Infinity.
  const safeWeightKg = clampOpt(weightKg, 0, 1_000_000, 0);
  const effectiveGrade: MetalGradeId =
    options?.contaminationType === 'iron_core' ? 'ferrous_steel' : grade;
  const spot = computeMaterialSpotPrice(effectiveGrade, marketMultipliers);
  const cleanRatio = 1 - contaminationRate;

  let qualityMult = 1.0;
  if (
    (grade === 'copper_ingot' || grade === 'aluminum_ingot') &&
    options?.ingotPurityPct !== undefined
  ) {
    const p = options.ingotPurityPct;
    qualityMult = p >= 98.0 ? 1.08 : p >= 94.0 ? 1.0 : p >= 86.0 ? 0.86 : 0.68;
  } else if (
    (grade === 'aluminum_bale' || grade === 'crushed_vehicle_shell') &&
    options?.compressionQualityPct !== undefined
  ) {
    qualityMult =
      options.compressionQualityPct >= 88
        ? 1.04
        : options.compressionQualityPct >= 70
          ? 0.96
          : 0.8;
  } else if (options?.partConditionPct !== undefined) {
    const clampedCond = clampOpt(options.partConditionPct, 10, 100, 100);
    qualityMult = 0.55 + (clampedCond / 100) * 0.6;
  }
  if (effectiveGrade === 'insulated_copper_wire' && options?.wireCondition) {
    qualityMult *= icwRecoveryMultiplier(options.wireCondition);
  }

  // Owner's Touch never applies without sortedBonus: ownerSorted only
  // upgrades an earned sorted bonus, it does not create one.
  const sortMult =
    def.canEarnSortBonus && options?.sortedBonus && contaminationRate < 0.05
      ? options.ownerSorted
        ? OWNER_TOUCH_SORT_MULT
        : SORT_BONUS_MULT
      : 1.0;
  const value = Math.round(safeWeightKg * spot * cleanRatio * qualityMult * sortMult * 100) / 100;
  return Number.isFinite(value) ? Math.max(0, Math.min(1e12, value)) : 0;
}
