import { describe, expect, it } from 'vitest';
import { buildSaveData, stateFromSaveData, useGameStore } from '../store';
import { createSavePayload, validateSavePayload } from '../saveSystem';
import {
  KEEPSAKES,
  createInitialYardLedger,
  grantKeepsake,
  ownedCount,
} from '../yardLedger';

const reset = async () => {
  await useGameStore.getState().resetNewGame();
  useGameStore.setState({
    initialized: true,
    titleScreenOpen: false,
    pauseMenuOpen: false,
    cash: 10000,
  });
};
const g = () => useGameStore.getState();

describe('Yard Ledger store integration', () => {
  it('fresh yard: empty ledger, no crate on day 1, Curb Crate from day 2', async () => {
    await reset();
    expect(ownedCount(g().yardLedger)).toBe(0);
    expect(g().yardLedger.crateOffer).toBeNull();
    expect(g().buyEstateCrate()).toBe(false);
    useGameStore.setState({ dayNumber: 2 });
    g().ensureEstateCrateOffer();
    expect(g().yardLedger.crateOffer?.tier).toBe('curb');
    expect(g().yardLedger.crateOffer?.price).toBe(180);
  });

  it('buying a crate spawns scrap, grants sealed keepsakes, deducts once', async () => {
    await reset();
    useGameStore.setState({ dayNumber: 2 });
    g().ensureEstateCrateOffer();
    const offer = g().yardLedger.crateOffer!;
    const itemsBefore = g().items.length;
    expect(g().buyEstateCrate()).toBe(true);
    const s = g();
    expect(s.cash).toBe(10000 - 180);
    expect(s.items.length).toBe(itemsBefore + offer.pieces.length);
    expect(s.yardLedger.crateOffer).toBeNull();
    expect(s.yardLedger.totalRolls).toBe(1);
    expect(s.yardLedger.totalFinds).toBe(1);
    expect(ownedCount(s.yardLedger)).toBe(1);
    expect(s.crateReveal?.keepsakes).toHaveLength(1);
    expect(s.crateReveal?.keepsakes[0].id).toBe(offer.keepsakeIds[0]);
    // One per day: a second buy today is refused, cash untouched.
    expect(g().buyEstateCrate()).toBe(false);
    expect(g().cash).toBe(10000 - 180);
    g().clearCrateReveal();
    expect(g().crateReveal).toBeNull();
  });

  it('crate price is difficulty cost-excluded and refuses when broke', async () => {
    await reset();
    useGameStore.setState({ dayNumber: 2, difficulty: 'baron', cash: 100 });
    g().ensureEstateCrateOffer();
    expect(g().buyEstateCrate()).toBe(false);
    expect(g().cash).toBe(100);
    useGameStore.setState({ cash: 10000 });
    expect(g().buyEstateCrate()).toBe(true);
    expect(g().cash).toBe(10000 - 180); // Baron costs x1.40 do not apply
  });

  it('stamp purchases complete a set and pay the reward exactly once', async () => {
    await reset();
    useGameStore.setState({
      yardLedger: { ...createInitialYardLedger(), stamps: 500 },
    });
    const gate = KEEPSAKES.filter((k) => k.set === 'gate_finds');
    for (const def of gate) expect(g().buyKeepsakeWithStamps(def.id)).toBe(true);
    const s = g();
    expect(s.yardLedger.stamps).toBe(500 - (5 * 3 + 15 * 2 + 40));
    expect(s.cash).toBe(10000 + 250);
    expect(s.xp).toBe(120);
    expect(s.reputation).toBe(13);
    expect(s.yardLedger.claimedSets).toContain('gate_finds');
    // Reload-style sync cannot double-pay the set (objectives may pay
    // their own cash in the same sync; the set reward must not repeat).
    g().syncProgression();
    const afterSync = g().cash;
    g().syncProgression();
    expect(g().cash).toBe(afterSync);
    expect(g().yardLedger.claimedSets).toEqual(['gate_finds']);
    // Owned / unknown pieces refuse.
    expect(g().buyKeepsakeWithStamps(gate[0].id)).toBe(false);
    expect(g().buyKeepsakeWithStamps('nope')).toBe(false);
  });

  it('set reward cash/XP follow difficulty; odds and prices do not', async () => {
    await reset();
    let ledger = { ...createInitialYardLedger(), stamps: 500 };
    for (const def of KEEPSAKES.filter((k) => k.set === 'gate_finds').slice(0, 5)) {
      ledger = grantKeepsake(ledger, def.id, 2)!.state;
    }
    useGameStore.setState({ yardLedger: ledger, difficulty: 'relaxed' });
    expect(g().buyKeepsakeWithStamps('copper_weather_vane')).toBe(true);
    expect(g().cash).toBe(10000 + 300); // $250 x1.20 payout
    expect(g().xp).toBe(132); // 120 x1.10 XP
  });

  it('complete-but-unclaimed set pays on progression sync (reload-safe)', async () => {
    await reset();
    let ledger = createInitialYardLedger();
    for (const def of KEEPSAKES.filter((k) => k.set === 'county_line')) {
      ledger = grantKeepsake(ledger, def.id, 2)!.state;
    }
    useGameStore.setState({ yardLedger: ledger });
    g().syncProgression();
    expect(g().cash).toBeGreaterThanOrEqual(10000 + 250);
    expect(g().yardLedger.claimedSets).toEqual(['county_line']);
    const afterSync = g().cash;
    g().syncProgression();
    expect(g().cash).toBe(afterSync);
  });

  it('buying the bulk auction lot rolls one guaranteed keepsake', async () => {
    await reset();
    expect(g().buyBulkLot()).toBe(true);
    expect(g().yardLedger.totalRolls).toBe(1);
    expect(g().yardLedger.totalFinds).toBe(1);
    expect(ownedCount(g().yardLedger)).toBe(1);
  });

  it('customer lots roll on purchase, never on decline', async () => {
    await reset();
    g().spawnGateDropoff('regular');
    g().declineCustomer();
    expect(g().yardLedger.totalRolls).toBe(0);
    useGameStore.setState({ activeCustomer: null });
    g().spawnGateDropoff('regular');
    g().acceptCustomerAsking();
    expect(g().yardLedger.totalRolls).toBe(1);
  });

  it('machine finds cap at one roll per machine type per shift', async () => {
    await reset();
    const collectCopper = () => {
      const s = g();
      useGameStore.setState({
        heldItemId: null,
        wireStripper: { ...s.wireStripper, uncollectedCopperKg: 5 },
      });
      expect(g().collectStrippedCopper()).toBe(true);
    };
    collectCopper();
    expect(g().yardLedger.machineRolls).toMatchObject({ day: 1, used: 1, types: ['stripper'] });
    expect(g().yardLedger.totalRolls).toBe(1);
    collectCopper(); // same machine type again: no second roll
    expect(g().yardLedger.totalRolls).toBe(1);
    expect(g().yardLedger.machineRolls.used).toBe(1);
  });

  it('unpurchased crate expires at the bell; next shift seals a new one', async () => {
    await reset();
    useGameStore.setState({ dayNumber: 2 });
    g().ensureEstateCrateOffer();
    expect(g().yardLedger.crateOffer).not.toBeNull();
    g().endCurrentShift();
    expect(g().yardLedger.crateOffer).toBeNull();
    g().startNextShift();
    expect(g().dayNumber).toBe(3);
    expect(g().yardLedger.crateOffer?.day).toBe(3);
  });

  it('3-star shift rolls a guaranteed keepsake at the bell', async () => {
    await reset();
    const s = g();
    useGameStore.setState({
      dailyStats: { ...s.dailyStats, grossSales: 100000 },
    });
    g().endCurrentShift();
    expect(g().endOfDaySummary?.stars).toBe(3);
    expect(g().yardLedger.totalRolls).toBe(1);
    expect(g().yardLedger.totalFinds).toBe(1);
  });

  it('prestige keeps the collection and stamps, clears the crate', async () => {
    await reset();
    let ledger = { ...createInitialYardLedger(), stamps: 77, crateDay: 5 };
    ledger = grantKeepsake(ledger, 'golden_magnet', 4)!.state;
    const s = g();
    useGameStore.setState({
      yardLedger: ledger,
      dayNumber: 7,
      yardRank: { ...s.yardRank, totalStars: 20, claimed: ['backlot', 'neighborhood', 'licensed'] },
    });
    expect(await g().prestigeReset()).toBe(true);
    const after = g();
    expect(after.yardLedger.found.golden_magnet).toBe(1);
    expect(after.yardLedger.stamps).toBe(77);
    expect(after.yardLedger.crateOffer).toBeNull();
    expect(after.dayNumber).toBe(1);
  });

  it('ledger survives a save round-trip; pre-Ledger saves load empty', async () => {
    await reset();
    useGameStore.setState({ dayNumber: 6 });
    g().ensureEstateCrateOffer();
    let ledger = g().yardLedger;
    ledger = grantKeepsake(ledger, 'tin_lunch_pail', 6)!.state;
    useGameStore.setState({ yardLedger: { ...ledger, stamps: 42 } });
    const validated = validateSavePayload(createSavePayload(buildSaveData(g())));
    expect(validated).not.toBeNull();
    const loaded = stateFromSaveData(validated!.data);
    expect(loaded.yardLedger?.found.tin_lunch_pail).toBe(1);
    expect(loaded.yardLedger?.stamps).toBe(42);
    expect(loaded.yardLedger?.crateOffer?.day).toBe(6);

    const old = buildSaveData(g()) as unknown as Record<string, unknown>;
    delete old.yardLedger;
    const oldLoaded = stateFromSaveData(old as never);
    expect(ownedCount(oldLoaded.yardLedger!)).toBe(0);
    expect(oldLoaded.yardLedger?.stamps).toBe(0);
    expect(oldLoaded.yardLedger?.crateOffer?.day).toBe(6); // today's seal generated
  });

  it('full ledger pays the Ledger Keeper reward and titles the Day Card', async () => {
    await reset();
    let ledger = createInitialYardLedger();
    for (const def of KEEPSAKES) ledger = grantKeepsake(ledger, def.id, 9)!.state;
    useGameStore.setState({ yardLedger: ledger });
    g().syncProgression();
    const s = g();
    // 5 source sets + Legends + full ledger, paid once each (objectives
    // may add their own cash in the same sync).
    expect(s.cash).toBeGreaterThanOrEqual(10000 + 4750);
    expect(s.yardLedger.claimedSets).toHaveLength(7);
    expect(s.yardLedger.claimedSets).toContain('full_ledger');
    g().endCurrentShift();
    expect(g().endOfDaySummary?.ledgerKeeper).toBe(true);
  });
});
