import { afterEach, describe, expect, it } from 'vitest';
import { drainPendingParticleBursts, emitParticles } from '../particleEvents';

afterEach(() => {
  drainPendingParticleBursts();
});

describe('particle event queue', () => {
  it('caps each burst at the renderer pool capacity', () => {
    emitParticles('sparks', [1, 2, 3], 10000);
    expect(drainPendingParticleBursts()).toEqual([
      { kind: 'sparks', origin: [1, 2, 3], count: 64 },
    ]);
  });

  it('ignores empty, negative and non-finite burst counts', () => {
    emitParticles('dust', [0, 0, 0], 0);
    emitParticles('dust', [0, 0, 0], -3);
    emitParticles('dust', [0, 0, 0], Number.NaN);
    expect(drainPendingParticleBursts()).toEqual([]);
  });

  it('sanitizes non-finite origins before they reach the renderer', () => {
    emitParticles('embers', [Number.NaN, Number.POSITIVE_INFINITY, -2], 4);
    expect(drainPendingParticleBursts()).toEqual([
      { kind: 'embers', origin: [0, 0, -2], count: 4 },
    ]);
  });

  it('does not let an invalid event evict a valid request from a full queue', () => {
    for (let i = 0; i < 24; i += 1) emitParticles('cash', [i, 0, 0], 1);
    emitParticles('dust', [99, 0, 0], Number.NaN);
    const queued = drainPendingParticleBursts();
    expect(queued).toHaveLength(24);
    expect(queued[0].origin[0]).toBe(0);
    expect(queued[23].origin[0]).toBe(23);
  });

  it('bounds queued burst requests under event storms', () => {
    for (let i = 0; i < 40; i += 1) emitParticles('cash', [i, 0, 0], 1);
    const queued = drainPendingParticleBursts();
    expect(queued).toHaveLength(24);
    expect(queued[0].origin[0]).toBe(16);
    expect(queued[23].origin[0]).toBe(39);
  });
});
