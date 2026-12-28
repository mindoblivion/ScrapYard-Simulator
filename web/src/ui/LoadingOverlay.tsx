import { useEffect, useState } from 'react';
import { renderStats } from '../scene/renderStats';
import { tx, useLang } from '../i18n/strings';
import { bootState } from '../scene/bootWatchdog';
import { useGameStore } from '../sim/store';

/**
 * In-game loading bar shown while the yard boots: worker models download
 * through three's default loading manager, then the first frames compile the
 * shaders. Fades out once both are done (or after 25 s, whatever happens).
 */
export function LoadingOverlay() {
  useLang();
  const [progress, setProgress] = useState(0.1);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);

  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    const start = performance.now();
    const startFrames = renderStats.frames;
    const id = window.setInterval(() => {
      const frames = renderStats.frames - startFrames;
      const elapsed = performance.now() - start;
      const state = bootState({ elapsedMs: elapsed, frames, assetsDone: renderStats.assetsDone });
      const p = 0.1 + 0.55 * (renderStats.assetsDone ? 1 : renderStats.assetsProgress) +
        (frames >= 3 ? 0.35 : Math.min(0.3, frames * 0.1));
      setProgress(Math.min(1, p));
      setStalled(state === 'stalled');
      if (state === 'ready') {
        setDone(true);
        window.clearInterval(id);
        window.setTimeout(() => setGone(true), 450);
      }
    }, 120);
    return () => window.clearInterval(id);
  }, []);

  if (gone) return null;
  return (
    <div className={`loading-overlay ${done ? 'done' : ''}`} data-testid="loading-overlay" role="progressbar" aria-label={tx("Opening the yard…")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={`${Math.round(progress * 100)}%`}>
      <img src="./title_badge.png" alt="" className="loading-badge" />
      <div className="loading-label">{tx("Opening the yard…")}</div>
      {stalled && !done && (
        <div className="loading-stalled" role="alert" data-testid="loading-stalled">
          <p>{tx("The 3D yard is taking too long to open on this phone. Your yard is saved.")}</p>
          <div className="exit-actions">
            <button type="button" className="menu-btn primary" onClick={() => {
              useGameStore.getState().updateSettings({ gfxTier: 'low', fpsCap: 30, shadowsEnabled: false });
              void useGameStore.getState().persistNow().finally(() => window.location.reload());
            }}>{tx("Safe graphics + reload")}</button>
            <button type="button" className="menu-btn" onClick={() => window.location.reload()}>
              {tx("Reload the game")}
            </button>
          </div>
        </div>
      )}
      <div className="loading-track">
        <div className="loading-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
    </div>
  );
}

/** Static shell shown while the canvas chunk itself loads (never blank). */
export function LoadingShell() {
  useLang();
  return (
    <div className="loading-overlay" data-testid="loading-shell" role="status" aria-label={tx("Opening the yard…")}>
      <img src="./title_badge.png" alt="" className="loading-badge" />
      <div className="loading-label">{tx("Opening the yard…")}</div>
      <div className="loading-track"><div className="loading-fill" style={{ width: '10%' }} /></div>
    </div>
  );
}
