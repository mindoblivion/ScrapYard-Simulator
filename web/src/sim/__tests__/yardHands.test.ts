import { describe, expect, it } from 'vitest';
import {
  CREW_DAILY_WAGE,
  CREW_HIRE_FEE,
  CREW_SORT_INTERVAL_MULT,
  KEEPER_CONDITION_PER_SHIFT,
  MAX_YARD_HANDS,
  SCALE_RUNNER_INTERVAL_SEC,
  SCALE_RUNNER_MAX_ON_SCALE,
  YARD_HAND_HIRE_FEES,
  YARD_HAND_NAMES,
  YARD_HAND_WAGES,
  createInitialCrew,
  crewShiftWage,
  crewSortInterval,
  dismissHand,
  handWage,
  handsOnAssignment,
  hireHand,
  nextHireFee,
  normalizeCrew,
  reassignHand,
  withHands,
  type CrewAssignment,
  type YardHand,
} from '../yardCrew';

function hand(overrides: Partial<YardHand> = {}): YardHand {
  return {
    id: 'hand-1',
    name: 'Moss',
    assignment: 'conveyor',
    hiredDay: 1,
    ...overrides,
  };
}

describe('yard hand constants', () => {
  it('pins the crew size, names, fees and wages', () => {
    expect(MAX_YARD_HANDS).toBe(3);
    expect(YARD_HAND_NAMES).toEqual(['Moss', 'Tilda', 'Rook']);
    expect(YARD_HAND_HIRE_FEES).toEqual([900, 1600, 2500]);
    expect(YARD_HAND_WAGES).toEqual([55, 70, 85]);
    expect(CREW_HIRE_FEE).toBe(900);
    expect(CREW_DAILY_WAGE).toBe(55);
    expect(CREW_SORT_INTERVAL_MULT).toBe(1.6);
    expect(SCALE_RUNNER_INTERVAL_SEC).toBe(12);
    expect(SCALE_RUNNER_MAX_ON_SCALE).toBe(8);
    expect(KEEPER_CONDITION_PER_SHIFT).toBe(4);
  });

  it('starts with nobody hired', () => {
    expect(createInitialCrew()).toEqual({ hired: false, hiredDay: null, hands: [] });
  });
});

describe('normalizeCrew legacy migration', () => {
  it('migrates a legacy hired save to one conveyor hand', () => {
    expect(normalizeCrew({ hired: true, hiredDay: 3.7 })).toEqual({
      hired: true,
      hiredDay: 3,
      hands: [{ id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: 3 }],
    });
  });

  it('keeps a missing legacy hire day as null', () => {
    expect(normalizeCrew({ hired: true })).toEqual({
      hired: true,
      hiredDay: null,
      hands: [{ id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: null }],
    });
    expect(normalizeCrew({ hired: true, hiredDay: 'yesterday' }).hiredDay).toBeNull();
  });

  it('falls back to the legacy hand when the hand list holds nothing valid', () => {
    const crew = normalizeCrew({ hired: true, hiredDay: 2, hands: [null, 42, 'Moss'] });
    expect(crew.hands).toEqual([
      { id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: 2 },
    ]);
  });

  it('drops the mirror day when nobody is hired', () => {
    expect(normalizeCrew({ hired: false, hiredDay: 5 })).toEqual(createInitialCrew());
    expect(normalizeCrew({ hired: 'yes', hiredDay: 5 })).toEqual(createInitialCrew());
  });
});

describe('normalizeCrew junk input', () => {
  it('turns junk roots into the initial crew', () => {
    for (const raw of [null, undefined, 42, 'crew', true, [], [hand()]]) {
      expect(normalizeCrew(raw)).toEqual(createInitialCrew());
    }
    expect(normalizeCrew({})).toEqual(createInitialCrew());
    expect(normalizeCrew({ hands: 'Moss' })).toEqual(createInitialCrew());
    expect(normalizeCrew({ hands: { id: 'hand-1' } })).toEqual(createInitialCrew());
  });

  it('skips junk hand entries and keeps the valid ones', () => {
    const crew = normalizeCrew({
      hands: [null, 42, 'Moss', [], hand({ id: 'hand-9', name: 'Pip' })],
    });
    expect(crew.hands).toEqual([
      { id: 'hand-9', name: 'Pip', assignment: 'conveyor', hiredDay: 1 },
    ]);
    expect(crew.hired).toBe(true);
    expect(crew.hiredDay).toBe(1);
  });

  it('repairs junk hand fields with positional fallbacks', () => {
    const crew = normalizeCrew({
      hands: [
        { id: 7, name: '', assignment: 'boss', hiredDay: -3 },
        { id: 'x'.repeat(41), name: 'y'.repeat(25), assignment: null, hiredDay: Number.NaN },
        { name: '   ', hiredDay: Number.POSITIVE_INFINITY },
      ],
    });
    expect(crew.hands).toEqual([
      { id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: null },
      { id: 'hand-2', name: 'Tilda', assignment: 'conveyor', hiredDay: null },
      { id: 'hand-3', name: 'Rook', assignment: 'conveyor', hiredDay: null },
    ]);
  });

  it('clamps hire days into range', () => {
    const crew = normalizeCrew({
      hands: [
        hand({ id: 'a', hiredDay: 0.5 }),
        hand({ id: 'b', hiredDay: 2_000_000 }),
        hand({ id: 'c', hiredDay: 0 }),
      ],
    });
    expect(crew.hands?.map((h) => h.hiredDay)).toEqual([1, 1_000_000, null]);
  });

  it('preserves valid custom hands and assignments', () => {
    const crew = normalizeCrew({
      hired: false,
      hiredDay: 99,
      hands: [
        hand({ id: 'scale-1', name: 'Ada', assignment: 'scale', hiredDay: 4 }),
        hand({ id: 'up-1', name: 'Bo', assignment: 'upkeep', hiredDay: 6 }),
      ],
    });
    expect(crew.hands).toEqual([
      { id: 'scale-1', name: 'Ada', assignment: 'scale', hiredDay: 4 },
      { id: 'up-1', name: 'Bo', assignment: 'upkeep', hiredDay: 6 },
    ]);
    // Mirrors sync to the hands, not to the stale saved mirrors.
    expect(crew.hired).toBe(true);
    expect(crew.hiredDay).toBe(4);
  });
});

describe('normalizeCrew cap and dedupe', () => {
  it('caps the crew at three hands', () => {
    const crew = normalizeCrew({
      hands: ['a', 'b', 'c', 'd', 'e'].map((id) => hand({ id })),
    });
    expect(crew.hands).toHaveLength(MAX_YARD_HANDS);
    expect(crew.hands?.map((h) => h.id)).toEqual(['a', 'b', 'c']);
  });

  it('drops hands repeating an explicit id', () => {
    const crew = normalizeCrew({
      hands: [
        hand({ id: 'hand-1', name: 'Moss' }),
        hand({ id: 'hand-1', name: 'Impostor' }),
        hand({ id: 'hand-2', name: 'Tilda' }),
      ],
    });
    expect(crew.hands?.map((h) => h.name)).toEqual(['Moss', 'Tilda']);
  });

  it('generates fallback ids that do not collide with explicit ids', () => {
    const crew = normalizeCrew({
      hands: [hand({ id: 'hand-2', name: 'Tilda' }), { name: 'New' }],
    });
    expect(crew.hands?.map((h) => h.id)).toEqual(['hand-2', 'hand-3']);
    expect(new Set(crew.hands?.map((h) => h.id)).size).toBe(2);
  });
});

describe('withHands mirrors', () => {
  it('syncs hired and hiredDay to the hand list', () => {
    expect(withHands([])).toEqual({ hired: false, hiredDay: null, hands: [] });
    const crew = withHands([
      hand({ hiredDay: 7 }),
      hand({ id: 'hand-2', name: 'Tilda', hiredDay: 9 }),
    ]);
    expect(crew.hired).toBe(true);
    expect(crew.hiredDay).toBe(7);
  });

  it('copies the list so later mutation does not leak in', () => {
    const hands = [hand()];
    const crew = withHands(hands);
    hands.push(hand({ id: 'hand-2', name: 'Tilda' }));
    expect(crew.hands).toHaveLength(1);
  });
});

describe('crew wages and fees', () => {
  it('sums wages by hand index: 0 / 55 / 125 / 210', () => {
    expect(crewShiftWage(createInitialCrew())).toBe(0);
    let crew = createInitialCrew();
    crew = hireHand(crew, 1);
    expect(crewShiftWage(crew)).toBe(55);
    crew = hireHand(crew, 2);
    expect(crewShiftWage(crew)).toBe(125);
    crew = hireHand(crew, 3);
    expect(crewShiftWage(crew)).toBe(210);
  });

  it('charges the original wage for legacy shapes without hands', () => {
    expect(crewShiftWage({ hired: true, hiredDay: 2 })).toBe(CREW_DAILY_WAGE);
    expect(crewShiftWage({ hired: true, hiredDay: 2, hands: [] })).toBe(CREW_DAILY_WAGE);
    expect(crewShiftWage({ hired: false, hiredDay: null })).toBe(0);
  });

  it('clamps handWage to the wage table', () => {
    expect(handWage(0)).toBe(55);
    expect(handWage(1)).toBe(70);
    expect(handWage(2)).toBe(85);
    expect(handWage(-4)).toBe(55);
    expect(handWage(99)).toBe(85);
    expect(handWage(Number.NaN)).toBe(55);
  });

  it('quotes the next hire fee and null when full', () => {
    let crew = createInitialCrew();
    expect(nextHireFee(crew)).toBe(900);
    crew = hireHand(crew, 1);
    expect(nextHireFee(crew)).toBe(1600);
    crew = hireHand(crew, 2);
    expect(nextHireFee(crew)).toBe(2500);
    crew = hireHand(crew, 3);
    expect(nextHireFee(crew)).toBeNull();
    // Legacy literal without a hand list quotes the first-hand fee.
    expect(nextHireFee({ hired: true, hiredDay: 2 })).toBe(900);
  });
});

describe('crewSortInterval', () => {
  it('keeps the original semantics for legacy and new shapes', () => {
    expect(crewSortInterval(4, createInitialCrew())).toBe(4);
    expect(crewSortInterval(4, { hired: true, hiredDay: 1 })).toBe(4 * CREW_SORT_INTERVAL_MULT);
    expect(crewSortInterval(4, hireHand(createInitialCrew(), 1))).toBe(
      4 * CREW_SORT_INTERVAL_MULT
    );
  });

  it('guards junk base intervals', () => {
    const crew = hireHand(createInitialCrew(), 1);
    expect(crewSortInterval(Number.NaN, crew)).toBe(0);
    expect(crewSortInterval(Number.POSITIVE_INFINITY, crew)).toBe(0);
    expect(crewSortInterval(-5, crew)).toBe(0);
  });
});

describe('handsOnAssignment', () => {
  it('counts hands per assignment', () => {
    let crew = hireHand(hireHand(hireHand(createInitialCrew(), 1), 2), 3);
    crew = reassignHand(crew, 'hand-2', 'scale');
    crew = reassignHand(crew, 'hand-3', 'upkeep');
    expect(handsOnAssignment(crew, 'conveyor')).toBe(1);
    expect(handsOnAssignment(crew, 'scale')).toBe(1);
    expect(handsOnAssignment(crew, 'upkeep')).toBe(1);
  });

  it('is 0 when the hand list is missing, even for a legacy hired crew', () => {
    expect(handsOnAssignment({ hired: true, hiredDay: 2 }, 'conveyor')).toBe(0);
    expect(handsOnAssignment(createInitialCrew(), 'scale')).toBe(0);
    expect(handsOnAssignment(createInitialCrew(), 'boss' as CrewAssignment)).toBe(0);
  });
});

describe('hireHand', () => {
  it('hires Moss, Tilda and Rook onto the conveyor in order', () => {
    let crew = createInitialCrew();
    crew = hireHand(crew, 2);
    crew = hireHand(crew, 5);
    crew = hireHand(crew, 9);
    expect(crew.hands).toEqual([
      { id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: 2 },
      { id: 'hand-2', name: 'Tilda', assignment: 'conveyor', hiredDay: 5 },
      { id: 'hand-3', name: 'Rook', assignment: 'conveyor', hiredDay: 9 },
    ]);
    expect(crew.hired).toBe(true);
    expect(crew.hiredDay).toBe(2);
  });

  it('returns the same crew when full and does not mutate the input', () => {
    const empty = createInitialCrew();
    const one = hireHand(empty, 1);
    expect(empty.hands).toEqual([]);
    expect(one).not.toBe(empty);
    const full = hireHand(hireHand(one, 2), 3);
    expect(hireHand(full, 4)).toBe(full);
    expect(full.hands).toHaveLength(3);
  });

  it('sanitises the hire day', () => {
    expect(hireHand(createInitialCrew(), 3.9).hands?.[0].hiredDay).toBe(3);
    expect(hireHand(createInitialCrew(), null).hands?.[0].hiredDay).toBeNull();
    expect(hireHand(createInitialCrew(), -1).hands?.[0].hiredDay).toBeNull();
    expect(hireHand(createInitialCrew(), Number.NaN).hands?.[0].hiredDay).toBeNull();
  });

  it('keeps ids and names unique when rehiring after a dismissal', () => {
    let crew = hireHand(hireHand(hireHand(createInitialCrew(), 1), 2), 3);
    crew = dismissHand(crew, 'hand-2');
    crew = hireHand(crew, 10);
    expect(crew.hands?.map((h) => h.id)).toEqual(['hand-1', 'hand-3', 'hand-4']);
    expect(crew.hands?.map((h) => h.name)).toEqual(['Moss', 'Rook', 'Tilda']);
    expect(crew.hands?.[2].hiredDay).toBe(10);
  });
});

describe('dismissHand', () => {
  it('removes the hand and resyncs the mirrors', () => {
    let crew = hireHand(hireHand(createInitialCrew(), 2), 5);
    crew = dismissHand(crew, 'hand-1');
    expect(crew.hands?.map((h) => h.name)).toEqual(['Tilda']);
    expect(crew.hired).toBe(true);
    expect(crew.hiredDay).toBe(5);
    crew = dismissHand(crew, 'hand-2');
    expect(crew).toEqual(createInitialCrew());
  });

  it('is a no-op for unknown ids and does not mutate the input', () => {
    const crew = hireHand(createInitialCrew(), 1);
    expect(dismissHand(crew, 'hand-99')).toBe(crew);
    expect(dismissHand({ hired: true, hiredDay: 2 }, 'hand-1')).toEqual({
      hired: true,
      hiredDay: 2,
    });
    const after = dismissHand(crew, 'hand-1');
    expect(crew.hands).toHaveLength(1);
    expect(after.hands).toEqual([]);
  });
});

describe('reassignHand', () => {
  it('moves a hand to a new assignment immutably', () => {
    const crew = hireHand(hireHand(createInitialCrew(), 1), 2);
    const moved = reassignHand(crew, 'hand-2', 'upkeep');
    expect(moved.hands?.[1].assignment).toBe('upkeep');
    expect(moved.hands?.[0].assignment).toBe('conveyor');
    expect(crew.hands?.[1].assignment).toBe('conveyor');
    expect(moved.hired).toBe(true);
    expect(moved.hiredDay).toBe(1);
  });

  it('is a no-op for unknown ids and invalid assignments', () => {
    const crew = hireHand(createInitialCrew(), 1);
    expect(reassignHand(crew, 'hand-99', 'scale')).toBe(crew);
    expect(reassignHand(crew, 'hand-1', 'boss' as CrewAssignment)).toBe(crew);
    expect(reassignHand({ hired: true, hiredDay: 2 }, 'hand-1', 'scale')).toEqual({
      hired: true,
      hiredDay: 2,
    });
  });
});
