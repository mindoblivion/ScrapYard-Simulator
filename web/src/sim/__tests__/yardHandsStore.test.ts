import { describe, expect, it } from 'vitest';
import { buildSaveData, calculateScaleSummary, SORTING_BINS, stateFromSaveData, useGameStore } from '../store';
import { MATERIAL_LIST, type MetalGradeId } from '../materials';
import { normalizeCrew } from '../yardCrew';
import type { ScrapItemState } from '../saveSystem';

const BASE_MULTIPLIERS = Object.fromEntries(
  MATERIAL_LIST.map((m) => [m.id, 1])
) as Record<MetalGradeId, number>;

const reset = async () => {
  await useGameStore.getState().resetNewGame();
  useGameStore.setState({
    initialized: true,
    titleScreenOpen: false,
    pauseMenuOpen: false,
    cash: 10000,
    marketMultipliers: { ...BASE_MULTIPLIERS },
  });
};

const loosePiece = (id: string, over: Partial<ScrapItemState> = {}): ScrapItemState => ({
  id,
  grade: 'aluminum_can',
  weightKg: 10,
  position: [0, 0.16, 0],
  rotationY: 0,
  zone: 'yard',
  sortedBonus: false,
  owner: 'player',
  contaminationRate: 0,
  ...over,
});

describe('Yard Hands store integration', () => {
  it('hires up to 3 hands at escalating fees, refuses a 4th, wages sum at the bell', async () => {
    await reset();
    const g = () => useGameStore.getState();
    expect(g().hireCrew()).toBe(true); // Moss $900
    expect(g().hireCrew()).toBe(true); // Tilda $1600
    expect(g().hireCrew()).toBe(true); // Rook $2500
    expect(g().cash).toBe(10000 - 900 - 1600 - 2500);
    expect(g().hireCrew()).toBe(false);
    expect((g().crew.hands ?? []).map((h) => h.name)).toEqual(['Moss', 'Tilda', 'Rook']);
    g().endCurrentShift();
    expect(g().endOfDaySummary?.crewWage).toBe(55 + 70 + 85);
  });

  it('conveyor hands stack: 2 hands sort 2 pieces in ~6.4s without the pass', async () => {
    await reset();
    const g = () => useGameStore.getState();
    g().hireCrew();
    g().hireCrew();
    useGameStore.setState({
      items: [loosePiece('a'), loosePiece('b'), loosePiece('c')],
    });
    g().tickAutoSort(5);
    g().tickAutoSort(2); // ~7s total at 2 picks / 6.4s
    const inBin = g().items.filter((i) => i.zone === 'bin');
    expect(inBin).toHaveLength(2);
    expect(inBin.every((i) => i.sortedBonus && !i.ownerSorted)).toBe(true);
  });

  it('scale runner carries sorted bin pieces to the deck and stops at the cap', async () => {
    await reset();
    const g = () => useGameStore.getState();
    g().hireCrew();
    const hand = (g().crew.hands ?? [])[0];
    g().setHandAssignment(hand.id, 'scale');
    const binPieces = Array.from({ length: 10 }, (_, i) =>
      loosePiece(`bin-${i}`, { zone: 'bin', sortedBonus: true })
    );
    useGameStore.setState({ items: binPieces });
    for (let t = 0; t < 30; t += 1) g().tickAutoSort(5);
    expect(g().items.filter((i) => i.zone === 'scale')).toHaveLength(8);
    expect(g().items.filter((i) => i.zone === 'bin')).toHaveLength(2);
  });

  it('yard keeper restores +4 condition per keeper at the bell, capped at 100', async () => {
    await reset();
    const g = () => useGameStore.getState();
    g().hireCrew();
    g().hireCrew();
    const [a, b] = g().crew.hands ?? [];
    g().setHandAssignment(a.id, 'upkeep');
    g().setHandAssignment(b.id, 'upkeep');
    const s = g();
    useGameStore.setState({
      wireStripper: { ...s.wireStripper, conditionPct: 50 },
      hydraulicBaler: { ...s.hydraulicBaler, conditionPct: 99 },
      vehicleCrusher: { ...s.vehicleCrusher, conditionPct: 10 },
      foundry: { ...s.foundry, conditionPct: 100 },
    });
    g().endCurrentShift();
    const after = g();
    expect(after.wireStripper.conditionPct).toBe(58);
    expect(after.hydraulicBaler.conditionPct).toBe(100);
    expect(after.vehicleCrusher.conditionPct).toBe(18);
    expect(after.foundry.conditionPct).toBe(100);
  });

  it("Owner's Touch: hand-sorted metal is worth +25%, crew-sorted +15%", async () => {
    await reset();
    const g = () => useGameStore.getState();
    const bin = SORTING_BINS.find((b) => b.grade === 'aluminum_can')!;
    useGameStore.setState({
      items: [loosePiece('mine')],
      heldItemId: 'mine',
    });
    g().placeHeldScrap([bin.center[0], 0.32, bin.center[2]]);
    const mine = g().items.find((i) => i.id === 'mine')!;
    expect(mine.zone).toBe('bin');
    expect(mine.sortedBonus).toBe(true);
    expect(mine.ownerSorted).toBe(true);

    const onScale = (it: ScrapItemState) => ({ ...it, zone: 'scale' as const });
    const ownerValue = calculateScaleSummary([onScale(mine)], BASE_MULTIPLIERS).estimatedValue;
    const crewValue = calculateScaleSummary(
      [onScale({ ...mine, ownerSorted: false })],
      BASE_MULTIPLIERS
    ).estimatedValue;
    const plainValue = calculateScaleSummary(
      [onScale({ ...mine, sortedBonus: false, ownerSorted: false })],
      BASE_MULTIPLIERS
    ).estimatedValue;
    expect(ownerValue).toBeCloseTo(plainValue * 1.25, 1);
    expect(crewValue).toBeCloseTo(plainValue * 1.15, 1);
  });

  it('legacy single-hand save migrates to Moss on the conveyor', () => {
    const crew = normalizeCrew({ hired: true, hiredDay: 7 });
    expect(crew.hired).toBe(true);
    expect(crew.hands).toHaveLength(1);
    expect(crew.hands?.[0]).toMatchObject({
      name: 'Moss',
      assignment: 'conveyor',
      hiredDay: 7,
    });
  });

  it('dismissing a named hand frees the slot and the wage', async () => {
    await reset();
    const g = () => useGameStore.getState();
    g().hireCrew();
    g().hireCrew();
    const tilda = (g().crew.hands ?? [])[1];
    g().dismissYardHand(tilda.id);
    expect((g().crew.hands ?? []).map((h) => h.name)).toEqual(['Moss']);
    g().endCurrentShift();
    expect(g().endOfDaySummary?.crewWage).toBe(55);
  });

  it('preserves every hired hand and assignment through a save/load round trip', async () => {
    await reset();
    const g = () => useGameStore.getState();
    g().hireCrew();
    g().hireCrew();
    g().hireCrew();
    const [moss, tilda, rook] = g().crew.hands ?? [];
    g().setHandAssignment(moss.id, 'conveyor');
    g().setHandAssignment(tilda.id, 'scale');
    g().setHandAssignment(rook.id, 'upkeep');

    const expected = g().crew.hands;
    const loaded = stateFromSaveData(buildSaveData(g()));
    expect(loaded.crew?.hands).toEqual(expected);
    expect(loaded.crew?.hired).toBe(true);
    expect(loaded.crew?.hiredDay).toBe(expected?.[0]?.hiredDay ?? null);
  });

  it('clears conveyor and scale-runner partial timers when starting a new yard', async () => {
    await reset();
    const g = () => useGameStore.getState();

    g().hireCrew();
    useGameStore.setState({ items: [loosePiece('old-yard')] });
    g().tickAutoSort(5); // one hand needs 6.4 seconds for a pick

    await g().resetNewGame({ eraseStored: false, persist: false });
    useGameStore.setState({ cash: 10000, items: [loosePiece('new-yard')] });
    g().hireCrew();
    g().tickAutoSort(2);
    expect(g().items.some((item) => item.zone === 'bin')).toBe(false);

    const hand = (g().crew.hands ?? [])[0];
    g().setHandAssignment(hand.id, 'scale');
    useGameStore.setState({
      items: [loosePiece('old-scale', { zone: 'bin', sortedBonus: true })],
    });
    g().tickAutoSort(10); // runner needs 12 seconds for a carry

    await g().resetNewGame({ eraseStored: false, persist: false });
    useGameStore.setState({ cash: 10000, items: [loosePiece('new-scale', { zone: 'bin', sortedBonus: true })] });
    g().hireCrew();
    const newHand = (g().crew.hands ?? [])[0];
    g().setHandAssignment(newHand.id, 'scale');
    g().tickAutoSort(3);
    expect(g().items.some((item) => item.zone === 'scale')).toBe(false);
  });

});
