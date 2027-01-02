import { describe, expect, it } from 'vitest';
import {
  PAD,
  applyDeadzone,
  padDisplayName,
  padPressKey,
  readPad,
} from '../gamepad';

const pad = (axes: number[] = [0, 0, 0, 0], down: number[] = []) => ({
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({
    pressed: down.includes(i),
    value: down.includes(i) ? 1 : 0,
  })),
});
const none = new Set<number>();

describe('gamepad deadzone', () => {
  it('centres a resting / drifting stick', () => {
    expect(applyDeadzone(0.05, -0.1)).toEqual({ x: 0, y: 0 });
    expect(applyDeadzone(0, 0)).toEqual({ x: 0, y: 0 });
  });
  it('rescales past the deadzone and clamps at full deflection', () => {
    const half = applyDeadzone(0.59, 0);
    expect(half.x).toBeGreaterThan(0.4);
    expect(half.x).toBeLessThan(0.6);
    expect(applyDeadzone(1, 1).x).toBeLessThanOrEqual(1);
    expect(Math.hypot(applyDeadzone(1, 1).x, applyDeadzone(1, 1).y)).toBeCloseTo(1);
  });
  it('survives NaN axes from a flaky pad', () => {
    expect(applyDeadzone(Number.NaN, 0)).toEqual({ x: 0, y: 0 });
  });
});

describe('gamepad mapping', () => {
  it('left stick up is forward, right stick is look', () => {
    const s = readPad(pad([0, -1, 1, 0]), none, false);
    expect(s.moveY).toBeCloseTo(1);
    expect(s.moveX).toBe(0);
    expect(s.lookX).toBeCloseTo(1);
    expect(s.active).toBe(true);
  });
  it('idle pad is inactive and holds nothing (touch/keyboard untouched)', () => {
    const s = readPad(pad(), none, false);
    expect(s.active).toBe(false);
    expect(s.heldKeys.size).toBe(0);
    expect(s.pressed.size).toBe(0);
  });
  it('d-pad walks at full deflection', () => {
    const s = readPad(pad([0, 0, 0, 0], [PAD.dpadLeft, PAD.dpadUp]), none, false);
    expect(s.moveX).toBe(-1);
    expect(s.moveY).toBe(1);
  });
  it('stick pushed to the edge runs, like the touch stick', () => {
    expect(readPad(pad([0, -1, 0, 0]), none, false).heldKeys.has('ShiftLeft')).toBe(true);
    expect(readPad(pad([0, -0.5, 0, 0]), none, false).heldKeys.has('ShiftLeft')).toBe(false);
  });
  it('pressed is an edge, not a level', () => {
    const first = readPad(pad([0, 0, 0, 0], [PAD.a]), none, false);
    expect(first.pressed.has(PAD.a)).toBe(true);
    const held = readPad(pad([0, 0, 0, 0], [PAD.a]), new Set([PAD.a]), false);
    expect(held.pressed.size).toBe(0);
  });
  it('analog triggers count as pressed past the threshold', () => {
    const p = pad();
    p.buttons[PAD.lt] = { pressed: false, value: 0.8 };
    expect(readPad(p, none, false).heldKeys.has('ShiftLeft')).toBe(true);
  });
  it('forklift shoulders hold fork/brake/tilt keys instead of sprint', () => {
    const s = readPad(pad([0, 0, 0, 0], [PAD.lb, PAD.rb, PAD.lt, PAD.rt, PAD.select]), none, true);
    expect([...s.heldKeys].sort()).toEqual(['KeyF', 'KeyG', 'KeyR', 'KeyT', 'Space']);
  });
});

describe('gamepad one-shot keys', () => {
  it('on foot: A use, B back, X inspect, Y camera, RB magnet, Start pause', () => {
    expect(padPressKey(PAD.a, false)).toBe('KeyE');
    expect(padPressKey(PAD.b, false)).toBe('Escape');
    expect(padPressKey(PAD.x, false)).toBe('KeyV');
    expect(padPressKey(PAD.y, false)).toBe('KeyC');
    expect(padPressKey(PAD.rb, false)).toBe('Digit2');
    expect(padPressKey(PAD.select, false)).toBe('Digit1');
    expect(padPressKey(PAD.start, false)).toBe('Escape');
  });
  it('in the cab: B exits, X engine, Y parking brake, L3 horn', () => {
    expect(padPressKey(PAD.b, true)).toBe('KeyQ');
    expect(padPressKey(PAD.x, true)).toBe('KeyI');
    expect(padPressKey(PAD.y, true)).toBe('KeyP');
    expect(padPressKey(PAD.l3, true)).toBe('KeyH');
    // Held cab controls must not also fire a one-shot.
    expect(padPressKey(PAD.rb, true)).toBeNull();
    expect(padPressKey(PAD.rt, true)).toBeNull();
    expect(padPressKey(PAD.select, true)).toBeNull();
  });
  it('every mapped key is a code the keyboard handler understands', () => {
    const known = new Set([
      'KeyE', 'KeyV', 'KeyC', 'KeyQ', 'KeyI', 'KeyP', 'KeyH',
      'Digit1', 'Digit2', 'Escape',
    ]);
    for (let b = 0; b <= PAD.dpadRight; b += 1) {
      for (const cab of [false, true]) {
        const code = padPressKey(b, cab);
        if (code) expect(known.has(code), `${b}/${cab} -> ${code}`).toBe(true);
      }
    }
  });
});

describe('pad display name', () => {
  it('trims vendor noise and caps length', () => {
    expect(padDisplayName('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)')).toBe(
      'Xbox Wireless Controller'
    );
    expect(padDisplayName('')).toBe('Controller');
    expect(padDisplayName('x'.repeat(80)).length).toBeLessThanOrEqual(43);
  });
});
