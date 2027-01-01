import { Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { FpsCounter } from './ui/FpsCounter';
import { LoadingOverlay, LoadingShell } from './ui/LoadingOverlay';
import { JuiceLayer } from './ui/JuiceLayer';
import { TouchHud } from './ui/TouchHud';
import { YardModals } from './ui/YardModals';
import { OfflineEarningsSheet } from './ui/OfflineEarningsSheet';
import { TitleScreen } from './ui/TitleScreen';
import { ExitConfirm } from './ui/ExitConfirm';
import { PanelErrorBoundary } from './ui/PanelErrorBoundary';
import { useGameStore, type GameState } from './sim/store';
import { handleHostBack } from './ui/hostBack';
import { SpendConfirmDialog } from './ui/SpendConfirmDialog';
import { initEntitlements, useEntitlements } from './sim/entitlements';
import { stripPremiumCosmetics } from './sim/characterAppearance';
import { audioEngine } from './sim/audio';
import { txAuto, useLang } from './i18n/strings';
import { StudioIntro, StudioIntroBoundary } from './ui/StudioIntro';
import { INTRO_HARD_CAP_MS, safeSessionStorage, shouldPlayStudioIntro } from './boot/studioIntro';

/** Dev builds only: localStorage `scrapyard.nointro` = '1' skips the studio intro. */
function devIntroSkip(): boolean {
  if (!import.meta.env.DEV) return false;
  try {
    return window.localStorage.getItem('scrapyard.nointro') === '1';
  } catch {
    return false;
  }
}

const GameCanvas = lazy(() => import('./scene/GameCanvas').then((m) => ({ default: m.GameCanvas })));
const CustomerNegotiationSheet = lazy(() =>
  import('./ui/CustomerNegotiationSheet').then((m) => ({ default: m.CustomerNegotiationSheet }))
);
const WireStripperSheet = lazy(() =>
  import('./ui/WireStripperSheet').then((m) => ({ default: m.WireStripperSheet }))
);
const HydraulicBalerSheet = lazy(() =>
  import('./ui/HydraulicBalerSheet').then((m) => ({ default: m.HydraulicBalerSheet }))
);
const VehicleSheet = lazy(() =>
  import('./ui/VehicleSheet').then((m) => ({ default: m.VehicleSheet }))
);
const VehicleCrusherSheet = lazy(() =>
  import('./ui/VehicleCrusherSheet').then((m) => ({ default: m.VehicleCrusherSheet }))
);
const FoundrySheet = lazy(() =>
  import('./ui/FoundrySheet').then((m) => ({ default: m.FoundrySheet }))
);
const CareerSheet = lazy(() =>
  import('./ui/CareerSheet').then((m) => ({ default: m.CareerSheet }))
);
const HelpSheet = lazy(() =>
  import('./ui/HelpSheet').then((m) => ({ default: m.HelpSheet }))
);
const CharacterCustomizer = lazy(() =>
  import('./ui/CharacterCustomizer').then((m) => ({ default: m.CharacterCustomizer }))
);
const AchievementsSheet = lazy(() =>
  import('./ui/AchievementsSheet').then((m) => ({ default: m.AchievementsSheet }))
);
const ObjectivesSheet = lazy(() =>
  import('./ui/ObjectivesSheet').then((m) => ({ default: m.ObjectivesSheet }))
);
const SettingsSheet = lazy(() =>
  import('./ui/SettingsSheet').then((m) => ({ default: m.SettingsSheet }))
);
const PassStoreSheet = lazy(() =>
  import('./ui/PassStoreSheet').then((m) => ({ default: m.PassStoreSheet }))
);

/**
 * Defers fetching a lazy sheet chunk until its modal flag first opens, then keeps
 * it mounted so Framer Motion closing animations settle uninterrupted.
 */
function LazySheet({
  selectOpen,
  children,
}: {
  selectOpen: (s: GameState) => boolean;
  children: ReactNode;
}) {
  const open = useGameStore(selectOpen);
  const [everOpened, setEverOpened] = useState(open);
  useEffect(() => {
    if (open) setEverOpened(true);
  }, [open]);
  if (!everOpened) return null;
  return (
    <PanelErrorBoundary>
      <Suspense fallback={null}>{children}</Suspense>
    </PanelErrorBoundary>
  );
}

/**
 * Toast on the title screen: TouchHud renders the in-game toast but is not
 * mounted on the title, so slot/pass/settings feedback there was set in the
 * store and never seen. Same banner markup/classes (z-75 in styles.css, so
 * it also reads above the z-70 settings/pass sheets over the title).
 */
function TitleToast() {
  const toastMessage = useGameStore((s) => s.toastMessage);
  const toastKind = useGameStore((s) => s.toastKind);
  useLang();
  if (!toastMessage) return null;
  return (
    <div
      className={`toast-banner ${toastKind === 'reward' ? 'reward' : ''}`}
      role="status"
      aria-live="polite"
    >
      {txAuto(toastMessage)}
    </div>
  );
}

export function App() {
  const initialized = useGameStore((s) => s.initialized);
  const titleScreenOpen = useGameStore((s) => s.titleScreenOpen);
  const dropPointRef = useRef<[number, number, number] | null>(null);

  // PHAT STUDIOS intro: cold launch only, decided once per page load. The title
  // screen mounts underneath and loads in parallel.
  const [introActive, setIntroActive] = useState(
    () =>
      typeof window !== 'undefined' &&
      shouldPlayStudioIntro({
        search: window.location.search,
        storage: safeSessionStorage(),
        devSkip: devIntroSkip(),
      })
  );
  const endIntro = useCallback(() => setIntroActive(false), []);
  // Belt and braces: whatever happens inside the intro, it cannot outlive its cap.
  useEffect(() => {
    if (!introActive) return undefined;
    const t = window.setTimeout(endIntro, INTRO_HARD_CAP_MS + 1500);
    return () => window.clearTimeout(t);
  }, [introActive, endIntro]);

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

  const inGameForKeys = initialized && !titleScreenOpen;
  useEffect(() => {
    if (inGameForKeys) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') handleHostBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inGameForKeys]);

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
      // Backgrounded (not killed) overnight: the absence since the pause
      // save becomes the capped "While You Were Out" claim. Persist at once
      // so the same window cannot pay twice.
      const s = useGameStore.getState();
      if (s.initialized && !s.titleScreenOpen && s.refreshOfflineEarnings()) {
        void s.persistNow();
      }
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
  const uiScale = useGameStore((s) => s.settings.uiScale ?? 1);
  useEffect(() => {
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
  }, [uiScale]);
  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(textScale));
    document.documentElement.lang = language;
  }, [textScale, language]);

  const inGame = initialized && !titleScreenOpen;
  // Warm up heavy station & progression sheets during idle time once the yard settles.
  useEffect(() => {
    if (!inGame) return undefined;
    let idleId: number | undefined;
    const warm = () => {
      void import('./ui/CustomerNegotiationSheet');
      void import('./ui/WireStripperSheet');
      void import('./ui/HydraulicBalerSheet');
      void import('./ui/VehicleSheet');
      void import('./ui/FoundrySheet');
      void import('./ui/VehicleCrusherSheet');
      void import('./ui/ObjectivesSheet');
      void import('./ui/CareerSheet');
      void import('./ui/AchievementsSheet');
    };
    const timer = window.setTimeout(() => {
      const ric = (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (typeof ric === 'function') {
        idleId = ric(warm, { timeout: 4000 });
      } else {
        warm();
      }
    }, 8000); // after first frames settle; warmup must not fight boot
    return () => {
      window.clearTimeout(timer);
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void })
        .cancelIdleCallback;
      if (idleId !== undefined && typeof cic === 'function') cic(idleId);
    };
  }, [inGame]);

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
          <PanelErrorBoundary>
            <Suspense fallback={<LoadingShell />}>
              <GameCanvas dropPointRef={dropPointRef} />
            </Suspense>
          </PanelErrorBoundary>
          <LoadingOverlay />
          <TouchHud dropPointRef={dropPointRef} />
          <LazySheet selectOpen={(s) => s.negotiationModalOpen}>
            <CustomerNegotiationSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.stripperModalOpen}>
            <WireStripperSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.balerModalOpen}>
            <HydraulicBalerSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.vehicleModalOpen}>
            <VehicleSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.vehicleCrusherModalOpen}>
            <VehicleCrusherSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.foundryModalOpen}>
            <FoundrySheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.careerModalOpen}>
            <CareerSheet />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.helpOpen}>
            <HelpSheet />
          </LazySheet>
          <YardModals />
          <OfflineEarningsSheet />
          <LazySheet selectOpen={(s) => s.customizerOpen}>
            <CharacterCustomizer />
          </LazySheet>
          <LazySheet selectOpen={(s) => s.achievementsOpen}>
            <AchievementsSheet />
          </LazySheet>
          <JuiceLayer />
          <LazySheet selectOpen={(s) => s.objectivesOpen}>
            <ObjectivesSheet />
          </LazySheet>
        </>
      ) : (
        <TitleScreen />
      )}
      <LazySheet selectOpen={(s) => s.settingsOpen}>
        <SettingsSheet />
      </LazySheet>
      <LazySheet selectOpen={(s) => s.passStoreOpen}>
        <PassStoreSheet />
      </LazySheet>
      <ExitConfirm />
      <SpendConfirmDialog />
      {!inGame && <TitleToast />}
      {showFps && inGame && <FpsCounter />}
      {introActive && (
        <StudioIntroBoundary onDone={endIntro}>
          <StudioIntro onDone={endIntro} />
        </StudioIntroBoundary>
      )}
    </main>
    </MotionConfig>
  );
}
export default App;
