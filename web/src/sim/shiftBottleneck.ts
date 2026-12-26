/**
 * Shift Bottleneck readout (Wave A identity): "Where the yard choked."
 *
 * Pure derivation from numbers the shift already tracks truthfully:
 * kg sold at the scale, money spent buying, and the player-owned stock
 * still sitting in each stage at the bell. No new counters, no save-shape
 * risk: the readout is computed once in endCurrentShift and stored as an
 * optional field on the End-of-Day summary (sanitized on load).
 *
 * The suggestion is exactly one plain-language fix, chosen by the biggest
 * pile-up relative to what actually sold. Printed numbers are the real
 * tracked numbers; kg-per-minute uses the nominal 4-minute shift clock
 * and is labelled as such in the UI.
 */

export type BottleneckKind =
  | 'quiet'
  | 'bought_not_sold'
  | 'scale_unsold'
  | 'finished_pileup'
  | 'sorted_pileup'
  | 'loose_pileup'
  | 'kept_up';

export interface BottleneckStageKg {
  /** Player-owned loose scrap in the yard (not sorted, not finished). */
  loose: number;
  /** Sorted into matching bins, waiting for the scale. */
  sorted: number;
  /** Finished stock: bales, parts, ingots, crusher output. */
  finished: number;
  /** Sitting on the scale, unsold at the bell. */
  onScale: number;
  /** A seller's lot still waiting at the gate (not bought). */
  gateWaiting: number;
}

export interface ShiftBottleneck {
  kind: BottleneckKind;
  kgSold: number;
  /** kgSold over the nominal 4-minute shift clock. */
  kgPerShiftMinute: number;
  salesCount: number;
  /** Player-owned kg still in the yard at the bell (gate lot excluded). */
  pileupKg: number;
  pileupPieces: number;
  stages: BottleneckStageKg;
  /** The stage the suggestion points at (kg), 0 when none. */
  chokeKg: number;
}

export interface BottleneckItem {
  zone: string;
  weightKg: number;
  owner?: string;
}

export interface BottleneckInput {
  kgSold: number;
  itemsSoldCount: number;
  scrapPurchases: number;
  vehiclePurchases: number;
  items: readonly BottleneckItem[];
  /** Nominal shift length in minutes (SHIFT_DURATION_SECONDS / 60). */
  shiftMinutes?: number;
}

const FINISHED_ZONES = new Set([
  'bale_storage',
  'parts_rack',
  'crusher_output',
  'foundry_ingot_pallet',
]);

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function nonNeg(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0;
}

export function computeShiftBottleneck(input: BottleneckInput): ShiftBottleneck {
  const kgSold = round1(nonNeg(input.kgSold));
  const minutes = Math.max(1, nonNeg(input.shiftMinutes) || 4);
  const stages: BottleneckStageKg = {
    loose: 0,
    sorted: 0,
    finished: 0,
    onScale: 0,
    gateWaiting: 0,
  };
  let pileupPieces = 0;
  for (const item of input.items ?? []) {
    const kg = nonNeg(item?.weightKg);
    if (item?.owner === 'customer_offer' || item?.zone === 'receiving') {
      stages.gateWaiting += kg;
      continue;
    }
    pileupPieces += 1;
    if (item?.zone === 'scale') stages.onScale += kg;
    else if (item?.zone === 'bin') stages.sorted += kg;
    else if (FINISHED_ZONES.has(item?.zone)) stages.finished += kg;
    else stages.loose += kg; // yard, forks, charge pad: still in progress
  }
  for (const k of Object.keys(stages) as Array<keyof BottleneckStageKg>) {
    stages[k] = round1(stages[k]);
  }
  const pileupKg = round1(stages.loose + stages.sorted + stages.finished + stages.onScale);
  const bought = nonNeg(input.scrapPurchases) + nonNeg(input.vehiclePurchases);

  // One diagnosis, biggest choke first. Thresholds are relative to what
  // sold so a small early yard and a big late yard read the same way.
  let kind: BottleneckKind;
  let chokeKg = 0;
  if (kgSold <= 0 && bought <= 0 && pileupKg <= 0) {
    kind = 'quiet';
  } else if (kgSold <= 0 && bought > 0) {
    kind = 'bought_not_sold';
    chokeKg = pileupKg;
  } else if (stages.onScale > 0 && stages.onScale >= kgSold * 0.5) {
    kind = 'scale_unsold';
    chokeKg = stages.onScale;
  } else if (stages.finished >= 20 && stages.finished > kgSold * 0.5 && stages.finished >= stages.loose && stages.finished >= stages.sorted) {
    kind = 'finished_pileup';
    chokeKg = stages.finished;
  } else if (stages.sorted >= 20 && stages.sorted > kgSold * 0.5 && stages.sorted >= stages.loose) {
    kind = 'sorted_pileup';
    chokeKg = stages.sorted;
  } else if (stages.loose >= 30 && stages.loose > kgSold) {
    kind = 'loose_pileup';
    chokeKg = stages.loose;
  } else {
    kind = 'kept_up';
    chokeKg = pileupKg;
  }

  return {
    kind,
    kgSold,
    kgPerShiftMinute: round1(kgSold / minutes),
    salesCount: Math.floor(nonNeg(input.itemsSoldCount)),
    pileupKg,
    pileupPieces,
    stages,
    chokeKg: round1(chokeKg),
  };
}

const KINDS = new Set<BottleneckKind>([
  'quiet',
  'bought_not_sold',
  'scale_unsold',
  'finished_pileup',
  'sorted_pileup',
  'loose_pileup',
  'kept_up',
]);

/** Repair a saved readout; anything malformed drops the section, not the save. */
export function sanitizeShiftBottleneck(raw: unknown): ShiftBottleneck | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!KINDS.has(r.kind as BottleneckKind)) return undefined;
  const s = (r.stages ?? {}) as Record<string, unknown>;
  const stage = (k: string) => round1(Math.min(1e6, nonNeg(s[k])));
  return {
    kind: r.kind as BottleneckKind,
    kgSold: round1(Math.min(1e6, nonNeg(r.kgSold))),
    kgPerShiftMinute: round1(Math.min(1e6, nonNeg(r.kgPerShiftMinute))),
    salesCount: Math.floor(Math.min(1e6, nonNeg(r.salesCount))),
    pileupKg: round1(Math.min(1e6, nonNeg(r.pileupKg))),
    pileupPieces: Math.floor(Math.min(1e6, nonNeg(r.pileupPieces))),
    stages: {
      loose: stage('loose'),
      sorted: stage('sorted'),
      finished: stage('finished'),
      onScale: stage('onScale'),
      gateWaiting: stage('gateWaiting'),
    },
    chokeKg: round1(Math.min(1e6, nonNeg(r.chokeKg))),
  };
}
