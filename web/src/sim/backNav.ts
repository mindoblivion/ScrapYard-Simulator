/**
 * Android hardware back: close the top-most sheet; with nothing open, open the
 * pause menu; on the pause menu, resume; on the title screen, ask before exiting.
 * Pure so the order is unit-tested.
 */
export type BackAction =
  | 'claim_offline'
  | 'close_exit_confirm'
  | 'close_pass_store'
  | 'close_settings'
  | 'close_achievements'
  | 'close_objectives'
  | 'close_help'
  | 'dismount_forklift'
  | 'close_customizer'
  | 'close_foundry'
  | 'close_career'
  | 'close_crusher'
  | 'close_vehicle'
  | 'close_baler'
  | 'close_stripper'
  | 'close_negotiation'
  | 'start_next_shift'
  | 'close_ledger'
  | 'close_yard_office'
  | 'ask_exit'
  | 'close_pause'
  | 'return_to_title'
  | 'open_pause';

export interface BackNavState {
  /** Pending "While You Were Out" claim: back collects it, never dismisses. */
  offlinePending?: boolean;
  offline?: { pending: unknown } | null;
  exitConfirmOpen: boolean;
  passStoreOpen: boolean;
  settingsOpen: boolean;
  achievementsOpen: boolean;
  objectivesOpen?: boolean;
  helpOpen: boolean;
  titleScreenOpen: boolean;
  initialized: boolean;
  forklift: { isMounted: boolean };
  customizerOpen: boolean;
  foundryModalOpen: boolean;
  careerModalOpen: boolean;
  vehicleCrusherModalOpen: boolean;
  vehicleModalOpen: boolean;
  balerModalOpen: boolean;
  stripperModalOpen: boolean;
  negotiationModalOpen: boolean;
  endOfDayModalOpen: boolean;
  ledgerModalOpen: boolean;
  /** Optional like objectivesOpen so older fixtures stay valid. */
  yardOfficeOpen?: boolean;
  pauseMenuOpen: boolean;
  /** Amazon Appstore test 2.6/4.5: Back must walk toward the home (title)
   *  screen, never toggle pause/resume in a loop. When set, Back on the pause
   *  menu returns to the title screen (autosaves) instead of resuming. */
  pauseBackToTitle?: boolean;
}

export function resolveBackAction(s: BackNavState): BackAction {
  if (s.offlinePending || s.offline?.pending) return 'claim_offline';
  if (s.exitConfirmOpen) return 'close_exit_confirm';
  // Overlays that can sit on top of the title screen or the pause menu
  if (s.passStoreOpen) return 'close_pass_store';
  if (s.settingsOpen) return 'close_settings';
  if (s.achievementsOpen) return 'close_achievements';
  if (s.objectivesOpen) return 'close_objectives';
  if (s.helpOpen) return 'close_help';
  if (s.titleScreenOpen || !s.initialized) return 'ask_exit';
  if (s.customizerOpen) return 'close_customizer';
  if (s.foundryModalOpen) return 'close_foundry';
  if (s.careerModalOpen) return 'close_career';
  if (s.vehicleCrusherModalOpen) return 'close_crusher';
  if (s.vehicleModalOpen) return 'close_vehicle';
  if (s.balerModalOpen) return 'close_baler';
  if (s.stripperModalOpen) return 'close_stripper';
  if (s.negotiationModalOpen) return 'close_negotiation';
  if (s.endOfDayModalOpen) return 'start_next_shift';
  if (s.ledgerModalOpen) return 'close_ledger';
  // Yard Office (opened from pause, pause closed first): back closes it
  // like its X button. It paints above a host-pause stacked underneath
  // (DOM order in YardModals), so it closes before the pause menu; without
  // this, back fell through to open_pause on top of the office.
  if (s.yardOfficeOpen) return 'close_yard_office';
  if (s.pauseMenuOpen) return s.pauseBackToTitle ? 'return_to_title' : 'close_pause';
  if (s.forklift.isMounted) return 'dismount_forklift';
  return 'open_pause';
}
