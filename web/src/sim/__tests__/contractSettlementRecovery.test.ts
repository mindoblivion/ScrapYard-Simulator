import { beforeEach, describe, expect, it } from 'vitest';
import { buildSaveData, SCALE_ZONE, stateFromSaveData, useGameStore } from '../store';
import type { MillContract } from '../simulatorSystems';

describe('contract settlement recovery diagnostics', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('isolates any cash change around a repeated sale after contract save/load', async () => {
    const contract: MillContract = {
      id: 'ctr_reload_once',
      buyerName: 'Test Mill',
      title: 'Copper Pipe Quota',
      targetGrade: 'copper_pipe',
      targetKg: 8,
      deliveredKg: 0,
      bonusPct: 25,
      repReward: 10,
      daysLeft: 3,
      completed: false,
    };
    const item = {
      id: 'cu_reload_once',
      grade: 'copper_pipe' as const,
      weightKg: 10,
      position: [SCALE_ZONE.center[0], 0.25, SCALE_ZONE.center[2]] as [number, number, number],
      rotationY: 0,
      zone: 'scale' as const,
      sortedBonus: false,
    };

    useGameStore.setState({ cash: 500, contracts: [contract], items: [item] });
    useGameStore.getState().sellScaleLoad();

    const afterFirstSale = useGameStore.getState();
    expect(afterFirstSale.contracts[0]?.completed).toBe(true);
    expect(afterFirstSale.items.filter((entry) => entry.zone === 'scale')).toHaveLength(0);
    const cashAfterFirstSale = afterFirstSale.cash;
    const salesAfterFirstSale = afterFirstSale.totalSalesCount;
    const contractsCompletedAfterFirstSale = afterFirstSale.dailyStats.contractsCompleted;

    const restored = stateFromSaveData(buildSaveData(afterFirstSale));
    expect(restored.cash).toBe(cashAfterFirstSale);
    expect(restored.contracts?.[0]?.completed).toBe(true);
    expect(restored.dailyStats?.contractsCompleted).toBe(contractsCompletedAfterFirstSale);
    expect(restored.totalSalesCount).toBe(salesAfterFirstSale);
    expect(restored.items?.filter((entry) => entry.zone === 'scale')).toHaveLength(0);

    useGameStore.setState({ ...restored, initialized: true });
    const cashImmediatelyBeforeRepeat = useGameStore.getState().cash;
    useGameStore.getState().sellScaleLoad();
    const immediatelyAfterRepeat = useGameStore.getState();
    expect(immediatelyAfterRepeat.cash).toBe(cashImmediatelyBeforeRepeat);
    expect(immediatelyAfterRepeat.contracts[0]?.completed).toBe(true);
    expect(immediatelyAfterRepeat.dailyStats.contractsCompleted).toBe(contractsCompletedAfterFirstSale);
    expect(immediatelyAfterRepeat.totalSalesCount).toBe(salesAfterFirstSale);

    // Also observe the autosave debounce window: a delayed callback must not
    // apply a second contract reward after the repeated empty-deck action.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(useGameStore.getState().cash).toBe(cashImmediatelyBeforeRepeat);
  });
});
