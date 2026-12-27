import { describe, expect, it } from 'vitest';
import {
  MATERIAL_LIST,
  MATERIAL_REGISTRY,
  OWNER_TOUCH_SORT_MULT,
  SORT_BONUS_MULT,
  computeEffectiveItemResaleValue,
  type MetalGradeId,
} from '../materials';

// All market multipliers at 1 (same pattern as laneCBugFixes.test.ts), so
// values are pure base price x weight x sort multiplier.
const MULT = Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, 1])) as Record<
  MetalGradeId,
  number
>;

// copper_pipe can earn the sort bonus; stainless_steel cannot (no bin takes it).
// 10 kg of copper_pipe at $7.40/kg = $74.00, so the +15% / +25% values land
// on exact cents ($85.10 / $92.50) with no rounding slack.
const SORTABLE: MetalGradeId = 'copper_pipe';
const NON_SORTABLE: MetalGradeId = 'stainless_steel';
const WEIGHT_KG = 10;

describe("Owner's Touch sort bonus", () => {
  it('exports the printed multipliers', () => {
    expect(SORT_BONUS_MULT).toBe(1.15);
    expect(OWNER_TOUCH_SORT_MULT).toBe(1.25);
    expect(MATERIAL_REGISTRY[SORTABLE].canEarnSortBonus).toBe(true);
    expect(MATERIAL_REGISTRY[NON_SORTABLE].canEarnSortBonus).toBe(false);
  });

  it('crew/pass sorting pays +15%, owner-sorted pays +25%, exact ratios', () => {
    const base = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT);
    const sorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
    });
    const ownerSorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
      ownerSorted: true,
    });

    expect(base).toBe(74);
    expect(sorted).toBe(85.1);
    expect(ownerSorted).toBe(92.5);
    expect(sorted / base).toBeCloseTo(SORT_BONUS_MULT, 10);
    expect(ownerSorted / base).toBeCloseTo(OWNER_TOUCH_SORT_MULT, 10);
    // Owner's Touch replaces the sorted bonus, it does not stack on it.
    expect(ownerSorted).not.toBeCloseTo(base * SORT_BONUS_MULT * OWNER_TOUCH_SORT_MULT, 2);
  });

  it('ownerSorted without sortedBonus earns no bonus at all', () => {
    const base = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT);
    const ownerOnly = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      ownerSorted: true,
    });
    const ownerExplicitlyUnsorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: false,
      ownerSorted: true,
    });

    expect(ownerOnly).toBe(base);
    expect(ownerExplicitlyUnsorted).toBe(base);
  });

  it('contamination at or above 5% kills both bonuses', () => {
    for (const contaminationRate of [0.05, 0.1, 0.5]) {
      const contaminatedBase = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
        contaminationRate,
      });
      const sorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
        sortedBonus: true,
        contaminationRate,
      });
      const ownerSorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
        sortedBonus: true,
        ownerSorted: true,
        contaminationRate,
      });

      expect(sorted).toBe(contaminatedBase);
      expect(ownerSorted).toBe(contaminatedBase);
    }
  });

  it('contamination just below 5% still earns the Owner’s Touch upgrade', () => {
    const sorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
      contaminationRate: 0.049,
    });
    const ownerSorted = computeEffectiveItemResaleValue(SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
      ownerSorted: true,
      contaminationRate: 0.049,
    });

    expect(ownerSorted).toBeGreaterThan(sorted);
  });

  it('a grade that cannot earn the sort bonus gets neither bonus', () => {
    const base = computeEffectiveItemResaleValue(NON_SORTABLE, WEIGHT_KG, MULT);
    const sorted = computeEffectiveItemResaleValue(NON_SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
    });
    const ownerSorted = computeEffectiveItemResaleValue(NON_SORTABLE, WEIGHT_KG, MULT, {
      sortedBonus: true,
      ownerSorted: true,
    });

    expect(base).toBe(9.5);
    expect(sorted).toBe(base);
    expect(ownerSorted).toBe(base);
  });
});
