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
  // Keep the producer contract bounded too: the renderer owns a fixed 64-slot
  // pool, so a malformed/high-volume event must never request unbounded work.
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.min(64, Math.floor(count)))
    : 0;
  if (safeCount === 0) return;
  const safeOrigin: [number, number, number] = [
    Number.isFinite(origin[0]) ? origin[0] : 0,
    Number.isFinite(origin[1]) ? origin[1] : 0,
    Number.isFinite(origin[2]) ? origin[2] : 0,
  ];
  pendingBursts.push({ kind, origin: safeOrigin, count: safeCount });
}

export function drainPendingParticleBursts(): ParticleBurstRequest[] {
  if (pendingBursts.length === 0) return [];
  return pendingBursts.splice(0, pendingBursts.length);
}
