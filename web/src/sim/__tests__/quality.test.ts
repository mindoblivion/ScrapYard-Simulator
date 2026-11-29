import { describe, expect, it } from 'vitest';
import {
  adaptiveDprStep,
  detectDeviceTier,
  resetDeviceTierCache,
  resolveGraphicsProfile,
} from '../quality';

describe('graphics quality profiles', () => {
  it('gives the low tier the cheapest settings', () => {
    const low = resolveGraphicsProfile('low', 'high');
    expect(low.tier).toBe('low');
    expect(low.shadows).toBe(false);
    expect(low.postProcessing).toBe(false);
    expect(low.environmentLighting).toBe(false);
    expect(low.antialias).toBe(false);
    expect(low.maxDpr).toBeLessThanOrEqual(1);
  });

  it('keeps the full effect stack on the high tier', () => {
    const high = resolveGraphicsProfile('high', 'low');
    expect(high.tier).toBe('high');
    expect(high.shadows).toBe('soft');
    expect(high.postProcessing).toBe(true);
    expect(high.postSamples).toBeGreaterThan(0);
    expect(high.antialias).toBe(true);
  });

  it('orders cost monotonically from low to high', () => {
    const low = resolveGraphicsProfile('low', 'low');
    const medium = resolveGraphicsProfile('medium', 'low');
    const high = resolveGraphicsProfile('high', 'low');
    expect(low.shadowMapSize).toBeLessThan(medium.shadowMapSize);
    expect(medium.shadowMapSize).toBeLessThan(high.shadowMapSize);
    expect(low.maxDpr).toBeLessThan(medium.maxDpr);
    expect(medium.maxDpr).toBeLessThan(high.maxDpr);
    expect(medium.postBlur).toBeLessThan(high.postBlur);
  });

  it('follows the detected device tier in auto mode', () => {
    expect(resolveGraphicsProfile('auto', 'medium').tier).toBe('medium');
    expect(resolveGraphicsProfile('auto', 'low').tier).toBe('low');
  });
});

describe('adaptive resolution', () => {
  it('holds the pixel ratio while frames fit the budget', () => {
    expect(adaptiveDprStep(1.5, 16, 60, 0.85)).toBe(1.5);
  });

  it('steps down when frames overrun the budget', () => {
    expect(adaptiveDprStep(1.5, 40, 60, 0.85)).toBe(1.35);
  });

  it('never drops below the profile minimum', () => {
    expect(adaptiveDprStep(0.9, 120, 60, 0.85)).toBe(0.85);
  });

  it('leaves a capped 30 FPS run alone when it is holding the cap', () => {
    expect(adaptiveDprStep(1, 33.3, 30, 0.6)).toBe(1);
  });
});

describe('device tier detection', () => {
  it('resolves to a usable tier without a GPU', () => {
    resetDeviceTierCache();
    expect(['low', 'medium', 'high']).toContain(detectDeviceTier());
  });
});
