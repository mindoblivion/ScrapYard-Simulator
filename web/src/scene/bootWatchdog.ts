/** Pure boot-watchdog decisions for the yard loading overlay.
 * A black screen must never be the end state: if no frame has rendered
 * within the budget, keep the overlay up and offer recovery instead of
 * fading out over a dead canvas. */
export const BOOT_STALL_MS = 15000;
export const BOOT_ASSET_TIMEOUT_MS = 25000;
export const MAX_CONTEXT_REMOUNTS = 3;

export type BootState = 'loading' | 'ready' | 'stalled';

export function bootState(opts: {
  elapsedMs: number;
  frames: number;
  assetsDone: boolean;
}): BootState {
  const framesOk = opts.frames >= 3;
  if (framesOk && opts.assetsDone && opts.elapsedMs > 600) return 'ready';
  // Assets hanging is survivable once frames render; no frames is not.
  if (framesOk && opts.elapsedMs > BOOT_ASSET_TIMEOUT_MS) return 'ready';
  if (!framesOk && opts.elapsedMs > BOOT_STALL_MS) return 'stalled';
  return 'loading';
}

export function shouldRemountContext(remountsSoFar: number): boolean {
  return remountsSoFar < MAX_CONTEXT_REMOUNTS;
}
