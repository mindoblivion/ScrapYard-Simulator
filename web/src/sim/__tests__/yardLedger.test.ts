import { describe, expect, it } from 'vitest';
import {
  CRATE_TIERS,
  KEEPSAKES,
  KEEPSAKE_SETS,
  LEDGER_ODDS,
  LEDGER_SOURCE_ORDER,
  PITY_ROLLS,
  STAMP_PRICE,
  STAMP_VALUE,
  TOTAL_KEEPSAKES,
  applyCrateRollCounters,
  buyKeepsakeWithStamps,
  claimLedgerRewards,
  consumeMachineRoll,
  crateOfferForDay,
  createInitialYardLedger,
  eligibleCrateTiers,
  ensureCrateOffer,
  grantKeepsake,
  isLedgerComplete,
  ledgerRng,
  machineRollAvailable,
  machineRollsLeft,
  normalizeCrateOffer,
  normalizeYardLedger,
  ownedCount,
  pityWithin,
  rollKeepsake,
  type LedgerSourceId,
  type YardLedgerState,
} from '../yardLedger';

const queueRng = (values: number[]) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

const withFound = (ids: string[]): YardLedgerState => {
  let s = createInitialYardLedger();
  for (const id of ids) s = grantKeepsake(s, id, 3)!.state;
  return s;
};

describe('Yard Ledger registry + printed odds', () => {
  it('has 36 keepsakes in 6 sets of 6 (3/2/1 per source set, 6 Legends)', () => {
    expect(TOTAL_KEEPSAKES).toBe(36);
    expect(new Set(KEEPSAKES.map((k) => k.id)).size).toBe(36);
    for (const set of KEEPSAKE_SETS) {
      const pieces = KEEPSAKES.filter((k) => k.set === set.id);
      expect(pieces).toHaveLength(6);
      if (set.id === 'yard_legends') {
        expect(pieces.every((k) => k.rarity === 'legend')).toBe(true);
      } else {
        expect(pieces.filter((k) => k.rarity === 'common')).toHaveLength(3);
        expect(pieces.filter((k) => k.rarity === 'uncommon')).toHaveLength(2);
        expect(pieces.filter((k) => k.rarity === 'rare')).toHaveLength(1);
      }
    }
  });

  it('every source table sums exactly to its printed find chance', () => {
    for (const source of LEDGER_SOURCE_ORDER) {
      const o = LEDGER_ODDS[source];
      expect(o.common + o.uncommon + o.rare + o.legend).toBeCloseTo(o.findChance, 10);
    }
    expect(LEDGER_ODDS.customer).toEqual({ findChance: 35, common: 22, uncommon: 9, rare: 3.5, legend: 0.5 });
    expect(LEDGER_ODDS.executorCrate).toEqual({ findChance: 100, common: 40, uncommon: 36, rare: 19, legend: 5 });
  });

  it('seeded Monte Carlo lands on the printed odds (pity held off)', () => {
    for (const source of ['customer', 'car', 'machine', 'bulk', 'executorCrate'] as LedgerSourceId[]) {
      const rng = ledgerRng(4242);
      const counts = { none: 0, common: 0, uncommon: 0, rare: 0, legend: 0 };
      const n = 20000;
      for (let i = 0; i < n; i += 1) {
        // Fresh ledger each roll: no pity, no fall-through, pure table.
        const r = rollKeepsake(source, createInitialYardLedger(), rng, 5);
        if (!r.found || !r.keepsake) counts.none += 1;
        else counts[r.keepsake.rarity] += 1;
      }
      const o = LEDGER_ODDS[source];
      const pct = (c: number) => (c / n) * 100;
      expect(Math.abs(pct(counts.common) - o.common)).toBeLessThan(1.2);
      expect(Math.abs(pct(counts.uncommon) - o.uncommon)).toBeLessThan(1.2);
      expect(Math.abs(pct(counts.rare) - o.rare)).toBeLessThan(0.9);
      expect(Math.abs(pct(counts.legend) - o.legend)).toBeLessThan(0.6);
      expect(Math.abs(pct(n - counts.none) - o.findChance)).toBeLessThan(1.4);
    }
  });

  it('set assignment follows the printed 70/20/10 split', () => {
    const rng = ledgerRng(777);
    const sets = new Map<string, number>();
    let finds = 0;
    for (let i = 0; i < 20000; i += 1) {
      const r = rollKeepsake('customer', createInitialYardLedger(), rng, 5);
      if (r.keepsake && r.keepsake.rarity !== 'legend') {
        finds += 1;
        sets.set(r.keepsake.set, (sets.get(r.keepsake.set) ?? 0) + 1);
      }
    }
    expect(Math.abs(((sets.get('gate_finds') ?? 0) / finds) * 100 - 70)).toBeLessThan(2);
    expect(Math.abs(((sets.get('county_line') ?? 0) / finds) * 100 - 20)).toBeLessThan(2);
    expect(Math.abs(((sets.get('estate_row') ?? 0) / finds) * 100 - 10)).toBeLessThan(2);
  });
});

describe('pity, fall-through, stamps', () => {
  it('the 20th roll without a Rare-or-better is guaranteed one, then resets', () => {
    let s = { ...createInitialYardLedger(), rollsSinceRare: PITY_ROLLS - 1 };
    expect(pityWithin(s)).toBe(1);
    // rng 0 would be a Common on the customer table; pity forces Rare+.
    const r = rollKeepsake('customer', s, queueRng([0, 0, 0]), 5);
    expect(r.guaranteedRarePlus).toBe(true);
    expect(['rare', 'legend']).toContain(r.keepsake?.rarity);
    expect(r.state.rollsSinceRare).toBe(0);
    // No-find and Common rolls both advance the counter.
    s = createInitialYardLedger();
    const miss = rollKeepsake('customer', s, queueRng([0.99]), 5);
    expect(miss.found).toBe(false);
    expect(miss.state.rollsSinceRare).toBe(1);
    expect(miss.state.totalRolls).toBe(1);
  });

  it('executor guaranteed roll renormalises the printed Rare/Legend split', () => {
    // Rare 19 / Legend 5 -> Rare below 79.17% of the guaranteed roll.
    const rare = rollKeepsake('executorCrate', createInitialYardLedger(), queueRng([0.79, 0, 0]), 12, {
      guaranteedRarePlus: true,
    });
    expect(rare.keepsake?.rarity).toBe('rare');
    const legend = rollKeepsake('executorCrate', createInitialYardLedger(), queueRng([0.8, 0, 0]), 12, {
      guaranteedRarePlus: true,
    });
    expect(legend.keepsake?.rarity).toBe('legend');
    expect(legend.keepsake?.set).toBe('yard_legends');
  });

  it('a finished slot spills into unfinished sets instead of duplicating', () => {
    const s = withFound(['hand_painted_yard_sign']); // County Line Rare owned
    // Customer roll: rarity 32% = Rare, set 75% = County Line, spill pick 0.
    const r = rollKeepsake('customer', s, queueRng([0.32, 0.75, 0]), 5);
    expect(r.keepsake?.id).toBe('copper_weather_vane');
    expect(r.isNew).toBe(true);
  });

  it('duplicates convert to stamps at the printed values', () => {
    let s = createInitialYardLedger();
    const cases: Array<[string, number]> = [
      ['tin_lunch_pail', STAMP_VALUE.common],
      ['enamel_route_sign', STAMP_VALUE.uncommon],
      ['copper_weather_vane', STAMP_VALUE.rare],
      ['golden_magnet', STAMP_VALUE.legend],
    ];
    for (const [id, value] of cases) {
      s = grantKeepsake(s, id, 2)!.state;
      const dupe = grantKeepsake(s, id, 2)!;
      expect(dupe.isNew).toBe(false);
      expect(dupe.stampsGained).toBe(value);
      s = dupe.state;
    }
    expect(s.stamps).toBe(1 + 3 + 8 + 30);
    expect(ownedCount(s)).toBe(4);
  });

  it('any missing piece buys outright at the printed stamp price', () => {
    const rich = { ...createInitialYardLedger(), stamps: 200 };
    const legend = buyKeepsakeWithStamps(rich, 'golden_magnet', 9)!;
    expect(legend.isNew).toBe(true);
    expect(legend.state.stamps).toBe(200 - STAMP_PRICE.legend);
    expect(buyKeepsakeWithStamps(legend.state, 'golden_magnet', 9)).toBeNull(); // owned
    expect(buyKeepsakeWithStamps(createInitialYardLedger(), 'tin_lunch_pail', 9)).toBeNull(); // broke
    expect(buyKeepsakeWithStamps(rich, 'not_a_keepsake', 9)).toBeNull();
  });

  it('machine rolls cap at 3 per shift, one per machine type', () => {
    let s = createInitialYardLedger();
    expect(machineRollsLeft(s, 4)).toBe(3);
    for (const type of ['stripper', 'baler', 'foundry'] as const) {
      expect(machineRollAvailable(s, 4, type)).toBe(true);
      s = consumeMachineRoll(s, 4, type);
      expect(machineRollAvailable(s, 4, type)).toBe(false);
    }
    expect(machineRollsLeft(s, 4)).toBe(0);
    expect(machineRollsLeft(s, 5)).toBe(3); // next shift resets
    expect(machineRollAvailable(s, 5, 'stripper')).toBe(true);
  });
});

describe('set rewards', () => {
  it('pay once per set, plus the full-ledger reward at 36/36', () => {
    const gate = KEEPSAKES.filter((k) => k.set === 'gate_finds').map((k) => k.id);
    const s = withFound(gate);
    const first = claimLedgerRewards(s);
    expect(first.rewards).toEqual([
      { id: 'gate_finds', label: 'Gate Finds', cash: 250, xp: 120, rep: 3 },
    ]);
    expect(claimLedgerRewards(first.state).rewards).toEqual([]);

    const all = withFound(KEEPSAKES.map((k) => k.id));
    expect(isLedgerComplete(all)).toBe(true);
    const full = claimLedgerRewards(all);
    expect(full.rewards).toHaveLength(7); // 6 sets + full ledger
    expect(full.rewards.reduce((a, r) => a + r.cash, 0)).toBe(4750);
    expect(full.rewards[6]).toMatchObject({ id: 'full_ledger', cash: 2500, xp: 1000, rep: 25 });
  });
});

describe('estate crates', () => {
  it('tier gating: Curb day 2+, Estate day 5/rep 15, Executor day 10/rep 30', () => {
    expect(eligibleCrateTiers(1, 100)).toEqual([]);
    expect(eligibleCrateTiers(2, 10)).toEqual(['curb']);
    expect(eligibleCrateTiers(4, 14)).toEqual(['curb']);
    expect(eligibleCrateTiers(4, 15)).toEqual(['curb', 'estate']);
    expect(eligibleCrateTiers(5, 0)).toEqual(['curb', 'estate']);
    expect(eligibleCrateTiers(9, 29)).toEqual(['curb', 'estate']);
    expect(eligibleCrateTiers(9, 30)).toEqual(['curb', 'estate', 'executor']);
    expect(eligibleCrateTiers(10, 0)).toEqual(['curb', 'estate', 'executor']);
    expect(crateOfferForDay(1, 100, createInitialYardLedger())).toBeNull();
    expect(crateOfferForDay(2, 10, createInitialYardLedger())?.tier).toBe('curb');
  });

  it('seeded per day, resale always a sink under the price (365 days)', () => {
    const ledger = createInitialYardLedger();
    const a = crateOfferForDay(30, 40, ledger);
    const b = crateOfferForDay(30, 40, ledger);
    expect(a).toEqual(b);
    let ratioSum = 0;
    let count = 0;
    const tiersSeen = new Set<string>();
    for (let day = 2; day <= 366; day += 1) {
      const offer = crateOfferForDay(day, 40, ledger)!;
      const tier = CRATE_TIERS[offer.tier];
      tiersSeen.add(offer.tier);
      expect(offer.price).toBe(tier.price);
      expect(offer.pieces).toHaveLength(tier.pieceCount);
      expect(offer.keepsakeIds).toHaveLength(tier.rolls);
      expect(offer.dirtyPieces).toBe(1);
      // Printed band, with a little room for weight rounding/caps.
      expect(offer.estimatedResale).toBeGreaterThanOrEqual(tier.resaleBand[0] * 0.9);
      expect(offer.estimatedResale).toBeLessThanOrEqual(tier.resaleBand[1] * 1.05);
      expect(offer.estimatedResale).toBeLessThan(offer.price * 0.75);
      ratioSum += offer.estimatedResale / offer.price;
      count += 1;
    }
    expect(tiersSeen.size).toBe(3);
    expect(ratioSum / count).toBeLessThan(0.72); // expected loss is printed
  });

  it('executor crates seal one guaranteed Rare-or-better keepsake', () => {
    const ledger = createInitialYardLedger();
    let executors = 0;
    for (let day = 10; day <= 400 && executors < 25; day += 1) {
      const offer = crateOfferForDay(day, 40, ledger)!;
      if (offer.tier !== 'executor') continue;
      executors += 1;
      const first = KEEPSAKES.find((k) => k.id === offer.keepsakeIds[0])!;
      expect(['rare', 'legend']).toContain(first.rarity);
    }
    expect(executors).toBeGreaterThan(10);
  });

  it('ensureCrateOffer: day 1 none, bought marker stands, tomorrow regenerates', () => {
    let s = ensureCrateOffer(createInitialYardLedger(), 1, 10);
    expect(s.crateOffer).toBeNull();
    s = ensureCrateOffer(s, 2, 10);
    expect(s.crateOffer?.tier).toBe('curb');
    const bought = { ...s, crateOffer: null };
    expect(ensureCrateOffer(bought, 2, 10).crateOffer).toBeNull(); // no re-roll
    expect(ensureCrateOffer(bought, 3, 10).crateOffer).not.toBeNull();
  });

  it('crate roll counters: rolls counted, Rare+ resets pity', () => {
    const s = { ...createInitialYardLedger(), rollsSinceRare: 10 };
    const after = applyCrateRollCounters(s, ['tin_lunch_pail', 'copper_weather_vane', 'bicycle_bell']);
    expect(after.totalRolls).toBe(3);
    expect(after.rollsSinceRare).toBe(1);
  });
});

describe('normalize / save compatibility', () => {
  it('absent and junk ledgers normalize to an empty collection', () => {
    expect(normalizeYardLedger(undefined)).toEqual(createInitialYardLedger());
    expect(normalizeYardLedger('junk')).toEqual(createInitialYardLedger());
    expect(normalizeYardLedger({ found: { nope: 5, tin_lunch_pail: -2 }, stamps: -50 }).stamps).toBe(0);
  });

  it('clamps counters, drops unknown ids, intersects claimed sets', () => {
    const s = normalizeYardLedger({
      found: { tin_lunch_pail: 5000, fake_piece: 3, bicycle_bell: Number.NaN },
      foundDay: { tin_lunch_pail: 4, fake_piece: 2 },
      stamps: 10_000_000,
      rollsSinceRare: 99,
      machineRolls: { day: 6, used: 99, types: ['stripper', 'stripper', 'laser'] },
      claimedSets: ['gate_finds', 'yard_legends', 'full_ledger'],
      crateOffer: null,
      crateDay: 6,
      totalRolls: -5,
      totalFinds: 12.9,
    });
    expect(s.found).toEqual({ tin_lunch_pail: 999 });
    expect(s.foundDay).toEqual({ tin_lunch_pail: 4 });
    expect(s.stamps).toBe(100_000);
    expect(s.rollsSinceRare).toBe(PITY_ROLLS - 1);
    expect(s.machineRolls).toEqual({ day: 6, used: 3, types: ['stripper'] });
    expect(s.claimedSets).toEqual([]); // claimed but not complete: dropped
    expect(s.totalRolls).toBe(0);
    expect(s.totalFinds).toBe(12);
  });

  it('corrupt crate offers are discarded, never minting cash or Legends', () => {
    const good = crateOfferForDay(12, 40, createInitialYardLedger())!;
    expect(normalizeCrateOffer(good)).toEqual(good);
    expect(normalizeCrateOffer({ ...good, price: 1 })).toBeNull();
    expect(normalizeCrateOffer({ ...good, keepsakeIds: ['fake_legend', ...good.keepsakeIds.slice(1)] })).toBeNull();
    expect(
      normalizeCrateOffer({
        ...good,
        pieces: good.pieces.map((p) => ({ ...p, grade: 'copper_pipe', weightKg: 150 })),
      })
    ).toBeNull(); // resale would exceed the sink cap
    expect(normalizeCrateOffer({ ...good, pieces: good.pieces.slice(1) })).toBeNull();
    expect(normalizeCrateOffer({ ...good, day: 1 })).toBeNull();
  });

  it('a well-formed ledger round-trips byte-identical', () => {
    let s = withFound(['tin_lunch_pail', 'golden_magnet', 'tin_lunch_pail']);
    s = ensureCrateOffer({ ...s, stamps: 47, rollsSinceRare: 3 }, 12, 40);
    s = consumeMachineRoll(s, 12, 'baler');
    const json = JSON.stringify(s);
    expect(JSON.stringify(normalizeYardLedger(JSON.parse(json)))).toBe(json);
  });
});

describe('pacing (no crates)', () => {
  it('an active player completes the ledger in roughly 30-65 shifts', () => {
    const completions: number[] = [];
    for (let seed = 1; seed <= 12; seed += 1) {
      const rng = ledgerRng(seed * 31337);
      let s = createInitialYardLedger();
      let shift = 0;
      while (!isLedgerComplete(s) && shift < 200) {
        shift += 1;
        // ~4 customer lots, a car most shifts, capped machine finds.
        for (let i = 0; i < 4; i += 1) s = rollKeepsake('customer', s, rng, shift).state;
        s = rollKeepsake('car', s, rng, shift).state;
        for (let i = 0; i < 3; i += 1) s = rollKeepsake('machine', s, rng, shift).state;
        // Spend stamps on the cheapest missing piece whenever affordable.
        for (;;) {
          const missing = KEEPSAKES.filter((k) => (s.found[k.id] ?? 0) < 1).sort(
            (a, b) => STAMP_PRICE[a.rarity] - STAMP_PRICE[b.rarity]
          );
          const target = missing.find((k) => s.stamps >= STAMP_PRICE[k.rarity]);
          if (!target) break;
          s = buyKeepsakeWithStamps(s, target.id, shift)!.state;
        }
      }
      completions.push(shift);
    }
    const avg = completions.reduce((a, b) => a + b, 0) / completions.length;
    expect(avg).toBeGreaterThanOrEqual(28);
    expect(avg).toBeLessThanOrEqual(65);
    expect(Math.max(...completions)).toBeLessThan(90);
  });
});
