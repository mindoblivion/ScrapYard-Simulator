export interface InputMutableState {
  moveX: number; // -1 left .. +1 right
  moveY: number; // -1 backward .. +1 forward
  lookDeltaX: number;
  lookDeltaY: number;
  sprint: boolean;
  keyForward: boolean;
  keyBackward: boolean;
  keyLeft: boolean;
  keyRight: boolean;
  // Forklift specific controls
  forkRaise: boolean;
  forkLower: boolean;
  mastTiltFwd: boolean;
  mastTiltBack: boolean;
  brake: boolean;
}

export const inputState: InputMutableState = {
  moveX: 0,
  moveY: 0,
  lookDeltaX: 0,
  lookDeltaY: 0,
  sprint: false,
  keyForward: false,
  keyBackward: false,
  keyLeft: false,
  keyRight: false,
  forkRaise: false,
  forkLower: false,
  mastTiltFwd: false,
  mastTiltBack: false,
  brake: false,
};

// Flags the touch buttons themselves set on the last applyHeldPointers, so
// a touch recompute only clears flags touch owned and never stomps the
// same flag held via keyboard (R/T/G/F/Space) on a hybrid device.
const prevTouchFlags = new Set<HeldFlagKey>();

/**
 * Clear every held input. Called when the window loses focus or the page is
 * hidden (alt-tab, app switch): the matching keyup/pointerup may never
 * arrive, so without this a held W / fork-raise / brake stays stuck on.
 * Look deltas are dropped too so returning does not snap the camera.
 */
export function clearHeldInputs(): void {
  prevTouchFlags.clear();
  inputState.moveX = 0;
  inputState.moveY = 0;
  inputState.lookDeltaX = 0;
  inputState.lookDeltaY = 0;
  inputState.sprint = false;
  inputState.keyForward = false;
  inputState.keyBackward = false;
  inputState.keyLeft = false;
  inputState.keyRight = false;
  inputState.forkRaise = false;
  inputState.forkLower = false;
  inputState.mastTiltFwd = false;
  inputState.mastTiltBack = false;
  inputState.brake = false;
}

/** Boolean forklift controls a touch button can hold. */
export type HeldFlagKey = 'forkRaise' | 'forkLower' | 'mastTiltFwd' | 'mastTiltBack' | 'brake';

/** What one held touch pointer is pressing on the forklift HUD. */
export type HeldPointerControl =
  | { kind: 'axis'; axis: 'moveX' | 'moveY'; value: number }
  | { kind: 'flag'; key: HeldFlagKey };

const HELD_FLAG_KEYS: HeldFlagKey[] = [
  'forkRaise',
  'forkLower',
  'mastTiltFwd',
  'mastTiltBack',
  'brake',
];

/**
 * Recompute the forklift touch axes/flags from every pointer currently
 * down, keyed by pointerId. Multi-touch used to self-cancel: pressing REV
 * overwrote a held FWD, and releasing REV zeroed the axis while FWD was
 * still held. Now opposite buttons cancel only while both are down, and
 * releasing one restores the other. Keyboard state lives in separate
 * fields (keyForward etc.) and is untouched.
 */
export function applyHeldPointers(held: ReadonlyMap<number, HeldPointerControl>): void {
  let moveX = 0;
  let moveY = 0;
  const flags = new Set<HeldFlagKey>();
  for (const control of held.values()) {
    if (control.kind === 'axis') {
      if (control.axis === 'moveX') moveX += control.value;
      else moveY += control.value;
    } else {
      flags.add(control.key);
    }
  }
  inputState.moveX = Math.max(-1, Math.min(1, moveX));
  inputState.moveY = Math.max(-1, Math.min(1, moveY));
  for (const key of HELD_FLAG_KEYS) {
    if (flags.has(key)) inputState[key] = true;
    else if (prevTouchFlags.has(key)) inputState[key] = false;
    // Otherwise leave it: the keyboard may be holding that flag.
  }
  prevTouchFlags.clear();
  for (const key of flags) prevTouchFlags.add(key);
}

export function resetForkliftInputs(): void {
  prevTouchFlags.clear();
  inputState.moveX = 0;
  inputState.moveY = 0;
  inputState.forkRaise = false;
  inputState.forkLower = false;
  inputState.mastTiltFwd = false;
  inputState.mastTiltBack = false;
  inputState.brake = false;
}

