import { beforeEach, describe, expect, it } from 'vitest';
import { computeDayCard, sanitizeDayCard } from '../dayCard';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { createSavePayload, validateSavePayload } from '../saveSystem';
import { translate } from '../../i18n/strings';

const LEDGER = {
  grossSales: 420,
  shiftBonusCash: 25,
  challengeCash: 10,
  scrapPurchases: 120,
  vehiclePurchases: 0,
  operatingExpenses: 30,
  capitalInvestments: 50,
  upkeepCharged: 20,
  crewWage: 15,
  loanPayment: 5,
};

describe('Closing the Gate Day Card (pure)', () => {
  it('income/costs/net re-derive exactly from the printed ledger rows', () => {
    const card = computeDayCard(LEDGER);
    expect(card.income).toBe(455);
    expect(card.costs).toBe(240);
    expect(card.net).toBe(215);
    expect(card.stamp).toBe('profit');
  });

  it('stamps loss / even / quiet truthfully', () => {
    expect(computeDayCard({ ...LEDGER, grossSales: 10, shiftBonusCash: 0, challengeCash: 0 }).stamp).toBe('loss');
    const even = computeDayCard({
      grossSales: 100, scrapPurchases: 60, vehiclePurchases: 0,
      operatingExpenses: 20, upkeepCharged: 20,
    });
    expect(even.net).toBe(0);
    expect(even.stamp).toBe('even');
    const quiet = computeDayCard({
      grossSales: 0, scrapPurchases: 0, vehiclePurchases: 0,
      operatingExpenses: 0, upkeepCharged: 0,
    });
    expect(quiet.stamp).toBe('quiet');
    expect(quiet.bestSale).toBeUndefined();
    expect(quiet.bestMachine).toBeUndefined();
  });

  it('best sale/machine come only from tracked counters; ties break on kg', () => {
    const card = computeDayCard({
      ...LEDGER,
      bestSalePayout: 187.5, bestSaleKg: 42.04, bestSaleCount: 3,
      stripperCycles: 2, stripperKg: 18,
      balerCycles: 3, balerKg: 90,
      crusherCycles: 3, crusherKg: 240,
      foundryCycles: 1, foundryKg: 30,
    });
    expect(card.bestSale).toEqual({ payout: 187.5, weightKg: 42, itemCount: 3 });
    expect(card.bestMachine).toEqual({ id: 'vehicle_crusher', cycles: 3, kg: 240 });
    // No counters tracked -> nothing invented.
    expect(computeDayCard(LEDGER).bestSale).toBeUndefined();
    expect(computeDayCard(LEDGER).bestMachine).toBeUndefined();
  });

  it('sanitizer drops malformed cards and re-derives a tampered stamp', () => {
    expect(sanitizeDayCard(null)).toBeUndefined();
    expect(sanitizeDayCard({ stamp: 'jackpot' })).toBeUndefined();
    const tampered = sanitizeDayCard({
      income: 10, costs: 90, net: -80, stamp: 'profit',
      bestSale: { payout: -5, weightKg: 1, itemCount: 1 },
      bestMachine: { id: 'rocket', cycles: 9, kg: 9 },
    });
    expect(tampered?.stamp).toBe('loss');
    expect(tampered?.bestSale).toBeUndefined();
    expect(tampered?.bestMachine).toBeUndefined();
  });

  it('EN/ES card strings exist', () => {
    expect(translate('en', 'eod.dayCardTitle')).toBe('CLOSING THE GATE');
    expect(translate('es', 'eod.dayCardTitle')).toBe('CERRANDO LA PUERTA');
    expect(translate('es', 'eod.stamp.profit')).toContain('GANANCIA');
    expect(translate('en', 'pause.dayCard', { day: 4 })).toContain('Day 4');
    expect(translate('es', 'pause.dayCard', { day: 4 })).toContain('día 4');
  });
});

describe('Closing the Gate Day Card (store + save)', () => {
  beforeEach(async () => {
    await useGameStore.getState().resetNewGame();
  });

  it('shift end stores a card whose net equals netProfit, reopening never re-pays', () => {
    useGameStore.setState((s) => ({
      cash: 1000,
      dailyStats: {
        ...s.dailyStats,
        grossSales: 420, scrapPurchases: 120, operatingExpenses: 30,
        kgSold: 54, itemsSoldCount: 6,
        bestSalePayout: 200, bestSaleKg: 25, bestSaleCount: 2,
        balerCycles: 2, balerKg: 80, stripperCycles: 1, stripperKg: 9,
      },
    }));
    useGameStore.getState().endCurrentShift();
    const mid = useGameStore.getState();
    const summary = mid.endOfDaySummary!;
    expect(summary.dayCard).toBeDefined();
    expect(summary.dayCard!.net).toBeCloseTo(summary.netProfit, 2);
    expect(summary.dayCard!.income - summary.dayCard!.costs).toBeCloseTo(summary.netProfit, 2);
    expect(summary.dayCard!.bestSale?.payout).toBe(200);
    expect(summary.dayCard!.bestMachine).toEqual({ id: 'hydraulic_baler', cycles: 2, kg: 80 });
    expect(summary.bottleneck).toBeDefined();

    // Close + reopen via the same path the pause-menu button uses, then
    // endCurrentShift again: same card, cash untouched (no double settle).
    const cashAfterBell = mid.cash;
    mid.setEndOfDayModalOpen(false);
    expect(useGameStore.getState().endOfDayModalOpen).toBe(false);
    useGameStore.getState().setEndOfDayModalOpen(true);
    expect(useGameStore.getState().endOfDayModalOpen).toBe(true);
    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().cash).toBe(cashAfterBell);
    expect(useGameStore.getState().endOfDaySummary!.dayCard!.net).toBe(summary.dayCard!.net);
  });

  it('card survives save round-trip; pre-feature summary loads without one', () => {
    useGameStore.setState((s) => ({
      cash: 500,
      dailyStats: { ...s.dailyStats, grossSales: 300, bestSalePayout: 300, bestSaleKg: 40, bestSaleCount: 4 },
    }));
    useGameStore.getState().endCurrentShift();
    const validated = validateSavePayload(
      createSavePayload(buildSaveData(useGameStore.getState()))
    );
    expect(validated).not.toBeNull();
    const loaded = stateFromSaveData(validated!.data);
    expect(loaded.endOfDaySummary?.dayCard?.bestSale?.payout).toBe(300);
    expect(loaded.endOfDaySummary?.dayCard?.net).toBeCloseTo(
      useGameStore.getState().endOfDaySummary!.netProfit, 2
    );

    const old = buildSaveData(useGameStore.getState()) as unknown as Record<string, unknown>;
    const oldSummary = { ...(old.endOfDaySummary as Record<string, unknown>) };
    delete oldSummary.dayCard;
    delete oldSummary.bottleneck;
    old.endOfDaySummary = oldSummary;
    const oldValidated = validateSavePayload(createSavePayload(old as never));
    expect(oldValidated).not.toBeNull();
    expect(stateFromSaveData(oldValidated!.data).endOfDaySummary?.dayCard).toBeUndefined();
  });

  it('mid-shift save from before tracking is flagged partial, fresh shift is not', () => {
    const data = buildSaveData(useGameStore.getState()) as unknown as Record<string, unknown>;
    const stats = { ...(data.dailyStats as Record<string, unknown>) };
    for (const k of Object.keys(stats)) {
      if (/^(bestSale|stripper|baler|crusher|foundry|dayCard)/.test(k)) delete stats[k];
    }
    stats.grossSales = 150;
    stats.itemsSoldCount = 3;
    data.dailyStats = stats;
    const validated = validateSavePayload(createSavePayload(data as never));
    expect(validated).not.toBeNull();
    const loaded = stateFromSaveData(validated!.data);
    expect(loaded.dailyStats!.dayCardPartial).toBe(1);
    expect(loaded.dailyStats!.bestSalePayout).toBe(0);

    // A save that already carries the counters keeps partial off.
    const fresh = validateSavePayload(
      createSavePayload(buildSaveData(useGameStore.getState()))
    );
    expect(stateFromSaveData(fresh!.data).dailyStats!.dayCardPartial).toBe(0);
  });
});
