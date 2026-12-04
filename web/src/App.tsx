import { useEffect, useRef } from 'react';
import { GameCanvas } from './scene/GameCanvas';
import { TouchHud } from './ui/TouchHud';
import { CharacterCustomizer } from './ui/CharacterCustomizer';
import { YardModals } from './ui/YardModals';
import { CustomerNegotiationSheet } from './ui/CustomerNegotiationSheet';
import { WireStripperSheet } from './ui/WireStripperSheet';
import { HydraulicBalerSheet } from './ui/HydraulicBalerSheet';
import { VehicleSheet } from './ui/VehicleSheet';
import { VehicleCrusherSheet } from './ui/VehicleCrusherSheet';
import { FoundrySheet } from './ui/FoundrySheet';
import { CareerSheet } from './ui/CareerSheet';
import { HelpSheet } from './ui/HelpSheet';
import { TitleScreen } from './ui/TitleScreen';
import { SettingsSheet } from './ui/SettingsSheet';
import { AchievementsSheet } from './ui/AchievementsSheet';
import { ObjectivesSheet } from './ui/ObjectivesSheet';
import { PassStoreSheet } from './ui/PassStoreSheet';
import { ExitConfirm } from './ui/ExitConfirm';
import { useGameStore } from './sim/store';
import { resolveBackAction } from './sim/backNav';
import { initEntitlements, useEntitlements } from './sim/entitlements';
import { stripPremiumCosmetics } from './sim/characterAppearance';
import { audioEngine } from './sim/audio';

function handleHostBack() {
  const s = useGameStore.getState();
  switch (resolveBackAction(s)) {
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
      s.setCustomizerOpen(false);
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
    case 'ask_exit':
      s.setExitConfirmOpen(true);
      return;
    case 'open_pause':
      s.setPauseMenuOpen(true);
      return;
  }
}

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const titleScreenOpen = useGameStore((s) => s.titleScreenOpen);
  const dropPointRef = useRef<[number, number, number] | null>(null);

  useEffect(() => {
    initEntitlements();
    // Owner cosmetics fall back to defaults if the pass goes away (refund).
    return useEntitlements.subscribe((e, prev) => {
      if (prev.ownsPass && !e.ownsPass) {
        const s = useGameStore.getState();
        s.setPlayerAppearance(stripPremiumCosmetics(s.playerAppearance));
        if (s.settings.doubleSpeed || s.settings.autoSort) {
          s.updateSettings({ doubleSpeed: false, autoSort: false });
        }
      }
    });
  }, []);

  useEffect(() => {
    window.__onHostBackPressed = handleHostBack;
    return () => {
      window.__onHostBackPressed = undefined;
    };
  }, []);

  // Host lifecycle (Android onPause/onResume, or the tab hiding): autosave, pause
  // the game behind the pause menu, and silence audio until we come back.
  useEffect(() => {
    const onPause = () => {
      const s = useGameStore.getState();
      audioEngine.hostPause();
      if (s.initialized && !s.titleScreenOpen) {
        void s.persistNow();
        if (!s.pauseMenuOpen && !s.endOfDayModalOpen) s.setPauseMenuOpen(true);
      }
      window.dispatchEvent(new CustomEvent('scrapyard:hostpause'));
    };
    const onResume = () => {
      audioEngine.hostResume();
      window.dispatchEvent(new CustomEvent('scrapyard:hostresume'));
    };
    const onVisibility = () => (document.hidden ? onPause() : onResume());
    window.__onHostPause = onPause;
    window.__onHostResume = onResume;
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.__onHostPause = undefined;
      window.__onHostResume = undefined;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Daily jobs + achievements tick (cheap: a metrics diff once a second).
  useEffect(() => {
    const id = window.setInterval(() => useGameStore.getState().syncProgression(), 1000);
    return () => window.clearInterval(id);
  }, []);

  const inGame = initialized && !titleScreenOpen;

  return (
    <main className="app-shell">
      {inGame ? (
        <>
          <GameCanvas dropPointRef={dropPointRef} />
          <TouchHud dropPointRef={dropPointRef} />
          <CustomerNegotiationSheet />
          <WireStripperSheet />
          <HydraulicBalerSheet />
          <VehicleSheet />
          <VehicleCrusherSheet />
          <FoundrySheet />
          <CareerSheet />
          <HelpSheet />
          <YardModals />
          <CharacterCustomizer />
          <AchievementsSheet />
          <ObjectivesSheet />
        </>
      ) : (
        <TitleScreen />
      )}
      <SettingsSheet />
      <PassStoreSheet />
      <ExitConfirm />
    </main>
  );
}
export default App;
