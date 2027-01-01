import { useGameStore } from '../sim/store';
import { resolveBackAction } from '../sim/backNav';
import { getHostStore } from '../sim/platformBridge';

/** While the studio intro plays, back skips it instead of reaching the title. */
let introBackHandler: (() => void) | null = null;
export function setIntroBackHandler(fn: (() => void) | null) {
  introBackHandler = fn;
}

/**
 * Layers inside a sheet (a confirm step, an expanded panel, the big-spend
 * prompt) register here so back / Esc closes them first. The newest
 * interceptor runs first; it returns true when it consumed the press.
 */
const backInterceptors: Array<() => boolean> = [];

export function pushBackInterceptor(fn: () => boolean): () => void {
  backInterceptors.push(fn);
  return () => {
    const i = backInterceptors.lastIndexOf(fn);
    if (i >= 0) backInterceptors.splice(i, 1);
  };
}

/** Android back button and Esc: close the top-most layer (see sim/backNav.ts). */
export function handleHostBack() {
  // Intro first (back skips it), then any in-sheet layer (newest first).
  if (introBackHandler) {
    introBackHandler();
    return;
  }
  for (let i = backInterceptors.length - 1; i >= 0; i -= 1) {
    if (backInterceptors[i]()) return;
  }
  const s = useGameStore.getState();
  switch (resolveBackAction({ ...s, pauseBackToTitle: getHostStore() === 'amazon' })) {
    case 'claim_offline':
      s.claimOfflineEarnings();
      return;
    case 'close_exit_confirm':
      s.setExitConfirmOpen(false);
      return;
    case 'close_pass_store':
      s.setPassStoreOpen(false);
      return;
    case 'close_settings':
      s.setSettingsOpen(false);
      return;
    case 'close_achievements':
      s.setAchievementsOpen(false);
      return;
    case 'close_objectives':
      s.setObjectivesOpen(false);
      return;
    case 'close_help':
      s.setHelpOpen(false);
      return;
    case 'dismount_forklift':
      s.dismountForklift();
      return;
    case 'close_customizer':
      // Match the customizer's own X / Cancel / Done (close() in
      // CharacterCustomizer): back returns to the pause menu it was opened
      // from and drops the unsaved draft, instead of dumping the player
      // straight back into the yard unpaused.
      s.setCustomizerOpen(false);
      s.setPauseMenuOpen(true);
      return;
    case 'close_foundry':
      s.setFoundryModalOpen(false);
      return;
    case 'close_career':
      s.setCareerModalOpen(false);
      return;
    case 'close_crusher':
      s.setVehicleCrusherModalOpen(false);
      return;
    case 'close_vehicle':
      s.setVehicleModalOpen(false);
      return;
    case 'close_baler':
      s.setBalerModalOpen(false);
      return;
    case 'close_stripper':
      s.setStripperModalOpen(false);
      return;
    case 'close_negotiation':
      s.setNegotiationModalOpen(false);
      return;
    case 'start_next_shift':
      s.startNextShift();
      return;
    case 'close_ledger':
      s.setLedgerModalOpen(false);
      return;
    case 'close_yard_office':
      s.setYardOfficeOpen(false);
      return;
    case 'ask_exit':
      s.setExitConfirmOpen(true);
      return;
    case 'close_pause':
      s.setPauseMenuOpen(false);
      return;
    case 'return_to_title':
      void s.returnToTitle();
      return;
    case 'open_pause':
      s.setPauseMenuOpen(true);
      return;
  }
}
