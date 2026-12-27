import { beforeEach, describe, expect, it } from 'vitest';
import { buildSaveData, SCALE_ZONE, stateFromSaveData, useGameStore } from '../store';
import type { MillContract } from '../simulatorSystems';

describe('contract settlement recovery', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('does not pay a completed mill contract again after save/load and a repeated sale action', () => {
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
    expect(useGameStore.getState().sellScaleLoad()).toBe(true);

    const afterFirstSale = useGameStore.getState();
    expect(afterFirstSale.contracts[0].completed).toBe(true);
    expect(afterFirstSale.items.some((entry) => entry.id === item.id)).toBe(false);
    const cashAfterFirstSale = afterFirstSale.cash;

    const restored = stateFromSaveData(buildSaveData(afterFirstSale));
    useGameStore.setState({ ...restored, initialized: true });

    useGameStore.getState().sellScaleLoad();
    const afterRepeatedAction = useGameStore.getState();
    expect(afterRepeatedAction.cash).toBe(cashAfterFirstSale);
    expect(afterRepeatedAction.contracts[0].completed).toBe(true);
    expect(afterRepeatedAction.dailyStats.contractsCompleted).toBe(1);
  });
});
