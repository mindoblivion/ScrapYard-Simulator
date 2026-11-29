import { useRef } from 'react';
import { render } from '@testing-library/react';
import { TouchHud } from '../ui/TouchHud';
import { ContractsSheet } from '../ui/ContractsSheet';
import { PlayGamesSheet } from '../ui/PlayGamesSheet';
import { YardModals } from '../ui/YardModals';
import { usePlayGamesStore } from '../sim/playGames';
import { useGameStore } from '../sim/store';

/**
 * The same UI layer App.tsx mounts on top of the 3D canvas.
 * The canvas itself is left out so user-flow tests can run headless.
 */
function GameUi() {
  const dropPointRef = useRef<[number, number, number] | null>(null);
  return (
    <>
      <TouchHud dropPointRef={dropPointRef} />
      <ContractsSheet />
      <PlayGamesSheet />
      <YardModals />
    </>
  );
}

export function renderGameUi() {
  return render(<GameUi />);
}

/** Puts the yard save and the Play Games records back to a fresh career. */
export async function resetGameState() {
  await useGameStore.getState().resetNewGame();
  usePlayGamesStore.setState({
    signedIn: false,
    playerName: 'Preview Player',
    achievements: {},
    scores: {},
    lastCloudSyncIso: null,
    cloudSaveAvailable: false,
  });
}
