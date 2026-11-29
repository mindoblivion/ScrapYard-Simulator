/**
 * Phase 6 — Yard crew.
 *
 * Simulator-style staff hiring: each hand is a one-time purchase that keeps
 * working forever and changes how the yard operates. Effects are derived from
 * head-count so they survive saves with nothing but the counts persisted.
 */

export type CrewRoleId = 'sorter' | 'mechanic' | 'scout';

export interface CrewRoleDef {
  id: CrewRoleId;
  name: string;
  description: string;
  baseHireCost: number;
  maxHands: number;
  effectLabel: (hands: number) => string;
}

export interface CrewState {
  hands: Record<CrewRoleId, number>;
  totalHires: number;
}

export interface CrewEffects {
  totalHands: number;
  scalePayoutBonusPct: number;
  serviceCostMultiplier: number;
  deliveryItemBonus: number;
}

export const CREW_ROLES: CrewRoleDef[] = [
  {
    id: 'sorter',
    name: 'Sorting Hand',
    description: 'Keeps the apron graded and every load weighed right.',
    baseHireCost: 450,
    maxHands: 3,
    effectLabel: (hands) => `+${hands * 4}% scale payout`,
  },
  {
    id: 'mechanic',
    name: 'Yard Mechanic',
    description: 'Services the machines between cycles so repairs cost less.',
    baseHireCost: 700,
    maxHands: 2,
    effectLabel: (hands) => `-${hands * 25}% service costs`,
  },
  {
    id: 'scout',
    name: 'Scrap Scout',
    description: 'Talks up the yard so bigger delivery lots roll through the gate.',
    baseHireCost: 950,
    maxHands: 2,
    effectLabel: (hands) => `+${hands} delivery piece${hands === 1 ? '' : 's'} per lot`,
  },
];

export function createInitialCrewState(): CrewState {
  return {
    hands: { sorter: 0, mechanic: 0, scout: 0 },
    totalHires: 0,
  };
}

export function getHireCost(role: CrewRoleId, currentHands: number): number {
  const def = CREW_ROLES.find((entry) => entry.id === role);
  if (!def || currentHands >= def.maxHands) return 0;
  return Math.round((def.baseHireCost * Math.pow(1.8, currentHands)) / 25) * 25;
}

export function getCrewEffects(crew: Partial<CrewState> | undefined): CrewEffects {
  const sorter = crew?.hands?.sorter ?? 0;
  const mechanic = crew?.hands?.mechanic ?? 0;
  const scout = crew?.hands?.scout ?? 0;
  return {
    totalHands: sorter + mechanic + scout,
    scalePayoutBonusPct: sorter * 4,
    serviceCostMultiplier: Math.max(0.4, 1 - mechanic * 0.25),
    deliveryItemBonus: scout,
  };
}
