import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { renderStats } from '../scene/renderStats';
import { tx, useLang } from '../i18n/strings';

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

  useEffect(() => {
    const mgr = THREE.DefaultLoadingManager;
    let assets = 0;
    let assetsDone = true;
    const prevProgress = mgr.onProgress;
    const prevLoad = mgr.onLoad;
    const prevStart = mgr.onStart;
    mgr.onStart = (...a) => {
      assetsDone = false;
      prevStart?.(...a);
    };
    mgr.onProgress = (url, loaded, total) => {
      assets = total ? loaded / total : 1;
      prevProgress?.(url, loaded, total);
    };
    mgr.onLoad = () => {
      assets = 1;
      assetsDone = true;
      prevLoad?.();
    };
    const start = performance.now();
    const startFrames = renderStats.frames;
    const id = window.setInterval(() => {
      const frames = renderStats.frames - startFrames;
      const framesOk = frames >= 3;
      const p = 0.1 + 0.55 * (assetsDone ? 1 : assets) + (framesOk ? 0.35 : Math.min(0.3, frames * 0.1));
      setProgress(Math.min(1, p));
      if ((framesOk && assetsDone && performance.now() - start > 600) || performance.now() - start > 25000) {
        setDone(true);
        window.clearInterval(id);
        window.setTimeout(() => setGone(true), 450);
      }
    }, 120);
    return () => {
      window.clearInterval(id);
      mgr.onProgress = prevProgress;
      mgr.onLoad = prevLoad;
      mgr.onStart = prevStart;
    };
  }, []);

  if (gone) return null;
  return (
    <div className={`loading-overlay ${done ? 'done' : ''}`} data-testid="loading-overlay" role="progressbar" aria-label={tx("Opening the yard…")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={`${Math.round(progress * 100)}%`}>
      <img src="./title_badge.png" alt="" className="loading-badge" />
      <div className="loading-label">{tx("Opening the yard…")}</div>
      <div className="loading-track">
        <div className="loading-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
    </div>
  );
}
