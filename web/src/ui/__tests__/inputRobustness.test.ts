import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyHeldPointers,
  clearHeldInputs,
  inputState,
  type HeldPointerControl,
} from '../../input/inputState';
import { readSource } from './readSource';

/**
 * Input robustness (2026-12-27): held-key auto-repeat must not re-fire
 * one-shot actions, alt-tab/app-switch must not leave keys stuck, the
 * forklift HUD honours left-handed mode, and forklift multi-touch buttons
 * compose per pointer instead of self-cancelling.
 */
describe('forklift multi-touch axes compose per pointerId', () => {
  const held = new Map<number, HeldPointerControl>();
  const press = (id: number, control: HeldPointerControl) => {
    held.set(id, control);
    applyHeldPointers(held);
  };
  const release = (id: number) => {
    held.delete(id);
    applyHeldPointers(held);
  };

  beforeEach(() => {
    held.clear();
    clearHeldInputs();
  });

  it('releasing REV restores a still-held FWD instead of zeroing the axis', () => {
    press(1, { kind: 'axis', axis: 'moveY', value: 1 }); // FWD
    expect(inputState.moveY).toBe(1);
    press(2, { kind: 'axis', axis: 'moveY', value: -1 }); // REV too: cancel
    expect(inputState.moveY).toBe(0);
    release(2);
    expect(inputState.moveY).toBe(1); // FWD never let go
    release(1);
    expect(inputState.moveY).toBe(0);
  });

  it('steering composes the same way and clamps duplicate presses', () => {
    press(1, { kind: 'axis', axis: 'moveX', value: -1 }); // LEFT
    press(2, { kind: 'axis', axis: 'moveX', value: 1 }); // RIGHT
    expect(inputState.moveX).toBe(0);
    release(1);
    expect(inputState.moveX).toBe(1);
    press(3, { kind: 'axis', axis: 'moveX', value: 1 }); // second finger, same button
    expect(inputState.moveX).toBe(1);
    release(2);
    expect(inputState.moveX).toBe(1); // still held by pointer 3
    release(3);
    expect(inputState.moveX).toBe(0);
  });

  it('drive and hydraulics held together do not cancel each other', () => {
    press(1, { kind: 'axis', axis: 'moveY', value: 1 }); // FWD
    press(2, { kind: 'flag', key: 'forkRaise' }); // RAISE
    press(3, { kind: 'flag', key: 'brake' });
    expect(inputState.moveY).toBe(1);
    expect(inputState.forkRaise).toBe(true);
    expect(inputState.brake).toBe(true);
    release(2);
    expect(inputState.forkRaise).toBe(false);
    expect(inputState.moveY).toBe(1); // releasing RAISE keeps driving
    expect(inputState.brake).toBe(true);
  });

  it('two pointers on one flag: releasing one keeps it held', () => {
    press(1, { kind: 'flag', key: 'forkLower' });
    press(2, { kind: 'flag', key: 'forkLower' });
    release(1);
    expect(inputState.forkLower).toBe(true);
    release(2);
    expect(inputState.forkLower).toBe(false);
  });

  it('keyboard fields are untouched by touch recompute', () => {
    inputState.keyForward = true;
    press(1, { kind: 'axis', axis: 'moveY', value: -1 });
    release(1);
    expect(inputState.keyForward).toBe(true);
  });

  it('touch recompute does not stomp a flag held via keyboard', () => {
    inputState.forkRaise = true; // R held on a hybrid device
    press(1, { kind: 'flag', key: 'brake' });
    expect(inputState.forkRaise).toBe(true);
    release(1);
    expect(inputState.brake).toBe(false);
    expect(inputState.forkRaise).toBe(true);
  });
});

describe('clearHeldInputs (blur / hidden page)', () => {
  it('clears keys, axes, flags, sprint and look deltas', () => {
    Object.assign(inputState, {
      moveX: 1,
      moveY: -1,
      lookDeltaX: 40,
      lookDeltaY: -12,
      sprint: true,
      keyForward: true,
      keyBackward: true,
      keyLeft: true,
      keyRight: true,
      forkRaise: true,
      forkLower: true,
      mastTiltFwd: true,
      mastTiltBack: true,
      brake: true,
    });
    clearHeldInputs();
    expect(Object.values(inputState).every((v) => v === 0 || v === false)).toBe(true);
  });
});

describe('wiring: repeat guard, blur clear, left-handed forklift', () => {
  it('TouchHud ignores auto-repeat for actions in both modes', async () => {
    const src = await readSource('../TouchHud.tsx');
    // One guard in the mounted branch, one on foot; held keys set before them.
    expect(src.match(/if \(e\.repeat\) return;/g)).toHaveLength(2);
    expect(src.indexOf('inputState.forkRaise = true')).toBeLessThan(
      src.indexOf('if (e.repeat) return;')
    );
  });

  it('TouchHud and ForkliftHud clear held input on blur and hidden page', async () => {
    for (const f of ['../TouchHud.tsx', '../ForkliftHud.tsx']) {
      const src = await readSource(f);
      expect(src).toContain("window.addEventListener('blur', clear)");
      expect(src).toContain("document.addEventListener('visibilitychange', onVisibility)");
      expect(src).toContain("document.visibilityState === 'hidden'");
    }
    const touch = await readSource('../TouchHud.tsx');
    expect(touch).toContain('clearHeldInputs()');
    const fork = await readSource('../ForkliftHud.tsx');
    expect(fork).toContain('heldPointersRef.current.clear()');
    expect(fork).toContain('heldPointersRef.current.set(e.pointerId, control)');
    expect(fork).toContain('heldPointersRef.current.delete(e.pointerId)');
  });

  it('forklift HUD swaps drive/hydraulic clusters in left-handed mode', async () => {
    const fork = await readSource('../ForkliftHud.tsx');
    expect(fork).toContain('s.settings.leftHandedHud');
    expect(fork).toContain("leftHandedHud ? 'left-handed' : ''");
    // Mounted TouchHud branch carries the class too (look-pad mirrors).
    const touch = await readSource('../TouchHud.tsx');
    expect(touch.match(/leftHandedHud \? 'left-handed'/g)).toHaveLength(2);

    const css = await readSource('../../styles.css');
    expect(css).toContain('.forklift-hud-overlay.left-handed .drive-cluster');
    expect(css).toContain('.forklift-hud-overlay.left-handed .hydraulic-cluster');
    expect(css).toContain('"hydro drive"'); // narrow layout swaps areas too
  });
});
