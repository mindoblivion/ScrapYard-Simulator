// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ACHIEVEMENTS, usePlayGamesStore } from '../sim/playGames';
import { useGameStore } from '../sim/store';
import { renderGameUi, resetGameState } from './harness';

describe('Yard HUD user flows', () => {
  beforeEach(async () => {
    await resetGameState();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows career telemetry and the next yard goal on load', () => {
    renderGameUi();

    expect(screen.getByText(/LVL 1/)).toBeTruthy();
    expect(screen.getByText('Yard Rookie')).toBeTruthy();
    expect(screen.getByText('$1200.00')).toBeTruthy();
    expect(screen.getByText('REP 10')).toBeTruthy();
    expect(screen.getByText('NEXT GOAL')).toBeTruthy();
    expect(screen.getByText('First Payday')).toBeTruthy();
    expect(screen.getByText('0 / 10')).toBeTruthy();
  });

  it('opens the goals tab straight from the next-goal banner', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'Open yard goals' }));

    expect(useGameStore.getState().contractsModalOpen).toBe(true);
    expect(useGameStore.getState().careerTab).toBe('goals');
    expect(screen.getByText('YARD GOALS, UPGRADES & CREW')).toBeTruthy();
  });

  it('flags a finished goal as ready to claim on the banner', () => {
    const progression = useGameStore.getState().progression;
    act(() => {
      useGameStore.setState({
        progression: {
          ...progression,
          stats: { ...progression.stats, piecesSold: 10 },
        },
      });
    });
    renderGameUi();

    expect(screen.getByText('GOAL READY')).toBeTruthy();
    expect(screen.getByText('CLAIM $300')).toBeTruthy();
  });

  it('opens the market ledger and closes it again', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'Open market ledger' }));
    expect(screen.getByText('YARD LEDGER & SPOT PRICES')).toBeTruthy();
    expect(useGameStore.getState().ledgerModalOpen).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Close ledger' }));
    expect(screen.queryByText('YARD LEDGER & SPOT PRICES')).toBeNull();
    expect(useGameStore.getState().ledgerModalOpen).toBe(false);
  });

  it('cycles the camera view from the HUD', async () => {
    const user = userEvent.setup();
    renderGameUi();

    const cameraBtn = screen.getByRole('button', { name: 'Switch camera view' });
    await user.click(cameraBtn);
    expect(useGameStore.getState().cameraMode).toBe('tps');
    expect(screen.getByText('TPS')).toBeTruthy();

    await user.click(cameraBtn);
    expect(useGameStore.getState().cameraMode).toBe('overview');
    expect(screen.getByText('OVERVIEW')).toBeTruthy();
  });

  it('switches between the hands and magnet tools', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'MAGNET' }));
    expect(useGameStore.getState().equippedTool).toBe('magnet');

    await user.click(screen.getByRole('button', { name: 'HANDS' }));
    expect(useGameStore.getState().equippedTool).toBe('hands');
  });

  it('saves progress from the pause menu', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'Open menu and saves' }));
    expect(screen.getByText('SCRAP YARD MENU & SAVES')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Save Now/ }));
    expect(await screen.findByText('Saved progress to device')).toBeTruthy();
  });

  it('signs in to Play Games and lists achievements', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'Open Google Play Games' }));
    expect(screen.getByText('GOOGLE PLAY GAMES')).toBeTruthy();
    expect(screen.getByText('Not signed in')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Sign In/ }));
    expect(usePlayGamesStore.getState().signedIn).toBe(true);
    expect(screen.queryByText('Not signed in')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Awards' }));
    expect(await screen.findByText(ACHIEVEMENTS[0].name)).toBeTruthy();
  });

  it('syncs a cloud save and restores it from the Play Games sheet', async () => {
    const user = userEvent.setup();
    renderGameUi();

    await user.click(screen.getByRole('button', { name: 'Open Google Play Games' }));
    await user.click(screen.getByRole('button', { name: /Sign In/ }));

    await user.click(screen.getByRole('button', { name: 'Sync' }));
    await waitFor(() => {
      expect(usePlayGamesStore.getState().cloudSaveAvailable).toBe(true);
    });

    const restoreBtn = screen.getByRole('button', { name: 'Restore' });
    expect((restoreBtn as HTMLButtonElement).disabled).toBe(false);

    await user.click(restoreBtn);
    expect(
      screen.getByText('Overwrite the current yard with the cloud snapshot?')
    ).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Overwrite' }));
    expect(await screen.findByText('Cloud save restored from Play Games')).toBeTruthy();
  });
});
