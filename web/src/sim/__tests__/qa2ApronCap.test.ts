/**
 * QA2-3: bought deliveries honour the yard apron cap that walk-in drop-offs
 * always did, and are refused before any cash moves.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { YARD_ITEM_CAP, useGameStore } from '../store';
import { haulerRoutesForDay } from '../yardJobs';
import type { ScrapItemState } from '../saveSystem';

const s = () => useGameStore.getState();

function fillYard(n: number) {
  const items = Array.from({ length: n }, (_, i) => ({
    id: `fill_${i}`,
    grade: 'ferrous_steel',
    weightKg: 5,
    position: [i * 0.1, 0.16, 0] as [number, number, number],
    rotationY: 0,
    zone: 'yard',
    sortedBonus: false,
    owner: 'player',
    contaminationRate: 0,
    contaminationType: 'none',
  })) as unknown as ScrapItemState[];
  useGameStore.setState({ items, cash: 1e6 });
}

describe('QA2-3 apron cap on bought deliveries', () => {
  beforeEach(async () => {
    await s().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  });

  it('auction lot, hauler route, hot load accept and estate crate are refused on a full yard', () => {
    fillYard(YARD_ITEM_CAP);
    const cash0 = s().cash;
    expect(s().buyBulkLot()).toBe(false);
    const route = haulerRoutesForDay(s().dayNumber, s().reputation)[0];
    expect(s().runHaulerRoute(route.id)).toBe(false);
    expect(s().settleHotLoad('accept')).toBe(false);
    expect(s().buyEstateCrate()).toBe(false);
    expect(s().items.length).toBe(YARD_ITEM_CAP);
    expect(s().cash).toBe(cash0);
    // Turning the hot load away adds nothing, so it is still allowed.
    expect(s().settleHotLoad('reject')).toBe(true);
  });

  it('a yard under the cap still takes deliveries', () => {
    fillYard(YARD_ITEM_CAP - 1);
    const route = haulerRoutesForDay(s().dayNumber, s().reputation)[0];
    expect(s().runHaulerRoute(route.id)).toBe(true);
    expect(s().items.length).toBeGreaterThan(YARD_ITEM_CAP - 1);
  });
});
