import { describe, expect, it } from 'vitest';
import { canPlayAudio, sliderToGain } from '../audio';

describe('procedural audio lifecycle', () => {
  it('allows sound when enabled and in the foreground', () => {
    expect(canPlayAudio(true, false)).toBe(true);
  });

  it('blocks delayed sound effects while the host is backgrounded', () => {
    expect(canPlayAudio(true, true)).toBe(false);
  });

  it('blocks sound when the player disables audio', () => {
    expect(canPlayAudio(false, false)).toBe(false);
    expect(canPlayAudio(false, true)).toBe(false);
  });

  it('keeps slider gain perceptual and bounded', () => {
    expect(sliderToGain(0)).toBe(0);
    expect(sliderToGain(0.5)).toBe(0.25);
    expect(sliderToGain(1)).toBe(1);
    expect(sliderToGain(-1)).toBe(0);
    expect(sliderToGain(2)).toBe(1);
    expect(sliderToGain(Number.NaN)).toBe(0);
    expect(sliderToGain(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
