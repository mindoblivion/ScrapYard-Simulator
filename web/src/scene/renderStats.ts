/** Rendered-frame + asset counters shared by canvas and loading overlay
 * (no React state per frame, and no three.js import in the overlay, so the
 * title screen does not pay to parse three before Play is tapped). */
export const renderStats = { frames: 0, assetsProgress: 1, assetsDone: true };
