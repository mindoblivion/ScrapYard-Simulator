import { useSyncExternalStore } from 'react';

/**
 * Which controls the player is using right now, so hints can say "tap GRAB"
 * or "press E". Starts from the pointer type (touch phones = coarse) and
 * follows the last real input: a key press switches to keys, a touch to touch.
 */
export type InputMode = 'touch' | 'keys';

let mode: InputMode =
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keys';
const listeners = new Set<() => void>();

function setMode(next: InputMode) {
  if (next === mode) return;
  mode = next;
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', () => setMode('keys'), { capture: true, passive: true });
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch') setMode('touch');
      else if (e.pointerType === 'mouse') setMode('keys');
    },
    { capture: true, passive: true }
  );
}

export function getInputMode(): InputMode {
  return mode;
}

export function useInputMode(): InputMode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
    () => mode
  );
}
