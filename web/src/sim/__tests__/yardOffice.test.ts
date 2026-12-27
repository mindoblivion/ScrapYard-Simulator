import { describe, expect, it } from 'vitest';
import {
  YARD_EXPANSIONS,
  expansionTotals,
  nextExpansion,
} from '../yardExpansion';
import {
  CREW_DAILY_WAGE,
  CREW_SORT_INTERVAL_MULT,
  createInitialCrew,
  crewShiftWage,
  crewSortInterval,
  normalizeCrew,
} from '../yardCrew';
import {
  LOAN_MAX,
  applyLoanPayment,
  bulkLotForDay,
  createLoan,
  loanPaymentDue,
  maintenanceContractCost,
  normalizeLoan,
} from '../yardOffice';
import { SPECIALIZATIONS, specializationDef, specializationEffects } from '../specializations';
import {
  WEATHER_DEFS,
  applyWeatherToMarket,
  normalizeWeather,
  weatherDef,
  weatherForDay,
} from '../weather';
import { applyShiftStars, createInitialYardRank, shiftStars } from '../yardRank';
import { MATERIAL_LIST, type MetalGradeId } from '../materials';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';

const BASE_MULTIPLIERS = Object.fromEntries(
  MATERIAL_LIST.map((m) => [m.id, 1])
) as Record<MetalGradeId, number>;

describe('yard expansions', () => {
  it('unlocks one expansion per rank above Backlot', () => {
    expect(expansionTotals(0).stage).toBe(0);
    expect(expansionTotals(2).stage).toBe(0);
    expect(expansionTotals(3).stage).toBe(1);
    expect(expansionTotals(60).stage).toBe(YARD_EXPANSIONS.length);
    expect(expansionTotals(999).props).toEqual(YARD_EXPANSIONS.map((e) => e.prop));
  });

  it('effects accumulate and the next goal is the first locked expansion', () => {
    const t = expansionTotals(60);
    expect(t.scalePct).toBe(15);
    expect(t.contractPct).toBe(20);
    expect(t.autoSortPct).toBe(25);
    expect(nextExpansion(0)?.prop).toBe('paved_apron');
    expect(nextExpansion(3)?.prop).toBe('bin_rack');
    expect(nextExpansion(60)).toBeNull();
  });

  it('never returns negative effects for junk input', () => {
    expect(expansionTotals(Number.NaN).stage).toBe(0);
    expect(expansionTotals(-5).stage).toBe(0);
  });
});

describe('yard crew', () => {
  it('charges a wage only while hired', () => {
    expect(crewShiftWage(createInitialCrew())).toBe(0);
    expect(crewShiftWage({ hired: true, hiredDay: 2 })).toBe(CREW_DAILY_WAGE);
  });

  it('runs the conveyor slower than the paid pass', () => {
    expect(crewSortInterval(4, createInitialCrew())).toBe(4);
    expect(crewSortInterval(4, { hired: true, hiredDay: 1 })).toBe(4 * CREW_SORT_INTERVAL_MULT);
  });

  it('normalises a saved crew record', () => {
    expect(normalizeCrew(null)).toEqual(createInitialCrew());
    expect(normalizeCrew({ hired: true, hiredDay: 3.7 })).toEqual({ hired: true, hiredDay: 3, hands: [{ id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: 3 }] });
    expect(normalizeCrew({ hired: 'yes' })).toEqual({ hired: false, hiredDay: null, hands: [] });
  });
});

describe('yard office finance', () => {
  it('creates a loan only within the allowed range, with flat interest', () => {
    expect(createLoan(500)).toBeNull();
    expect(createLoan(LOAN_MAX + 1)).toBeNull();
    const loan = createLoan(1000)!;
    expect(loan.principal).toBe(1000);
    expect(loan.owed).toBe(1120);
    expect(loan.paymentPerShift).toBe(115); // ceil(112/5)*5
  });

  it('pays down each shift and clears at zero', () => {
    let loan = createLoan(1000);
    const due = loanPaymentDue(loan);
    expect(due).toBe(115);
    for (let i = 0; i < 20 && loan; i += 1) loan = applyLoanPayment(loan);
    expect(loan).toBeNull();
  });

  it('normalises junk loans away', () => {
    expect(normalizeLoan(null)).toBeNull();
    expect(normalizeLoan({ owed: 0 })).toBeNull();
    expect(normalizeLoan({ principal: 1000, owed: 500, paymentPerShift: 50 })).toEqual({
      principal: 1000,
      owed: 500,
      paymentPerShift: 50,
    });
  });

  it('prices maintenance per missing condition point with a floor', () => {
    expect(maintenanceContractCost([100, 100, 100, 100])).toBe(0);
    expect(maintenanceContractCost([99, 100, 100, 100])).toBe(40);
    expect(maintenanceContractCost([60, 80, 100, 100])).toBe(4 * 60);
  });
});

describe('bulk auction lot', () => {
  it('is deterministic for a day and always a discount', () => {
    const a = bulkLotForDay(4, 10);
    const b = bulkLotForDay(4, 10);
    expect(a).toEqual(b);
    expect(a.price).toBeLessThan(a.estimatedResale);
    expect(a.pieces.length).toBeGreaterThanOrEqual(5);
    expect(a.dirtyPieces).toBe(1);
    expect(a.pieces.filter((p) => p.contaminationRate > 0).length).toBe(1);
  });

  it('only offers grades unlocked by that day', () => {
    const early = bulkLotForDay(1, 10);
    const grades = new Set(early.pieces.map((p) => p.grade));
    expect(grades.has('stainless_steel')).toBe(false);
    expect(grades.has('copper_radiator')).toBe(false);
  });

  it('draws bigger lots for a higher reputation', () => {
    const small = bulkLotForDay(6, 0).pieces.length;
    const big = bulkLotForDay(6, 40).pieces.length;
    expect(big).toBeGreaterThanOrEqual(small);
  });
});

describe('machine specialisations', () => {
  it('offers exactly three exclusive lines with real effects', () => {
    expect(SPECIALIZATIONS).toHaveLength(3);
    expect(new Set(SPECIALIZATIONS.map((s) => s.requiresUpgrade)).size).toBe(3);
    const wire = specializationEffects('wire_es_scrap');
    expect(wire.stripSpeedPct).toBeGreaterThan(0);
    expect(wire.stripYieldPct).toBeGreaterThan(0);
    expect(specializationEffects('foundry_works').ingotYieldPct).toBeGreaterThan(0);
    expect(specializationEffects('auto_salvage').dismantleSpeedPct).toBeGreaterThan(0);
  });

  it('returns no effects for none or an unknown id', () => {
    expect(specializationDef('nope')).toBeNull();
    expect(specializationEffects(null)).toEqual({
      stripSpeedPct: 0,
      stripYieldPct: 0,
      dismantleSpeedPct: 0,
      heatPct: 0,
      ingotYieldPct: 0,
    });
  });
});

describe('weather', () => {
  it('is deterministic per day and re-rolls a missing forecast', () => {
    expect(weatherForDay(7)).toEqual(weatherForDay(7));
    const normalized = normalizeWeather(null, 7);
    expect(normalized).toEqual(weatherForDay(7));
    expect(normalizeWeather({ kind: 'rain' }, 3)).toEqual({ day: 3, kind: 'rain' });
    expect(normalizeWeather({ kind: 'lava' }, 3)).toEqual(weatherForDay(3));
  });

  it('moves only the ferrous bid and stays inside the save clamp', () => {
    const base = { ...BASE_MULTIPLIERS };
    const rain = applyWeatherToMarket(base, { day: 1, kind: 'rain' });
    expect(rain.ferrous_steel).toBeLessThan(base.ferrous_steel);
    expect(rain.copper_pipe).toBe(base.copper_pipe);
    const capped = applyWeatherToMarket(
      { ...base, ferrous_steel: 1.48 } as Record<MetalGradeId, number>,
      { day: 1, kind: 'clear' }
    );
    expect(capped.ferrous_steel).toBeLessThanOrEqual(1.48);
  });

  it('gives each kind a distinct scene/heat profile', () => {
    expect(WEATHER_DEFS.rain.rain).toBe(true);
    expect(WEATHER_DEFS.rain.overcast).toBe(true);
    expect(WEATHER_DEFS.heatwave.foundryHeatPct).toBeGreaterThan(0);
    expect(weatherDef(null).kind).toBe('clear');
  });
});

describe('quota rebalance', () => {
  it('keeps a flat trader earning a star instead of pricing them out', () => {
    // A player who sells ~$200 every shift used to fall behind the day ramp
    // (one star at day 5 cost $210) and froze the Yard Rank ladder.
    let rank = createInitialYardRank();
    let stars = 0;
    for (let day = 1; day <= 10; day += 1) {
      const earned = shiftStars(200, day, rank.recentGross);
      stars += earned;
      rank = applyShiftStars(rank, earned, 50, 200).state;
    }
    expect(stars).toBeGreaterThanOrEqual(7);
  });

  it('still asks a big operator for a big shift to earn three stars', () => {
    const recent = [1400, 1400, 1400, 1400];
    expect(shiftStars(200, 10, recent)).toBe(0);
    expect(shiftStars(900, 10, recent)).toBeGreaterThanOrEqual(1);
    expect(shiftStars(1800, 10, recent)).toBe(3);
  });
});

describe('yard office actions and persistence', () => {
  const reset = async () => {
    await useGameStore.getState().resetNewGame();
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
  };

  it('hires a hand for a fee and pays the wage at the bell', async () => {
    await reset();
    useGameStore.setState({ cash: 2000 });
    expect(useGameStore.getState().hireCrew()).toBe(true);
    const hired = useGameStore.getState();
    expect(hired.crew.hired).toBe(true);
    expect(hired.cash).toBe(2000 - 900);

    const cashBefore = hired.cash;
    useGameStore.getState().endCurrentShift();
    const summary = useGameStore.getState().endOfDaySummary!;
    expect(summary.crewWage).toBe(CREW_DAILY_WAGE);
    expect(useGameStore.getState().cash).toBeLessThan(cashBefore);
  });

  it('borrows, repays and settles the loan at the shift bell', async () => {
    await reset();
    useGameStore.setState({ cash: 100 });
    expect(useGameStore.getState().takeLoan(1000)).toBe(true);
    expect(useGameStore.getState().loan?.owed).toBe(1120);
    expect(useGameStore.getState().cash).toBe(1100);
    expect(useGameStore.getState().takeLoan(1000)).toBe(false); // one at a time

    useGameStore.getState().endCurrentShift();
    expect(useGameStore.getState().loan?.owed).toBe(1120 - 115);
    expect(useGameStore.getState().endOfDaySummary?.loanPayment).toBe(115);

    useGameStore.setState({ cash: 5000 });
    expect(useGameStore.getState().repayLoan()).toBe(true);
    expect(useGameStore.getState().loan).toBeNull();
  });

  it('buys the daily lot into the yard and cannot buy it twice', async () => {
    await reset();
    useGameStore.setState({ cash: 5000 });
    const before = useGameStore.getState().items.length;
    const lot = useGameStore.getState().bulkLot!;
    expect(useGameStore.getState().buyBulkLot()).toBe(true);
    expect(useGameStore.getState().items.length).toBe(before + lot.pieces.length);
    expect(useGameStore.getState().cash).toBe(5000 - lot.price);
    expect(useGameStore.getState().bulkLot).toBeNull();
    expect(useGameStore.getState().buyBulkLot()).toBe(false);
  });

  it('services every machine through the maintenance contract', async () => {
    await reset();
    useGameStore.setState((s) => ({
      cash: 5000,
      wireStripper: { ...s.wireStripper, conditionPct: 50 },
      hydraulicBaler: { ...s.hydraulicBaler, conditionPct: 60 },
    }));
    expect(useGameStore.getState().buyMaintenanceContract()).toBe(true);
    const s = useGameStore.getState();
    expect(s.wireStripper.conditionPct).toBe(100);
    expect(s.hydraulicBaler.conditionPct).toBe(100);
    expect(s.buyMaintenanceContract()).toBe(false); // nothing left to fix
  });

  it('locks one specialisation per yard and enforces the machine requirement', async () => {
    await reset();
    useGameStore.setState({ cash: 5000 });
    expect(useGameStore.getState().chooseSpecialization('wire_es_scrap')).toBe(false); // track not maxed
    useGameStore.setState((s) => ({ upgrades: { ...s.upgrades, stripper_motor: 3 } }));
    expect(useGameStore.getState().chooseSpecialization('wire_es_scrap')).toBe(true);
    expect(useGameStore.getState().specialization).toBe('wire_es_scrap');
    useGameStore.setState((s) => ({ upgrades: { ...s.upgrades, foundry_coils: 3 } }));
    expect(useGameStore.getState().chooseSpecialization('foundry_works')).toBe(false);
  });

  it('round-trips the new yard office fields through a save', async () => {
    await reset();
    useGameStore.setState((s) => ({
      cash: 3000,
      crew: { hired: true, hiredDay: 2 },
      specialization: 'auto_salvage',
      weather: weatherForDay(4),
      upgrades: { ...s.upgrades, dismantle_impact: 3 },
    }));
    useGameStore.getState().takeLoan(2500);
    const saved = buildSaveData(useGameStore.getState());
    const loaded = stateFromSaveData(saved);
    expect(loaded.crew).toEqual({ hired: true, hiredDay: 2, hands: [{ id: 'hand-1', name: 'Moss', assignment: 'conveyor', hiredDay: 2 }] });
    expect(loaded.loan?.owed).toBe(useGameStore.getState().loan?.owed);
    expect(loaded.weather).toEqual({ day: 1, kind: weatherForDay(4).kind });
    expect(loaded.specialization).toBe('auto_salvage');
    expect(loaded.bulkLot?.id).toBe(useGameStore.getState().bulkLot?.id);
  });
});
