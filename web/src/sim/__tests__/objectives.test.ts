import { describe, expect, it } from 'vitest';
import {
  OBJECTIVES,
  getActiveObjective,
  getObjectiveChain,
  isObjectiveDone,
  normalizeClaimedObjectives,
  objectiveProgress,
  syncObjectives,
} from '../objectives';
import type { ProgressMetrics } from '../progression';

/** A zeroed metrics snapshot; override the fields a test cares about. */
function metrics(over: Partial<ProgressMetrics> = {}): ProgressMetrics {
  return {
    kgSold: 0,
    salesCount: 0,
    copperKgSold: 0,
    aluminumKgSold: 0,
    ferrousKgSold: 0,
    wireStrippedKg: 0,
    balesMade: 0,
    shellsCrushed: 0,
    foundryBatches: 0,
    lotsBought: 0,
    carsBought: 0,
    partsPulled: 0,
    millContractsDone: 0,
    dailyJobsDone: 0,
    dayNumber: 1,
    cash: 0,
    careerLevel: 1,
    upgradeLevels: 0,
    ...over,
  };
}

describe('objectives: definitions', () => {
  it('has a non-empty campaign with unique ids', () => {
    expect(OBJECTIVES.length).toBeGreaterThan(10);
    const ids = new Set(OBJECTIVES.map((o) => o.id));
    expect(ids.size).toBe(OBJECTIVES.length);
  });

  it('every objective has a positive goal and non-negative rewards', () => {
    for (const o of OBJECTIVES) {
      expect(o.goal).toBeGreaterThan(0);
      expect(o.rewardCash).toBeGreaterThanOrEqual(0);
      expect(o.rewardXp).toBeGreaterThanOrEqual(0);
      expect(o.chapter).toBeGreaterThanOrEqual(1);
      expect(o.chapterTitle.length).toBeGreaterThan(0);
    }
  });
});

describe('objectives: progress', () => {
  it('clamps progress to [0, 1]', () => {
    const def = OBJECTIVES.find((o) => o.id === 'obj_sell_40')!;
    expect(objectiveProgress(def, metrics({ kgSold: 0 }))).toBe(0);
    expect(objectiveProgress(def, metrics({ kgSold: 20 }))).toBeCloseTo(0.5);
    expect(objectiveProgress(def, metrics({ kgSold: 400 }))).toBe(1);
  });

  it('isObjectiveDone flips exactly at the goal', () => {
    const def = OBJECTIVES.find((o) => o.id === 'obj_sell_40')!;
    expect(isObjectiveDone(def, metrics({ kgSold: 39 }))).toBe(false);
    expect(isObjectiveDone(def, metrics({ kgSold: 40 }))).toBe(true);
  });
});

describe('objectives: active objective', () => {
  it('returns the first unclaimed objective', () => {
    const active = getActiveObjective(metrics(), []);
    expect(active?.def.id).toBe(OBJECTIVES[0].id);
  });

  it('skips already-claimed objectives', () => {
    const active = getActiveObjective(metrics(), [OBJECTIVES[0].id]);
    expect(active?.def.id).toBe(OBJECTIVES[1].id);
  });

  it('returns null once everything is claimed', () => {
    const all = OBJECTIVES.map((o) => o.id);
    expect(getActiveObjective(metrics(), all)).toBeNull();
  });

  it('chain annotates claimed + done alike', () => {
    const chain = getObjectiveChain(metrics({ salesCount: 5, kgSold: 1000 }), [
      OBJECTIVES[0].id,
    ]);
    expect(chain.length).toBe(OBJECTIVES.length);
    const first = chain[0];
    expect(first.claimed).toBe(true);
    expect(first.done).toBe(true);
    // obj_sell_40 is done by metrics but not claimed yet
    const second = chain[1];
    expect(second.done).toBe(true);
    expect(second.claimed).toBe(false);
  });
});

describe('objectives: sync', () => {
  it('pays nothing and reports no change when no goal is met', () => {
    const r = syncObjectives(metrics(), []);
    expect(r.changed).toBe(false);
    expect(r.cashReward).toBe(0);
    expect(r.xpReward).toBe(0);
    expect(r.newlyClaimed).toEqual([]);
  });

  it('claims every met objective in one pass and sums rewards', () => {
    // salesCount 3 meets obj_first_sale (goal 1) and obj_sales_3 (goal 3)
    const r = syncObjectives(metrics({ salesCount: 3 }), []);
    const ids = r.newlyClaimed.map((o) => o.id);
    expect(ids).toContain('obj_first_sale');
    expect(ids).toContain('obj_sales_3');
    expect(r.changed).toBe(true);
    expect(r.cashReward).toBeGreaterThan(0);
    expect(r.xpReward).toBeGreaterThan(0);
    const expectedCash = r.newlyClaimed.reduce((a, o) => a + o.rewardCash, 0);
    expect(r.cashReward).toBe(expectedCash);
  });

  it('never double-pays: a second pass over the same metrics is a no-op', () => {
    const first = syncObjectives(metrics({ salesCount: 3 }), []);
    expect(first.changed).toBe(true);
    const second = syncObjectives(metrics({ salesCount: 3 }), first.claimed);
    expect(second.changed).toBe(false);
    expect(second.cashReward).toBe(0);
    expect(second.xpReward).toBe(0);
  });

  it('stamps the current day on newly claimed objectives', () => {
    const r = syncObjectives(metrics({ salesCount: 1, dayNumber: 7 }), []);
    const claimed = r.claimed.find((c) => c.id === 'obj_first_sale');
    expect(claimed?.day).toBe(7);
  });
});

describe('objectives: normalizeClaimedObjectives', () => {
  it('returns [] for junk input', () => {
    expect(normalizeClaimedObjectives(null)).toEqual([]);
    expect(normalizeClaimedObjectives('nope')).toEqual([]);
    expect(normalizeClaimedObjectives([1, 'x', {}])).toEqual([]);
  });

  it('drops unknown ids and de-duplicates', () => {
    const out = normalizeClaimedObjectives([
      { id: 'obj_first_sale', day: 2 },
      { id: 'obj_first_sale', day: 3 },
      { id: 'does_not_exist', day: 1 },
      { id: 'obj_first_lot' },
    ]);
    expect(out).toEqual([
      { id: 'obj_first_sale', day: 2 },
      { id: 'obj_first_lot', day: 0 },
    ]);
  });
});
