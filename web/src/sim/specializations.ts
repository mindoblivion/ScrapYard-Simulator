/**
 * Machine specialisations: the first real "build" choice in the upgrade tree.
 * Each of the three requires its related machine track at max level and, once
 * chosen, locks the other two for that save. They are deliberately different
 * kinds of value rather than three sizes of the same bonus:
 *
 *   Auto Salvage   the dismantling bay tears cars down much faster
 *   Wire & E-Scrap the stripper runs faster and recovers more copper
 *   Foundry Works  the foundry heats faster and recovers more ingot metal
 *
 * Pure: the store enforces the choice, the machines read the effect multipliers.
 */
import type { UpgradeId } from './simulatorSystems';

export type SpecializationId = 'auto_salvage' | 'wire_es_scrap' | 'foundry_works';

export interface SpecializationEffects {
  /** Percent faster wire stripping. */
  stripSpeedPct: number;
  /** Percent more copper recovered per stripped kilogram. */
  stripYieldPct: number;
  /** Percent faster dismantling. */
  dismantleSpeedPct: number;
  /** Percent faster foundry heating. */
  heatPct: number;
  /** Percent more ingot metal recovered from a foundry batch. */
  ingotYieldPct: number;
}

export interface SpecializationDef {
  id: SpecializationId;
  name: string;
  blurb: string;
  requiresUpgrade: UpgradeId;
  requiredLevel: number;
  cost: number;
  effects: SpecializationEffects;
}

const NO_EFFECTS: SpecializationEffects = {
  stripSpeedPct: 0,
  stripYieldPct: 0,
  dismantleSpeedPct: 0,
  heatPct: 0,
  ingotYieldPct: 0,
};

export const SPECIALIZATIONS: SpecializationDef[] = [
  {
    id: 'auto_salvage',
    name: 'Auto Salvage Line',
    blurb: 'Dedicated teardown tooling: cars come apart far faster.',
    requiresUpgrade: 'dismantle_impact',
    requiredLevel: 3,
    cost: 1200,
    effects: { ...NO_EFFECTS, dismantleSpeedPct: 25 },
  },
  {
    id: 'wire_es_scrap',
    name: 'Wire & E-Scrap',
    blurb: 'Fine-tuned rollers and blades: faster stripping, more copper.',
    requiresUpgrade: 'stripper_motor',
    requiredLevel: 3,
    cost: 1200,
    effects: { ...NO_EFFECTS, stripSpeedPct: 15, stripYieldPct: 12 },
  },
  {
    id: 'foundry_works',
    name: 'Foundry Works',
    blurb: 'Hotter coils and tighter moulds: faster pours, more ingot metal.',
    requiresUpgrade: 'foundry_coils',
    requiredLevel: 3,
    cost: 1200,
    effects: { ...NO_EFFECTS, heatPct: 15, ingotYieldPct: 8 },
  },
];

export function specializationDef(id: string | null | undefined): SpecializationDef | null {
  if (!id) return null;
  return SPECIALIZATIONS.find((s) => s.id === id) ?? null;
}

/** Effects for a save's chosen specialisation (all zero when none is chosen). */
export function specializationEffects(id: string | null | undefined): SpecializationEffects {
  return specializationDef(id)?.effects ?? NO_EFFECTS;
}
