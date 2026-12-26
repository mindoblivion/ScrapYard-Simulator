import { beforeEach, describe, expect, it } from 'vitest';
import {
  normalizeYardName,
  yardDisplayName,
  yardSignLines,
  YARD_NAME_MAX,
} from '../yardIdentity';
import {
  computeShiftBottleneck,
  sanitizeShiftBottleneck,
} from '../shiftBottleneck';
import { sellerThoughtKind } from '../sellerThoughts';
import {
  installedUpgradeVisualLabel,
  nextUpgradeVisualLabel,
  upgradeVisualTier,
  visibleUpgradeVisualCount,
  UPGRADE_VISUAL_LABELS,
} from '../upgradeVisuals';
import { UPGRADE_SPECS, getUpgradeCost } from '../simulatorSystems';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { createSavePayload, validateSavePayload } from '../saveSystem';

describe('Name Your Yard', () => {
  it('normalizes typed and hostile names the same way', () => {
    expect(normalizeYardName('  Walter   Scrap Co. ')).toBe('Walter Scrap Co.');
    expect(normalizeYardName('Chatarra Ñoño & Hijos')).toBe('Chatarra Ñoño & Hijos');
    expect(normalizeYardName('<script>alert(1)</script>')).toBe('script alert 1 script');
    expect(normalizeYardName('12345')).toBe('');
    expect(normalizeYardName(null)).toBe('');
    expect(normalizeYardName({})).toBe('');
    expect(normalizeYardName('A'.repeat(60)).length).toBe(YARD_NAME_MAX);
  });

  it('sign lines show name over earned rank, unnamed falls back plainly', () => {
    expect(yardSignLines('Walter Scrap', 'County Scrap Co.')).toEqual({
      title: 'WALTER SCRAP',
      subtitle: 'COUNTY SCRAP CO.',
    });
    expect(yardDisplayName('')).toBe('Scrap Yard');
    expect(yardSignLines('', '')).toEqual({ title: 'SCRAP YARD', subtitle: '' });
  });
});

describe('Shift Bottleneck readout', () => {
  const item = (zone: string, weightKg: number, owner = 'player') => ({
    zone,
    weightKg,
    owner,
  });

  it('diagnoses each choke from tracked numbers only', () => {
    const base = { itemsSoldCount: 0, scrapPurchases: 0, vehiclePurchases: 0 };
    expect(computeShiftBottleneck({ ...base, kgSold: 0, items: [] }).kind).toBe('quiet');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 0, scrapPurchases: 80, items: [item('yard', 40)] })
        .kind
    ).toBe('bought_not_sold');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 20, items: [item('scale', 30)] }).kind
    ).toBe('scale_unsold');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 20, items: [item('bale_storage', 60)] }).kind
    ).toBe('finished_pileup');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 20, items: [item('bin', 60)] }).kind
    ).toBe('sorted_pileup');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 20, items: [item('yard', 90)] }).kind
    ).toBe('loose_pileup');
    expect(
      computeShiftBottleneck({ ...base, kgSold: 120, items: [item('yard', 10)] }).kind
    ).toBe('kept_up');
  });

  it('pile-up excludes the seller gate lot and rate uses the 4-min shift', () => {
    const r = computeShiftBottleneck({
      kgSold: 80,
      itemsSoldCount: 9,
      scrapPurchases: 50,
      vehiclePurchases: 0,
      items: [item('yard', 10), item('receiving', 45, 'customer_offer')],
    });
    expect(r.pileupKg).toBe(10);
    expect(r.stages.gateWaiting).toBe(45);
    expect(r.kgPerShiftMinute).toBe(20);
  });

  it('sanitizer drops junk, clamps numbers', () => {
    expect(sanitizeShiftBottleneck(null)).toBeUndefined();
    expect(sanitizeShiftBottleneck({ kind: 'nope' })).toBeUndefined();
    const ok = sanitizeShiftBottleneck({
      kind: 'kept_up',
      kgSold: -5,
      stages: { loose: 12.34 },
    });
    expect(ok?.kgSold).toBe(0);
    expect(ok?.stages.loose).toBe(12.3);
  });
});

describe('Seller thoughts at the gate', () => {
  const base = { loyalty: 50, visitCount: 0 };
  it('history and loyalty outrank personality and weather', () => {
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', visitCount: 3, lastOutcome: 'rejected' })
    ).toBe('turned_away_last');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', visitCount: 4, loyalty: 20 })
    ).toBe('burned');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', visitCount: 9, loyalty: 92 })
    ).toBe('trusted');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', visitCount: 5, loyalty: 70 })
    ).toBe('loyal');
  });
  it('personality, yard fullness, weather, first visit', () => {
    expect(sellerThoughtKind({ ...base, personality: 'urgent_seller' })).toBe('urgent');
    expect(sellerThoughtKind({ ...base, personality: 'unreliable_seller' })).toBe('shady');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', yardPieceCount: 30 })
    ).toBe('yard_full');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', weatherKind: 'rain' })
    ).toBe('rain');
    expect(sellerThoughtKind({ ...base, personality: 'bargain_hunter' })).toBe('bargain_hunter');
    expect(sellerThoughtKind({ ...base, personality: 'commercial_supplier' })).toBe('contractor');
    expect(sellerThoughtKind({ ...base, personality: 'regular' })).toBe('first_visit');
    expect(
      sellerThoughtKind({ ...base, personality: 'regular', visitCount: 2 })
    ).toBe('fair_prices');
  });
});

describe('Visible equipment upgrades', () => {
  it('every printed track has a rusty-to-industrial visual per level', () => {
    for (const spec of UPGRADE_SPECS) {
      expect(UPGRADE_VISUAL_LABELS[spec.id]).toHaveLength(spec.maxLevel);
      for (let lv = 0; lv < spec.maxLevel; lv += 1) {
        expect(nextUpgradeVisualLabel(spec.id, lv)).toBeTruthy();
        // Printed cost stays the existing truthful cost function.
        expect(getUpgradeCost(spec, lv)).toBe(spec.baseCost + lv * spec.costStep);
      }
      expect(nextUpgradeVisualLabel(spec.id, spec.maxLevel)).toBeNull();
      expect(installedUpgradeVisualLabel(spec.id, 0)).toBeNull();
      expect(installedUpgradeVisualLabel(spec.id, 3)).toBe(
        UPGRADE_VISUAL_LABELS[spec.id][2]
      );
    }
  });
  it('tiers clamp corrupt levels and count stays mobile-small', () => {
    expect(upgradeVisualTier(-2)).toBe(0);
    expect(upgradeVisualTier(99)).toBe(3);
    expect(upgradeVisualTier('x')).toBe(0);
    expect(
      visibleUpgradeVisualCount({
        stripper_motor: 3,
        baler_hydraulics: 3,
        dismantle_impact: 3,
        forklift_turbo: 3,
        foundry_coils: 3,
        yard_marketing: 3,
      })
    ).toBe(18);
  });
});

describe('Wave A store + save integration', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('yard name round-trips add-only; old saves load unnamed', () => {
    useGameStore.getState().setYardName('  Walter   Scrap Co. ');
    expect(useGameStore.getState().yardName).toBe('Walter Scrap Co.');
    const validated = validateSavePayload(
      createSavePayload(buildSaveData(useGameStore.getState()))
    );
    expect(validated).not.toBeNull();
    expect(stateFromSaveData(validated!.data).yardName).toBe('Walter Scrap Co.');

    const old = buildSaveData(useGameStore.getState());
    delete old.yardName;
    const oldValidated = validateSavePayload(createSavePayload(old));
    expect(oldValidated).not.toBeNull();
    expect(stateFromSaveData(oldValidated!.data).yardName).toBe('');

    const hostile = { ...buildSaveData(useGameStore.getState()), yardName: '<b>X</b>' };
    const hostileValidated = validateSavePayload(createSavePayload(hostile));
    expect(stateFromSaveData(hostileValidated!.data).yardName).toBe('b X b');
  });

  it('end of shift stores bottleneck + yard name, surviving reload sanitize', () => {
    useGameStore.getState().setYardName('Walter Scrap');
    useGameStore.setState((s) => ({
      dailyStats: { ...s.dailyStats, kgSold: 40, itemsSoldCount: 5, grossSales: 200 },
      items: [
        {
          id: 'wave-a-bale',
          grade: 'aluminum_bale' as const,
          weightKg: 60,
          position: [0, 0.2, 0] as [number, number, number],
          rotationY: 0,
          zone: 'bale_storage' as const,
          sortedBonus: false,
          owner: 'player' as const,
        },
      ],
    }));
    useGameStore.getState().endCurrentShift();
    const summary = useGameStore.getState().endOfDaySummary;
    expect(summary?.yardName).toBe('Walter Scrap');
    expect(summary?.bottleneck?.kind).toBe('finished_pileup');
    expect(summary?.bottleneck?.kgPerShiftMinute).toBe(10);

    const validated = validateSavePayload(
      createSavePayload(buildSaveData(useGameStore.getState()))
    );
    const loaded = stateFromSaveData(validated!.data);
    expect(loaded.endOfDaySummary?.bottleneck?.kind).toBe('finished_pileup');
    expect(loaded.endOfDaySummary?.yardName).toBe('Walter Scrap');
  });

  it('buying an upgrade level is what the visual tier reads', () => {
    useGameStore.setState({ cash: 5000 });
    expect(useGameStore.getState().purchaseUpgrade('baler_hydraulics')).toBe(true);
    expect(upgradeVisualTier(useGameStore.getState().upgrades.baler_hydraulics)).toBe(1);
    expect(installedUpgradeVisualLabel('baler_hydraulics', 1)).toContain('hydraulic');
  });
});
