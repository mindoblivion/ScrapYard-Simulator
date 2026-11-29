export type ParticleBurstKind = 'sparks' | 'embers' | 'dust' | 'cash';

export interface ParticleBurstRequest {
  kind: ParticleBurstKind;
  origin: [number, number, number];
  count: number;
}

const pendingBursts: ParticleBurstRequest[] = [];

export function emitParticles(
  kind: ParticleBurstKind,
  origin: [number, number, number],
  count = 12
) {
  if (pendingBursts.length >= 24) {
    pendingBursts.shift();
  }
  pendingBursts.push({ kind, origin: [...origin], count });
}

export function drainPendingParticleBursts(): ParticleBurstRequest[] {
  if (pendingBursts.length === 0) return [];
  return pendingBursts.splice(0, pendingBursts.length);
}
