/**
 * Hired yard hand: the first rung of automation that does not need the Yard
 * Owner Pass. A hand costs cash up front and a wage every shift, and runs the
 * sorting conveyor while you work — slower than the paid conveyor, but it keeps
 * the bins clear without the player carrying every piece by hand.
 *
 * Pure so the wage/interval maths are unit-tested and saved state is
 * normalised in one place.
 */

export interface YardCrewState {
  hired: boolean;
  /** In-game day the hand was hired (for the office card). */
  hiredDay: number | null;
}

export const CREW_HIRE_FEE = 900;
export const CREW_DAILY_WAGE = 55;
/** A hired hand sorts slower than the Owner Pass conveyor. */
export const CREW_SORT_INTERVAL_MULT = 1.6;

export function createInitialCrew(): YardCrewState {
  return { hired: false, hiredDay: null };
}

export function normalizeCrew(raw: unknown): YardCrewState {
  if (!raw || typeof raw !== 'object') return createInitialCrew();
  const r = raw as Partial<YardCrewState>;
  const day = typeof r.hiredDay === 'number' && Number.isFinite(r.hiredDay) && r.hiredDay > 0
    ? Math.max(1, Math.min(1_000_000, Math.floor(r.hiredDay)))
    : null;
  return { hired: r.hired === true, hiredDay: day };
}

/** Seconds between conveyor picks: the hand runs the belt slower than the pass. */
export function crewSortInterval(baseSeconds: number, crew: YardCrewState): number {
  const base = Number.isFinite(baseSeconds) ? Math.max(0, Math.min(1e6, baseSeconds)) : 0;
  return crew.hired ? base * CREW_SORT_INTERVAL_MULT : base;
}

/** Wage charged at the shift bell (0 when nobody is hired). */
export function crewShiftWage(crew: YardCrewState): number {
  return crew.hired ? CREW_DAILY_WAGE : 0;
}
