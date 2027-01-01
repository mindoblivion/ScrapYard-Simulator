import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';
import { useGameStore } from './sim/store';
import { STATION_ACCESS } from './sim/yardLayout';
import { useEntitlements } from './sim/entitlements';
import { audioEngine } from './sim/audio';
import { useSpendConfirm } from './ui/spendConfirm';

// `?debug` exposes the store for automated screenshots / smoke tests only.
if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')) {
  const w = window as unknown as { __scrapyardStore?: typeof useGameStore; __scrapyardStations?: typeof STATION_ACCESS };
  w.__scrapyardStore = useGameStore;
  w.__scrapyardStations = STATION_ACCESS;
  (window as unknown as { __scrapyardEntitlements?: typeof useEntitlements }).__scrapyardEntitlements = useEntitlements;
  // Settings probe: bus gains + the big-spend prompt state.
  (window as unknown as { __scrapyardAudio?: typeof audioEngine }).__scrapyardAudio = audioEngine;
  (window as unknown as { __scrapyardSpend?: typeof useSpendConfirm }).__scrapyardSpend = useSpendConfirm;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
