import { useEffect, useState } from 'react';
import { renderStats } from '../scene/renderStats';

/** Settings > Graphics > Show FPS: rendered frames per second, updated twice a second. */
export function FpsCounter() {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    let last = performance.now();
    let lastFrames = renderStats.frames;
    const id = window.setInterval(() => {
      const t = performance.now();
      setFps(Math.round(((renderStats.frames - lastFrames) * 1000) / Math.max(1, t - last)));
      last = t;
      lastFrames = renderStats.frames;
    }, 500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="fps-counter tabular" data-testid="fps-counter" aria-hidden>
      {fps} FPS
    </div>
  );
}
