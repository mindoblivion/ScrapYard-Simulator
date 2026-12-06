import { useEffect, useRef } from 'react';
import { MotionConfig } from 'framer-motion';
import { FpsCounter } from './ui/FpsCounter';
import { LoadingOverlay } from './ui/LoadingOverlay';
import { JuiceLayer } from './ui/JuiceLayer';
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
import { handleHostBack } from './ui/hostBack';
import { initEntitlements, useEntitlements } from './sim/entitlements';
import { stripPremiumCosmetics } from './sim/characterAppearance';
import { audioEngine } from './sim/audio';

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

  // Periodic autosave on top of the save-after-every-action debounce (Settings > Gameplay).
  const autosaveSec = useGameStore((s) => s.settings.autosaveIntervalSec ?? 60);
  useEffect(() => {
    if (!autosaveSec) return undefined;
    const id = window.setInterval(() => {
      const s = useGameStore.getState();
      if (s.initialized && !s.titleScreenOpen) void s.persistNow();
    }, autosaveSec * 1000);
    return () => window.clearInterval(id);
  }, [autosaveSec]);

  const textScale = useGameStore((s) => s.settings.textScale ?? 1);
  const highContrast = useGameStore((s) => Boolean(s.settings.highContrastHud));
  const reduceMotion = useGameStore((s) => Boolean(s.settings.reduceMotion));
  const colorblind = useGameStore((s) => s.settings.colorblindCues !== false);
  const showFps = useGameStore((s) => Boolean(s.settings.showFps));
  const language = useGameStore((s) => s.settings.language ?? 'en');
  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(textScale));
    document.documentElement.lang = language;
  }, [textScale, language]);

  const inGame = initialized && !titleScreenOpen;
  const shellClass = [
    'app-shell',
    highContrast ? 'high-contrast' : '',
    reduceMotion ? 'reduce-motion' : '',
    colorblind ? 'colorblind-cues' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'never'}>
    <main className={shellClass}>
      {inGame ? (
        <>
          <GameCanvas dropPointRef={dropPointRef} />
          <LoadingOverlay />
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
          <JuiceLayer />
          <ObjectivesSheet />
        </>
      ) : (
        <TitleScreen />
      )}
      <SettingsSheet />
      <PassStoreSheet />
      <ExitConfirm />
      {showFps && inGame && <FpsCounter />}
    </main>
    </MotionConfig>
  );
}
export default App;
