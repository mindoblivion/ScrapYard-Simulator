import { describe, expect, it } from 'vitest';
import {
  UPGRADE_DEFS,
  balerSpeedMultiplier,
  contractProgress,
  createInitialProgression,
  emptyCounters,
  generateContracts,
  negotiationDiscount,
  stripperSpeedMultiplier,
  upgradeCost,
} from '../progression';
import { QUALITY_PRESETS, resolveQuality } from '../quality';
import { useGameStore } from '../store';

describe('Yard jobs & upgrades', () => {
  it('posts three distinct, deterministic jobs per cycle', () => {
    const a = generateContracts(3, 10);
    const b = generateContracts(3, 10);
    expect(a).toHaveLength(3);
    expect(a.map((c) => c.metric)).toEqual(b.map((c) => c.metric));
    expect(new Set(a.map((c) => c.metric)).size).toBe(3);
    expect(a.every((c) => c.target > 0 && c.rewardCash > 0)).toBe(true);
  });

  it('measures progress against the baseline captured when jobs were posted', () => {
    const contract = generateContracts(1, 10)[0];
    const baseline = { ...emptyCounters(), [contract.metric]: 4 };
    const current = { ...emptyCounters(), [contract.metric]: 4 + contract.target };
    expect(contractProgress(contract, current, baseline)).toBe(contract.target);
    expect(contractProgress(contract, baseline, baseline)).toBe(0);
  });

  it('scales upgrade cost and effect by level', () => {
    const def = UPGRADE_DEFS.find((d) => d.id === 'stripper')!;
    expect(upgradeCost(def, 0)).toBe(def.baseCost);
    expect(upgradeCost(def, 2)).toBe(def.baseCost + def.costStep * 2);
    expect(stripperSpeedMultiplier(0)).toBe(1);
    expect(balerSpeedMultiplier(1)).toBeGreaterThan(1);
    expect(negotiationDiscount(3)).toBeCloseTo(0.09);
  });

  it('starts a new yard with three unclaimed jobs', () => {
    const prog = createInitialProgression();
    expect(prog.contracts).toHaveLength(3);
    expect(prog.contracts.every((c) => !c.claimed)).toBe(true);
    expect(prog.upgrades).toEqual({ stripper: 0, baler: 0, negotiation: 0 });
  });

  it('buys an upgrade with cash and levels it up', () => {
    const def = UPGRADE_DEFS[0];
    const startCash = 1200;
    useGameStore.setState({ cash: startCash });
    useGameStore.getState().buyUpgrade(def.id);
    const after = useGameStore.getState();
    expect(after.progression.upgrades[def.id]).toBe(1);
    expect(after.cash).toBeCloseTo(startCash - upgradeCost(def, 0));
  });

  it('pays completed jobs and rolls the next set', () => {
    const base = createInitialProgression();
    const contracts = base.contracts.map((c) => ({
      ...c,
      metric: 'sales' as const,
      target: 1,
    }));
    useGameStore.setState({
      cash: 100,
      totalSalesCount: 0,
      progression: { ...base, contracts, baseline: emptyCounters() },
    });
    useGameStore.setState({ totalSalesCount: 3 });

    const first = contracts[0];
    useGameStore.getState().claimContract(first.id);
    let after = useGameStore.getState();
    expect(after.cash).toBeCloseTo(100 + first.rewardCash);
    expect(after.progression.contracts[0].claimed).toBe(true);

    useGameStore.getState().claimContract(contracts[1].id);
    useGameStore.getState().claimContract(contracts[2].id);
    after = useGameStore.getState();
    expect(after.progression.cycle).toBe(2);
    expect(after.progression.contracts.every((c) => !c.claimed)).toBe(true);
  });

  it('refuses an upgrade the yard cannot afford', () => {
    useGameStore.setState({ cash: 0 });
    useGameStore.getState().buyUpgrade('baler');
    const after = useGameStore.getState();
    expect(after.progression.upgrades.baler).toBe(0);
    expect(after.cash).toBe(0);
  });
});

describe('Graphics quality presets', () => {
  it('keeps low quality cheap and high quality sharp', () => {
    const low = resolveQuality('low', 60);
    const high = resolveQuality('high', 60);
    expect(low.postFx).toBe(false);
    expect(low.shadows).toBe(false);
    expect(high.postFx).toBe(true);
    expect(high.maxDpr).toBeGreaterThan(low.maxDpr);
    expect(high.shadowMapSize).toBeGreaterThan(low.shadowMapSize);
  });

  it('caps pixel ratio at 1 when the frame cap is 30', () => {
    expect(resolveQuality('high', 30).maxDpr).toBe(1);
    expect(QUALITY_PRESETS.medium.maxDpr).toBeLessThan(QUALITY_PRESETS.high.maxDpr);
  });
});
