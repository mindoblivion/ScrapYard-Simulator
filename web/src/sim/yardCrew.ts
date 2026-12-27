/**
 * Yard hands: the crew you hire to run parts of the yard while you work.
 * The first hand is the original rung of automation that does not need the
 * Yard Owner Pass — a hire fee up front and a wage every shift. Up to three
 * hands can be on the books, each assigned to the sorting conveyor, running
 * sorted stock to the scale, or upkeep around the yard.
 *
 * Backward compatibility: saves from before the crew expansion only carry
 * `{ hired, hiredDay }`. Those fields stay on the state as legacy mirrors
 * (`hired` is true while at least one hand is employed, `hiredDay` is the
 * first hand's hire day) and `normalizeCrew` migrates a legacy hired save
 * into a one-hand crew. `hands` is optional in the type so legacy-shaped
 * literals still compile; every helper tolerates it being missing.
 *
 * Pure so the wage/interval maths are unit-tested and saved state is
 * normalised in one place.
 */

export type CrewAssignment = 'conveyor' | 'scale' | 'upkeep';

export interface YardHand {
  id: string;
  name: string;
  assignment: CrewAssignment;
  /** In-game day this hand was hired (for the office card). */
  hiredDay: number | null;
}

export interface YardCrewState {
  /** Legacy mirror: true while at least one hand is employed. */
  hired: boolean;
  /** Legacy mirror: the first hand's hire day, or null with no hands. */
  hiredDay: number | null;
  /**
   * The crew itself. Optional only so legacy `{ hired, hiredDay }` literals
   * keep compiling — normalised state always carries the array.
   */
  hands?: YardHand[];
}

export const MAX_YARD_HANDS = 3;
export const YARD_HAND_NAMES = ['Moss', 'Tilda', 'Rook'] as const;
/** Hire fee by crew size before hiring: first hand, second, third. */
export const YARD_HAND_HIRE_FEES = [900, 1600, 2500] as const;
/** Per-shift wage by hand index in the crew: first hand, second, third. */
export const YARD_HAND_WAGES = [55, 70, 85] as const;

export const CREW_HIRE_FEE = 900;
export const CREW_DAILY_WAGE = 55;
/** A hired hand sorts slower than the Owner Pass conveyor. */
export const CREW_SORT_INTERVAL_MULT = 1.6;
/** Seconds between trips for a hand assigned to run stock to the scale. */
export const SCALE_RUNNER_INTERVAL_SEC = 12;
/** Most pieces a scale runner leaves waiting on the scale. */
export const SCALE_RUNNER_MAX_ON_SCALE = 8;
/** Keeper condition restored per shift by a hand assigned to upkeep. */
export const KEEPER_CONDITION_PER_SHIFT = 4;

function isCrewAssignment(value: unknown): value is CrewAssignment {
  return value === 'conveyor' || value === 'scale' || value === 'upkeep';
}

/** A saved/hire day worth keeping: finite and positive, floored and clamped. */
function sanitizeDay(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0
    ? Math.max(1, Math.min(1_000_000, Math.floor(raw)))
    : null;
}

export function createInitialCrew(): YardCrewState {
  return { hired: false, hiredDay: null, hands: [] };
}

/** Crew state for a hand list, with the legacy mirrors synced to it. */
export function withHands(hands: YardHand[]): YardCrewState {
  const capped = hands.slice(0, MAX_YARD_HANDS);
  return {
    hired: capped.length > 0,
    hiredDay: capped[0]?.hiredDay ?? null,
    hands: capped,
  };
}

function sanitizeHands(rawHands: unknown[]): YardHand[] {
  const hands: YardHand[] = [];
  const seenIds = new Set<string>();
  for (const entry of rawHands) {
    if (hands.length >= MAX_YARD_HANDS) break;
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const r = entry as Partial<Record<keyof YardHand, unknown>>;
    const index = hands.length;

    let id: string;
    const rawId = typeof r.id === 'string' ? r.id.trim() : '';
    if (rawId.length >= 1 && rawId.length <= 40) {
      // An explicit duplicate id is a corrupt repeat of the same hand.
      if (seenIds.has(rawId)) continue;
      id = rawId;
    } else {
      // Generated ids step past any existing id so they stay unique.
      let n = index + 1;
      while (seenIds.has(`hand-${n}`)) n += 1;
      id = `hand-${n}`;
    }
    seenIds.add(id);

    const rawName = typeof r.name === 'string' ? r.name.trim() : '';
    hands.push({
      id,
      name: rawName.length >= 1 && rawName.length <= 24 ? rawName : YARD_HAND_NAMES[index],
      assignment: isCrewAssignment(r.assignment) ? r.assignment : 'conveyor',
      hiredDay: sanitizeDay(r.hiredDay),
    });
  }
  return hands;
}

export function normalizeCrew(raw: unknown): YardCrewState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return createInitialCrew();
  const r = raw as Partial<YardCrewState>;
  const hands = Array.isArray(r.hands) ? sanitizeHands(r.hands) : [];
  if (hands.length > 0) return withHands(hands);
  // Legacy save from before the crew expansion: one conveyor hand.
  if (r.hired === true) {
    return withHands([
      {
        id: 'hand-1',
        name: YARD_HAND_NAMES[0],
        assignment: 'conveyor',
        hiredDay: sanitizeDay(r.hiredDay),
      },
    ]);
  }
  return createInitialCrew();
}

/** Seconds between conveyor picks: the hand runs the belt slower than the pass. */
export function crewSortInterval(baseSeconds: number, crew: YardCrewState): number {
  const base = Number.isFinite(baseSeconds) ? Math.max(0, Math.min(1e6, baseSeconds)) : 0;
  const hired = crew?.hired === true || (crew?.hands?.length ?? 0) > 0;
  return hired ? base * CREW_SORT_INTERVAL_MULT : base;
}

/** Per-shift wage for the hand at `index`, clamped to the wage table. */
export function handWage(index: number): number {
  const i = Number.isFinite(index)
    ? Math.max(0, Math.min(YARD_HAND_WAGES.length - 1, Math.floor(index)))
    : index > 0
      ? YARD_HAND_WAGES.length - 1
      : 0;
  return YARD_HAND_WAGES[i];
}

/** Wage charged at the shift bell (0 when nobody is hired). */
export function crewShiftWage(crew: YardCrewState): number {
  const hands = crew?.hands ?? [];
  if (hands.length === 0) {
    // Legacy shape with no hand list: the single original hand's wage.
    return crew?.hired === true ? CREW_DAILY_WAGE : 0;
  }
  return hands
    .slice(0, MAX_YARD_HANDS)
    .reduce((sum, _hand, index) => sum + handWage(index), 0);
}

/** How many hands are on an assignment (0 when the hand list is missing). */
export function handsOnAssignment(crew: YardCrewState, assignment: CrewAssignment): number {
  if (!isCrewAssignment(assignment)) return 0;
  return (crew?.hands ?? []).filter((hand) => hand.assignment === assignment).length;
}

/** Fee for the next hire, or null when the crew is full. */
export function nextHireFee(crew: YardCrewState): number | null {
  const count = crew?.hands?.length ?? 0;
  return count >= MAX_YARD_HANDS ? null : YARD_HAND_HIRE_FEES[count];
}

/**
 * Hire the next named hand onto the conveyor. Returns the crew unchanged
 * when it is already full.
 */
export function hireHand(crew: YardCrewState, day: number | null): YardCrewState {
  const hands = crew?.hands ?? [];
  if (hands.length >= MAX_YARD_HANDS) return crew;
  const takenIds = new Set(hands.map((hand) => hand.id));
  let n = hands.length + 1;
  while (takenIds.has(`hand-${n}`)) n += 1;
  const takenNames = new Set(hands.map((hand) => hand.name));
  const name =
    YARD_HAND_NAMES.find((candidate) => !takenNames.has(candidate)) ??
    YARD_HAND_NAMES[hands.length];
  return withHands([
    ...hands,
    { id: `hand-${n}`, name, assignment: 'conveyor', hiredDay: sanitizeDay(day) },
  ]);
}

/** Dismiss a hand by id. Unknown ids leave the crew unchanged. */
export function dismissHand(crew: YardCrewState, id: string): YardCrewState {
  const hands = crew?.hands ?? [];
  if (!hands.some((hand) => hand.id === id)) return crew;
  return withHands(hands.filter((hand) => hand.id !== id));
}

/** Move a hand to another assignment. Unknown ids / assignments are no-ops. */
export function reassignHand(
  crew: YardCrewState,
  id: string,
  assignment: CrewAssignment
): YardCrewState {
  const hands = crew?.hands ?? [];
  if (!isCrewAssignment(assignment) || !hands.some((hand) => hand.id === id)) return crew;
  return withHands(
    hands.map((hand) => (hand.id === id ? { ...hand, assignment } : hand))
  );
}
