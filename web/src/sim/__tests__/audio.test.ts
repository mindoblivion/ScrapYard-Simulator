import { describe, expect, it } from 'vitest';
import { canPlayAudio, shouldPlayDelayedAudio, shouldReplaceAudioBusesOnResume, sliderToGain } from '../audio';
import { replaceAudioBus } from '../audioBus';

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
  it('rebuilds audio buses only when host background muting actually suspended them', () => {
    expect(shouldReplaceAudioBusesOnResume(true)).toBe(true);
    expect(shouldReplaceAudioBusesOnResume(false)).toBe(false);
  });

  it('disconnects the previous output bus so pre-background oscillator nodes cannot leak on resume', () => {
    let previousDisconnected = false;
    let nextConnectedTo: unknown = null;
    let nextGain = -1;
    const previous = {
      disconnect: () => { previousDisconnected = true; },
    } as unknown as GainNode;
    const next = {
      gain: { setValueAtTime: (value: number) => { nextGain = value; } },
      connect: (destination: unknown) => { nextConnectedTo = destination; },
    } as unknown as GainNode;
    const destination = {} as AudioNode;
    const context = {
      currentTime: 12,
      createGain: () => next,
    } as unknown as AudioContext;

    const result = replaceAudioBus(context, previous, destination, 0.42);

    expect(previousDisconnected).toBe(true);
    expect(result).toBe(next);
    expect(nextConnectedTo).toBe(destination);
    expect(nextGain).toBeCloseTo(0.42);
  });

  it('clamps invalid replacement bus gain to silence', () => {
    let nextGain = -1;
    const next = {
      gain: { setValueAtTime: (value: number) => { nextGain = value; } },
      connect: () => undefined,
    } as unknown as GainNode;
    const context = { currentTime: 0, createGain: () => next } as unknown as AudioContext;

    replaceAudioBus(context, null, {} as AudioNode, Number.NaN);
    expect(nextGain).toBe(0);
  });

  it('does not schedule or replay delayed SFX at zero volume', () => {
    expect(canPlayAudio(true, false, 0)).toBe(false);
    expect(canPlayAudio(true, false, 0.01)).toBe(true);
    expect(shouldPlayDelayedAudio(4, 4, true, false, 0)).toBe(false);
    expect(shouldPlayDelayedAudio(4, 4, true, false, 0.01)).toBe(true);
  });

  it('invalidates delayed SFX callbacks across background and mute transitions', () => {
    expect(shouldPlayDelayedAudio(4, 4, true, false)).toBe(true);
    expect(shouldPlayDelayedAudio(4, 5, true, false)).toBe(false);
    expect(shouldPlayDelayedAudio(4, 4, true, true)).toBe(false);
    expect(shouldPlayDelayedAudio(4, 4, false, false)).toBe(false);
  });

});
