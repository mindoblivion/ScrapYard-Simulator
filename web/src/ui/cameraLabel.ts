import type { CameraMode } from '../sim/saveSystem';

/**
 * Truthful label for the camera-view toggle. It used to print the internal
 * mode name ("FPS"), which read as a frame-rate button. The label now says
 * what the button controls (CAM) and which view is active; callers pass it
 * through tx() so Spanish gets its own wording from contentEs.ts.
 */
export function cameraModeLabel(mode: CameraMode): string {
  switch (mode) {
    case 'fps':
      return 'CAM 1ST';
    case 'tps':
      return 'CAM 3RD';
    case 'overview':
      return 'CAM TOP';
    case 'forks':
      return 'CAM FORKS';
  }
}
