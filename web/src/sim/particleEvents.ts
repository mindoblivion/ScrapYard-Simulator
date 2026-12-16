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
  // Validate before applying queue pressure: a malformed event must not
  // evict a valid pending burst when the queue is already full.
  // The renderer owns a fixed 64-slot pool, so requests cannot exceed it.
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.min(64, Math.floor(count)))
    : 0;
  if (safeCount === 0) return;
  const safeOrigin: [number, number, number] = [
    Number.isFinite(origin[0]) ? origin[0] : 0,
    Number.isFinite(origin[1]) ? origin[1] : 0,
    Number.isFinite(origin[2]) ? origin[2] : 0,
  ];
  if (pendingBursts.length >= 24) pendingBursts.shift();
  pendingBursts.push({ kind, origin: safeOrigin, count: safeCount });
}

export function drainPendingParticleBursts(): ParticleBurstRequest[] {
  if (pendingBursts.length === 0) return [];
  return pendingBursts.splice(0, pendingBursts.length);
}
