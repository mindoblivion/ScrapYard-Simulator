// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getUpgradeCost } from '../sim/progression';
import { useGameStore } from '../sim/store';
import { renderGameUi, resetGameState } from './harness';

/** Writes a lifetime stat the way a finished shift would, so a goal can be ready. */
function seedStat(statKey: string, value: number) {
  const progression = useGameStore.getState().progression;
  const stats = {
    ...progression.stats,
    soldKgByGrade: { ...progression.stats.soldKgByGrade },
  };
  if (statKey.startsWith('grade:')) {
    const grade = statKey.slice(6) as keyof typeof stats.soldKgByGrade;
    stats.soldKgByGrade[grade] = value;
  } else {
    (stats as unknown as Record<string, number>)[statKey] = value;
  }
  act(() => {
    useGameStore.setState({ progression: { ...progression, stats } });
  });
}

async function openCareerBoard(user: ReturnType<typeof userEvent.setup>) {
  renderGameUi();
  await user.click(
    screen.getByRole('button', { name: 'Open yard contracts and upgrades' })
  );
  expect(screen.getByText('YARD GOALS, UPGRADES & CREW')).toBeTruthy();
}

describe('Yard career board user flows', () => {
  beforeEach(async () => {
    await resetGameState();
  });

  afterEach(() => {
    cleanup();
  });

  it('pays the first goal, then unlocks and sells the baler upgrade', async () => {
    const user = userEvent.setup();
    await openCareerBoard(user);

    // Locked until the goal is paid.
    await user.click(screen.getByRole('button', { name: 'Upgrades' }));
    const lockedBaler = screen
      .getByText('Baler Power Unit')
      .closest('.upgrade-card') as HTMLElement;
    const lockedBtn = within(lockedBaler).getByRole('button');
    expect((lockedBtn as HTMLButtonElement).disabled).toBe(true);
    expect(within(lockedBaler).getByText(/LOCKED/)).toBeTruthy();

    // A finished shift makes the goal claimable.
    await user.click(screen.getByRole('button', { name: /^Goals/ }));
    const claimGoal = screen.getAllByRole('button', { name: 'Claim' })[0];
    expect((claimGoal as HTMLButtonElement).disabled).toBe(true);

    seedStat('piecesSold', 10);
    const readyGoal = screen.getAllByRole('button', { name: 'Claim' })[0];
    expect((readyGoal as HTMLButtonElement).disabled).toBe(false);

    await user.click(readyGoal);
    const afterClaim = useGameStore.getState();
    expect(afterClaim.progression.claimedGoals).toContain('goal_first_payday');
    expect(afterClaim.cash).toBe(1500);
    expect(afterClaim.xp).toBe(40);
    expect(afterClaim.reputation).toBe(12);
    expect(screen.getAllByText('PAID')).toHaveLength(1);

    // The baler track is now purchasable.
    await user.click(screen.getByRole('button', { name: 'Upgrades' }));
    const balerCard = screen
      .getByText('Baler Power Unit')
      .closest('.upgrade-card') as HTMLElement;
    const buyBtn = within(balerCard).getByRole('button');
    expect((buyBtn as HTMLButtonElement).disabled).toBe(false);
    expect(buyBtn.textContent).toContain(String(getUpgradeCost('baler', 0)));

    await user.click(buyBtn);
    const afterUpgrade = useGameStore.getState();
    expect(afterUpgrade.progression.upgrades.baler).toBe(1);
    expect(afterUpgrade.cash).toBe(1500 - getUpgradeCost('baler', 0));
  });

  it('hires a sorting hand from the crew tab', async () => {
    const user = userEvent.setup();
    await openCareerBoard(user);

    await user.click(screen.getByRole('button', { name: 'Crew' }));
    const sorterCard = screen
      .getByText('Sorting Hand')
      .closest('.crew-card') as HTMLElement;
    await user.click(within(sorterCard).getByRole('button'));

    const state = useGameStore.getState();
    expect(state.crew.hands.sorter).toBe(1);
    expect(state.crew.totalHires).toBe(1);
    expect(state.cash).toBe(750);

    const updatedCard = screen
      .getByText('Sorting Hand')
      .closest('.crew-card') as HTMLElement;
    expect(within(updatedCard).getByText('1/3')).toBeTruthy();
    expect(within(updatedCard).getByText(/\+4% scale payout/)).toBeTruthy();
  });

  it('claims the whole contract board and posts a new one', async () => {
    const user = userEvent.setup();
    await openCareerBoard(user);

    const board = useGameStore.getState().progression.contracts;
    const required = new Map<string, number>();
    for (const contract of board) {
      required.set(
        contract.statKey,
        Math.max(required.get(contract.statKey) ?? 0, contract.baseline + contract.target)
      );
    }
    for (const [statKey, value] of required) {
      seedStat(statKey, value);
    }

    let guard = 0;
    while (screen.queryAllByRole('button', { name: 'Claim' }).length > 0 && guard < 10) {
      await user.click(screen.getAllByRole('button', { name: 'Claim' })[0]);
      guard += 1;
    }

    const claimedBoard = useGameStore.getState().progression.contracts;
    expect(claimedBoard.every((c) => c.claimed)).toBe(true);

    await user.click(screen.getByRole('button', { name: /New Board/ }));
    const fresh = useGameStore.getState().progression.contracts;
    expect(fresh.every((c) => !c.claimed)).toBe(true);
    expect(fresh.map((c) => c.id)).not.toEqual(board.map((c) => c.id));
    expect(await screen.findByText('New contract board posted at the gate')).toBeTruthy();
  });

  it('blocks a hire the yard cannot afford', async () => {
    const user = userEvent.setup();
    act(() => {
      useGameStore.setState({ cash: 100 });
    });
    await openCareerBoard(user);

    await user.click(screen.getByRole('button', { name: 'Crew' }));
    const sorterCard = screen
      .getByText('Sorting Hand')
      .closest('.crew-card') as HTMLElement;
    const hireBtn = within(sorterCard).getByRole('button');

    expect((hireBtn as HTMLButtonElement).disabled).toBe(true);
    expect(useGameStore.getState().crew.hands.sorter).toBe(0);
    expect(useGameStore.getState().cash).toBe(100);
  });

  it('claims a completed contract from the contracts tab', async () => {
    const user = userEvent.setup();
    await openCareerBoard(user);

    const contract = useGameStore.getState().progression.contracts[0];
    expect(contract).toBeDefined();
    seedStat(contract.statKey, contract.baseline + contract.target);

    const claimButtons = screen.getAllByRole('button', { name: 'Claim' });
    await user.click(claimButtons[0]);

    const state = useGameStore.getState();
    const claimed = state.progression.contracts.find((c) => c.id === contract.id);
    expect(claimed?.claimed).toBe(true);
    expect(state.cash).toBeCloseTo(1200 + contract.rewardCash, 2);
    expect(state.xp).toBe(contract.rewardXp);
    expect(screen.getAllByText('PAID').length).toBeGreaterThanOrEqual(1);
  });
});
