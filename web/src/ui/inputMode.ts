import { useSyncExternalStore } from 'react';

/**
 * Which controls the player is using right now, so hints can say "tap GRAB"
 * or "press E", the move stick only appears for touch, and WASD text only
 * appears for keys. Starts from the PRIMARY pointer (a touch phone is coarse;
 * a touchscreen laptop's primary pointer is fine, so it starts in keys mode)
 * and follows the last real input: a key press or mouse/pen press switches
 * to keys, a touch press switches to touch. Hybrid devices therefore always
 * show the controls matching the hand that touched last.
 */
export type InputMode = 'touch' | 'keys';

/** Initial mode from the primary pointer type. */
export function initialInputMode(coarsePrimary: boolean): InputMode {
  return coarsePrimary ? 'touch' : 'keys';
}

/** Mode a pointer press implies, or null for pointer types that say nothing. */
export function inputModeForPointerType(pointerType: string): InputMode | null {
  if (pointerType === 'touch') return 'touch';
  if (pointerType === 'mouse' || pointerType === 'pen') return 'keys';
  return null;
}

/** The on-screen move stick is a touch control; desktop walks with WASD. */
export function showMoveStick(mode: InputMode): boolean {
  return mode === 'touch';
}

/** Key-cap chips and WASD hint text only make sense with a keyboard/mouse. */
export function showKeyHints(mode: InputMode): boolean {
  return mode === 'keys';
}

let mode: InputMode =
  typeof window !== 'undefined'
    ? initialInputMode(Boolean(window.matchMedia?.('(pointer: coarse)').matches))
    : 'keys';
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
      const next = inputModeForPointerType(e.pointerType);
      if (next) setMode(next);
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
