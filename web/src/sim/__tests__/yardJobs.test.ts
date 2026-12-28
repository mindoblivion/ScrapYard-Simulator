import { describe, expect, it } from 'vitest';
import {
  createInitialYardJobs,
  haulerRoutesForDay,
  hotLoadForDay,
  normalizeYardJobs,
  scaleTicketForDay,
} from '../yardJobs';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';

describe('Gate & Scale daily jobs', () => {
  it('offers are deterministic per day (reload cannot reroll)', () => {
    for (const day of [1, 2, 7, 30, 365]) {
      expect(hotLoadForDay(day, 50)).toEqual(hotLoadForDay(day, 50));
      expect(haulerRoutesForDay(day, 50)).toEqual(haulerRoutesForDay(day, 50));
      expect(scaleTicketForDay(day, 50)).toEqual(scaleTicketForDay(day, 50));
    }
  });

  it('hot-load payoff table matches the printed rules', () => {
    for (let day = 1; day <= 60; day++) {
      const o = hotLoadForDay(day, 10);
      expect(o.payoffs.accept.clean.cash).toBe(-o.ask);
      expect(o.payoffs.reject.clean).toEqual({ cash: 0, rep: -2, xp: 10 });
      expect(o.payoffs.reject.iron_core.rep).toBe(4);
      expect(o.payoffs.quarantine.oily.cash).toBe(-Math.round(o.ask * 0.12));
      expect(o.payoffs.accept.oily.cash).toBe(-o.ask - Math.round(o.ask * 0.45));
      expect(o.pieces).toHaveLength(4);
      if (o.truth === 'clean') expect(o.pieces.every((p) => p.contaminationRate === 0)).toBe(true);
      if (o.truth !== 'clean') expect(o.pieces.every((p) => p.contaminationRate > 0)).toBe(true);
    }
  });

  it('scale ticket arithmetic is exact and answer matches diff sign', () => {
    for (let day = 1; day <= 90; day++) {
      const t = scaleTicketForDay(day, 10);
      expect(t.grossKg - t.tareKg).toBe(t.trueNetKg);
      expect(t.paid).toBe(Math.round(t.ticketNetKg * t.pricePerKg));
      expect(t.diff).toBe(t.paid - Math.round(t.trueNetKg * t.pricePerKg));
      if (t.answer === 'correct') expect(t.diff).toBe(0);
      if (t.answer === 'shorted') { expect(t.diff).toBeLessThan(0); expect(t.reward).toBe(-t.diff); }
      if (t.answer === 'overpaid') expect(t.diff).toBeGreaterThan(0);
    }
  });

  it('routes print exact sealed loads with positive fuel/resale', () => {
    const routes = haulerRoutesForDay(3, 10);
    expect(routes.map((r) => r.id)).toEqual(['farm', 'mill', 'county']);
    for (const r of routes) {
      expect(r.fuel).toBeGreaterThan(0);
      expect(r.estResale).toBeGreaterThan(0);
      expect(r.totalKg).toBe(Math.round(r.pieces.reduce((s, p) => s + p.weightKg, 0)));
    }
  });

  it('normalize repairs corrupt/absent saves (save-compat)', () => {
    expect(normalizeYardJobs(undefined)).toEqual(createInitialYardJobs());
    expect(normalizeYardJobs({ hotTestsRun: ['magnet', 'bogus', 'magnet'], hotSettledDay: -5, totals: { auditsWon: 'x' } }))
      .toEqual({ ...createInitialYardJobs(), hotTestsRun: ['magnet'] });
  });

  it('store settles each system once per day and pays printed amounts', () => {
    const day = 5;
    useGameStore.setState({ cash: 5000, reputation: 50, xp: 0, dayNumber: day, items: [], yardJobs: createInitialYardJobs(), difficulty: 'standard' });
    const s = () => useGameStore.getState();
    expect(s().runHotTest('magnet')).toBe(true);
    expect(s().runHotTest('magnet')).toBe(false); // once per test per day
    const cashBefore = s().cash;
    expect(s().settleHotLoad('reject')).toBe(true);
    expect(s().cash).toBe(cashBefore); // reject is free
    expect(s().settleHotLoad('accept')).toBe(false); // once per day

    const route = haulerRoutesForDay(day, s().reputation)[0];
    const cash2 = s().cash;
    expect(s().runHaulerRoute(route.id)).toBe(true);
    expect(s().cash).toBe(cash2 - route.fuel);
    expect(s().items).toHaveLength(route.pieces.length);
    expect(s().runHaulerRoute('mill')).toBe(false);

    const ticket = scaleTicketForDay(day, s().reputation);
    const cash3 = s().cash;
    expect(s().callScaleAudit(ticket.answer)).toBe(true);
    expect(s().cash).toBe(cash3 + ticket.reward); // standard difficulty = printed
    expect(s().callScaleAudit(ticket.answer)).toBe(false);
    expect(s().yardJobs.totals).toMatchObject({ routesRun: 1, auditsWon: 1 });
  });


  it('persists daily settlement markers across save/load and prevents duplicate rewards', () => {
    const day = 12;
    useGameStore.setState({
      cash: 5000,
      reputation: 50,
      xp: 0,
      dayNumber: day,
      items: [],
      yardJobs: createInitialYardJobs(),
      difficulty: 'standard',
    });
    const s = () => useGameStore.getState();

    expect(s().runHotTest('magnet')).toBe(true);
    expect(s().settleHotLoad('reject')).toBe(true);
    const route = haulerRoutesForDay(day, s().reputation)[0];
    expect(s().runHaulerRoute(route.id)).toBe(true);
    const ticket = scaleTicketForDay(day, s().reputation);
    expect(s().callScaleAudit(ticket.answer)).toBe(true);

    const settled = s();
    const cashAfterSettlement = settled.cash;
    const savedJobs = settled.yardJobs;
    const restored = stateFromSaveData(buildSaveData(settled));
    expect(restored.yardJobs).toEqual(savedJobs);
    useGameStore.setState({ ...restored, initialized: true });

    expect(s().cash).toBe(cashAfterSettlement);
    expect(s().runHotTest('magnet')).toBe(false);
    expect(s().settleHotLoad('reject')).toBe(false);
    expect(s().runHaulerRoute(route.id)).toBe(false);
    expect(s().callScaleAudit(ticket.answer)).toBe(false);
    expect(s().cash).toBe(cashAfterSettlement);
    expect(s().yardJobs).toEqual(savedJobs);
  });

});
