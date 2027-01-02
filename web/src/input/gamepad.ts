import { inputState } from './inputState';

/**
 * Gamepad / controller support (Xbox, PlayStation, Switch Pro, Fire TV
 * remote-style pads, generic Bluetooth pads) via the standard Gamepad API
 * mapping. Works the same in the Play and Amazon (Fire) builds: the pad is
 * read by the web layer, so no store SDK or permission is involved.
 *
 * Design: the pad never touches game state directly. Held buttons become
 * synthetic keydown/keyup edges for the exact keys the keyboard path
 * already handles (WASD, E, V, C, Esc, forklift R/F/T/G/Space…), the left
 * stick writes the same analog move vector the touch stick writes, and the
 * right stick feeds the same look deltas as a mouse/touch drag. Touch and
 * keyboard therefore keep working unchanged, and a pad press switches the
 * HUD hints to keys mode exactly like a real key press.
 *
 * Printed mapping (also in Help → Controls → Controller):
 *   Left stick / D-pad  walk & steer      Right stick  look
 *   A  use / confirm    B  back (exit cab in the forklift)
 *   X  inspect (engine in the forklift)   Y  camera (parking brake in cab)
 *   LB  run (lower forks in cab)          RB  magnet (raise forks in cab)
 *   LT  run (brake in cab)                RT  use (tilt mast fwd in cab)
 *   Select  hands (tilt mast back in cab) Start  pause / back
 *   L3  run (horn in cab)                 R3  camera
 *   Menus: D-pad up/down moves focus, A presses the focused button.
 */

/** Radial deadzone: below this the stick is treated as centred. */
export const PAD_DEADZONE = 0.18;
/** Look speed at full right-stick deflection, in look-delta px per second
 * (≈2.2 rad/s at the default look sensitivity; the settings slider and
 * invert-Y still apply downstream in PlayerRig). */
export const PAD_LOOK_PX_PER_SEC = 520;

/** Standard-mapping button indices. */
export const PAD = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  select: 8,
  start: 9,
  l3: 10,
  r3: 11,
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
} as const;

export interface PadSnapshot {
  /** Analog move vector after deadzone: x -1..1, y -1 back .. +1 forward. */
  moveX: number;
  moveY: number;
  /** Analog look vector after deadzone: x -1..1, y -1 up .. +1 down. */
  lookX: number;
  lookY: number;
  /** Keyboard codes held this frame (synthetic keydown/keyup edges). */
  heldKeys: ReadonlySet<string>;
  /** Button indices newly pressed this frame (one-shot actions). */
  pressed: ReadonlySet<number>;
  /** True while any stick is deflected or any button is down. */
  active: boolean;
}

/** Radial deadzone with rescaling, so small deflections stay gentle. */
export function applyDeadzone(
  x: number,
  y: number,
  deadzone: number = PAD_DEADZONE
): { x: number; y: number } {
  const mag = Math.hypot(x, y);
  if (!Number.isFinite(mag) || mag <= deadzone) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return { x: (x / mag) * scaled, y: (y / mag) * scaled };
}

interface PadLike {
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
}

const btn = (pad: PadLike, i: number): boolean =>
  Boolean(pad.buttons[i]?.pressed) || (pad.buttons[i]?.value ?? 0) > 0.4;

/**
 * Pure mapping from one raw pad reading to game input. `prevButtons` is the
 * previous frame's pressed set (for one-shot edges); `inForklift` switches
 * the face/shoulder buttons to the cab controls. No DOM, no store: tested
 * directly in gamepad.test.ts.
 */
export function readPad(
  pad: PadLike,
  prevButtons: ReadonlySet<number>,
  inForklift: boolean
): PadSnapshot {
  const left = applyDeadzone(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
  const right = applyDeadzone(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
  // Gamepad Y is down-positive; the game's moveY is forward-positive.
  let moveX = left.x;
  let moveY = -left.y;
  if (btn(pad, PAD.dpadLeft)) moveX = -1;
  if (btn(pad, PAD.dpadRight)) moveX = 1;
  if (btn(pad, PAD.dpadUp)) moveY = 1;
  if (btn(pad, PAD.dpadDown)) moveY = -1;

  const held = new Set<string>();
  const pressed = new Set<number>();
  for (let i = 0; i <= PAD.dpadRight; i += 1) {
    if (btn(pad, i) && !prevButtons.has(i)) pressed.add(i);
  }
  const down = (i: number) => btn(pad, i);

  if (inForklift) {
    if (down(PAD.lb)) held.add('KeyF'); // lower forks
    if (down(PAD.rb)) held.add('KeyR'); // raise forks
    if (down(PAD.lt)) held.add('Space'); // brake
    if (down(PAD.rt)) held.add('KeyG'); // tilt mast forward
    if (down(PAD.select)) held.add('KeyT'); // tilt mast back
  } else {
    if (down(PAD.lb) || down(PAD.lt) || down(PAD.l3)) held.add('ShiftLeft');
    // Push the stick to its edge to run, same as the touch stick.
    if (Math.hypot(moveX, moveY) > 0.92) held.add('ShiftLeft');
  }

  return {
    moveX,
    moveY,
    lookX: right.x,
    lookY: right.y,
    heldKeys: held,
    pressed,
    active:
      moveX !== 0 ||
      moveY !== 0 ||
      right.x !== 0 ||
      right.y !== 0 ||
      held.size > 0 ||
      pressed.size > 0,
  };
}

/** One-shot keyboard code for a newly pressed button, or null. */
export function padPressKey(button: number, inForklift: boolean): string | null {
  switch (button) {
    case PAD.a:
      return 'KeyE';
    case PAD.b:
      return inForklift ? 'KeyQ' : 'Escape';
    case PAD.x:
      return inForklift ? 'KeyI' : 'KeyV';
    case PAD.y:
      return inForklift ? 'KeyP' : 'KeyC';
    case PAD.rb:
      return inForklift ? null : 'Digit2'; // magnet toggle (held KeyR in cab)
    case PAD.rt:
      return inForklift ? null : 'KeyE'; // held KeyG in cab
    case PAD.select:
      return inForklift ? null : 'Digit1'; // hands (held KeyT in cab)
    case PAD.start:
      return 'Escape';
    case PAD.l3:
      return inForklift ? 'KeyH' : null; // horn (held Shift on foot)
    case PAD.r3:
      return 'KeyC';
    default:
      return null;
  }
}

export interface GamepadHooks {
  /** True while the player is mounted in the forklift. */
  inForklift: () => boolean;
  /** True while a menu/sheet blocks gameplay (look must not accumulate). */
  gameplayBlocked: () => boolean;
  /** Connect/disconnect toast (already-localised text is the caller's job
   * only for the fixed strings; pad ids are shown trimmed). */
  onConnect: (id: string) => void;
  onDisconnect: () => void;
}

function dispatchKey(code: string, type: 'keydown' | 'keyup', shiftKey = false): void {
  window.dispatchEvent(
    new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true, shiftKey })
  );
}

/**
 * Start polling pads. Returns a stop function. Safe where the Gamepad API
 * is absent (older WebViews): it simply never sees a pad.
 */
export function startGamepad(hooks: GamepadHooks): () => void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return () => {};
  if (typeof navigator.getGamepads !== 'function') return () => {};

  let raf = 0;
  let stopped = false;
  let last = performance.now();
  let prevButtons = new Set<number>();
  let prevHeld = new Set<string>();
  let padOwnedMove = false;
  let announced = false;

  const releaseHeld = () => {
    for (const code of prevHeld) dispatchKey(code, 'keyup');
    prevHeld = new Set();
    prevButtons = new Set();
    if (padOwnedMove) {
      inputState.moveX = 0;
      inputState.moveY = 0;
      padOwnedMove = false;
    }
  };

  const onConnected = (e: GamepadEvent) => {
    announced = true;
    hooks.onConnect(e.gamepad.id);
  };
  const onDisconnected = () => {
    releaseHeld();
    if (announced) hooks.onDisconnect();
    announced = false;
  };
  window.addEventListener('gamepadconnected', onConnected);
  window.addEventListener('gamepaddisconnected', onDisconnected);

  const frame = (now: number) => {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let pad: Gamepad | null = null;
    try {
      for (const candidate of navigator.getGamepads()) {
        if (candidate?.connected) {
          pad = candidate;
          break;
        }
      }
    } catch {
      pad = null;
    }
    if (!pad) {
      if (prevHeld.size > 0 || padOwnedMove) releaseHeld();
      return;
    }
    // Some WebViews never fire gamepadconnected until a button is pressed;
    // announce on first sighting too, once.
    if (!announced) {
      announced = true;
      hooks.onConnect(pad.id);
    }

    const inForklift = hooks.inForklift();
    const snap = readPad(pad, prevButtons, inForklift);
    prevButtons = new Set(
      Array.from({ length: PAD.dpadRight + 1 }, (_, i) => i).filter((i) => btn(pad, i))
    );

    // Analog move: write only while deflected, and clear once on release,
    // so an idle pad never stomps the touch stick or WASD.
    if (snap.moveX !== 0 || snap.moveY !== 0) {
      inputState.moveX = snap.moveX;
      inputState.moveY = snap.moveY;
      padOwnedMove = true;
    } else if (padOwnedMove) {
      inputState.moveX = 0;
      inputState.moveY = 0;
      padOwnedMove = false;
    }

    // Right-stick look, gated so it cannot pile up behind a menu and snap
    // the camera when the menu closes.
    if (!hooks.gameplayBlocked() && (snap.lookX !== 0 || snap.lookY !== 0)) {
      inputState.lookDeltaX += snap.lookX * PAD_LOOK_PX_PER_SEC * dt;
      inputState.lookDeltaY += snap.lookY * PAD_LOOK_PX_PER_SEC * dt;
    }

    // Held-button edges as synthetic keys.
    for (const code of snap.heldKeys) {
      if (!prevHeld.has(code)) dispatchKey(code, 'keydown');
    }
    for (const code of prevHeld) {
      if (!snap.heldKeys.has(code)) dispatchKey(code, 'keyup');
    }
    prevHeld = new Set(snap.heldKeys);

    // One-shot presses.
    for (const button of snap.pressed) {
      if (
        hooks.gameplayBlocked() &&
        (button === PAD.dpadDown ||
          button === PAD.dpadUp ||
          button === PAD.dpadLeft ||
          button === PAD.dpadRight)
      ) {
        // Menu focus navigation (the modal focus trap listens for Tab).
        // Gated to menus so D-pad walking never arms a HUD button.
        const back = button === PAD.dpadUp || button === PAD.dpadLeft;
        dispatchKey('Tab', 'keydown', back);
        dispatchKey('Tab', 'keyup', back);
        continue;
      }
      if (button === PAD.a && hooks.gameplayBlocked()) {
        // In a menu, A presses the focused control (synthetic Enter does
        // not click buttons). With nothing focused yet (title screen),
        // A focuses the first visible button so a pad-only player can
        // start navigating. In the yard, A is the action button (E).
        const el = document.activeElement;
        if (
          el instanceof HTMLElement &&
          el !== document.body &&
          (el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button')
        ) {
          el.click();
        } else {
          const first = Array.from(
            document.querySelectorAll<HTMLElement>('button:not([disabled])')
          ).find((b) => b.offsetParent !== null);
          first?.focus({ preventScroll: true });
        }
        continue;
      }
      const code = padPressKey(button, inForklift);
      if (code) {
        dispatchKey(code, 'keydown');
        dispatchKey(code, 'keyup');
      }
    }
  };
  raf = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('gamepadconnected', onConnected);
    window.removeEventListener('gamepaddisconnected', onDisconnected);
    releaseHeld();
  };
}

/** Short, friendly pad name for the connect toast. */
export function padDisplayName(id: string): string {
  const cleaned = id.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned || 'Controller';
}
