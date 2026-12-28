import { describe, expect, it } from 'vitest';
import { bootState, shouldRemountContext, MAX_CONTEXT_REMOUNTS } from '../../scene/bootWatchdog';

describe('boot watchdog (black-screen guard)', () => {
  it('ready once frames render and assets finish', () => {
    expect(bootState({ elapsedMs: 2000, frames: 30, assetsDone: true })).toBe('ready');
  });
  it('stalled, never ready, when no frames render', () => {
    expect(bootState({ elapsedMs: 60000, frames: 0, assetsDone: true })).toBe('stalled');
    expect(bootState({ elapsedMs: 60000, frames: 2, assetsDone: false })).toBe('stalled');
  });
  it('asset hang alone still opens once frames render', () => {
    expect(bootState({ elapsedMs: 26000, frames: 30, assetsDone: false })).toBe('ready');
  });
  it('loading during normal boot', () => {
    expect(bootState({ elapsedMs: 1000, frames: 0, assetsDone: false })).toBe('loading');
  });
  it('context remounts are capped', () => {
    expect(shouldRemountContext(0)).toBe(true);
    expect(shouldRemountContext(MAX_CONTEXT_REMOUNTS)).toBe(false);
  });
});
