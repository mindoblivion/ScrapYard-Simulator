import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_COMPLETE_NEXT,
  OBJECTIVES,
  getGoalBanner,
  getNextObjective,
  syncObjectives,
} from '../objectives';
import type { ProgressMetrics } from '../progression';
import { computeShiftChecklist } from '../simulatorSystems';
import { HOW_TO_PLAY } from '../helpContent';
import {
  BASE_START_CASH,
  LEGACY_SALE_PCT_PER_LEVEL,
  LEGACY_START_CASH_PER_LEVEL,
  PRESTIGE_BASE_STARS,
  PRESTIGE_STARS_STEP,
} from '../prestige';

function metrics(over: Partial<ProgressMetrics> = {}): ProgressMetrics {
  return {
    kgSold: 0, salesCount: 0, copperKgSold: 0, aluminumKgSold: 0, ferrousKgSold: 0,
    wireStrippedKg: 0, balesMade: 0, shellsCrushed: 0, foundryBatches: 0,
    lotsBought: 0, carsBought: 0, partsPulled: 0, millContractsDone: 0,
    dailyJobsDone: 0, dayNumber: 1, cash: 0, careerLevel: 1, upgradeLevels: 0,
    ...over,
  };
}
const guideBase = {
  totalSalesCount: 0, items: [], purchaseHistoryCount: 0, wireStripperStrippedKg: 0,
  hydraulicBalerTotalBales: 0, vehicleHistoryCount: 0, foundryIngotsProduced: 0,
};
function bannerFromGuide(guideFlags: string[], claimedIds: string[] = [], m = metrics()) {
  const steps = computeShiftChecklist({ ...guideBase, guideFlags });
  const i = steps.findIndex((s) => !s.done);
  return getGoalBanner({
    metrics: m, claimedIds,
    guideStep: i >= 0 ? steps[i] : null,
    guideThenLabel: i >= 0 ? steps[i + 1]?.label ?? null : null,
  });
}

describe('goal banner: one clear direction', () => {
  it('fresh yard: first-shift aim is walking, next step says how, then is grabbing', () => {
    const b = bannerFromGuide([]);
    expect(b.phase).toBe('first-shift');
    expect(b.aim).toMatch(/Walk/);
    expect(b.nextStepTouch).toMatch(/left stick/);
    expect(b.nextStepKeys).toMatch(/W A S D/);
    expect(b.thenTitle).toMatch(/Pick up/);
  });

  it('advances through the first-shift walkthrough step by step', () => {
    expect(bannerFromGuide(['moved']).aim).toMatch(/Pick up/);
    expect(bannerFromGuide(['moved', 'grabbed']).aim).toMatch(/Sort/);
    // Selling proves the basics, so the banner jumps to the next teaching step.
    const steps = computeShiftChecklist({ ...guideBase, totalSalesCount: 1, guideFlags: [] });
    const active = steps.find((s) => !s.done);
    const b = getGoalBanner({ metrics: metrics({ salesCount: 1 }), claimedIds: ['obj_first_sale'], guideStep: active ?? null });
    expect(b.phase).toBe('first-shift');
    expect(b.aim).toBe(active?.label);
  });

  it('guide finished: campaign aim + plain next step + then', () => {
    const b = getGoalBanner({ metrics: metrics(), claimedIds: [], guideStep: null });
    expect(b.phase).toBe('campaign');
    expect(b.aim).toBe(OBJECTIVES[0].title);
    expect(b.nextStepTouch).toBe(OBJECTIVES[0].description);
    expect(b.thenTitle).toBe(OBJECTIVES[1].title);
  });

  it('objective chain progression: claiming moves aim and then forward in order', () => {
    const claimed: string[] = [];
    for (let i = 0; i < OBJECTIVES.length; i += 1) {
      const b = getGoalBanner({ metrics: metrics(), claimedIds: claimed, guideStep: null });
      expect(b.aim).toBe(OBJECTIVES[i].title);
      expect(b.thenTitle).toBe(OBJECTIVES[i + 1]?.title ?? null);
      expect(b.nextStepTouch.length).toBeGreaterThan(10);
      claimed.push(OBJECTIVES[i].id);
    }
    expect(getNextObjective(metrics(), claimed)).toBeNull();
  });

  it('sync-driven progression: meeting goals banks them and the banner follows', () => {
    const r = syncObjectives(metrics({ salesCount: 1, kgSold: 40 }), []);
    const b = getGoalBanner({
      metrics: metrics({ salesCount: 1, kgSold: 40 }),
      claimedIds: r.claimed.map((c) => c.id), guideStep: null,
    });
    expect(b.aim).toBe('Buy your first customer lot');
    expect(b.thenTitle).toBe('Complete 3 scale sales');
  });

  it('campaign complete: aim becomes the Legacy chase, never blank', () => {
    const b = getGoalBanner({
      metrics: metrics(), claimedIds: OBJECTIVES.map((o) => o.id), guideStep: null,
    });
    expect(b.phase).toBe('complete');
    expect(b.aim).toBe('Campaign complete');
    expect(b.nextStepTouch).toBe(CAMPAIGN_COMPLETE_NEXT);
    expect(b.nextStepTouch).toMatch(/Legacy/);
    expect(b.thenTitle).toBeNull();
  });

  it('every objective carries a plain next step (its description)', () => {
    for (const o of OBJECTIVES) expect(o.description.length, o.id).toBeGreaterThan(15);
  });
});

describe('how to play: plain language, true numbers', () => {
  const all = HOW_TO_PLAY.flatMap((s) => [s.title, ...s.lines]).join('\n');
  it('covers aim, loop, first shift, growing and legacy', () => {
    expect(HOW_TO_PLAY.map((s) => s.id)).toEqual(['aim', 'loop', 'first-shift', 'growing', 'legacy']);
    for (const sec of HOW_TO_PLAY) expect(sec.lines.length).toBeGreaterThanOrEqual(3);
  });
  it('printed numbers match the real rules', () => {
    expect(all).toContain(`${OBJECTIVES.length} campaign goals`);
    expect(all).toContain(`${computeShiftChecklist(guideBase).length} short steps`);
    expect(all).toContain(`${PRESTIGE_BASE_STARS} shift stars`);
    expect(all).toContain(`+${LEGACY_SALE_PCT_PER_LEVEL}%`);
    expect(all).toContain(`$${LEGACY_START_CASH_PER_LEVEL} extra`);
    expect(all).toContain(`$${BASE_START_CASH.toLocaleString('en-US')}`);
    expect(all).toContain(`${PRESTIGE_STARS_STEP} more stars`);
  });
  it('says plainly there is no losing and prestige is optional', () => {
    expect(all).toMatch(/no losing/);
    expect(all).toMatch(/always optional/);
  });
});
