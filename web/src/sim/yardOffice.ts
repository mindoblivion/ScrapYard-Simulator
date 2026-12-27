/**
 * Yard office money decisions: the capital layer the yard was missing once the
 * upgrade tree is bought out.
 *
 *  - Loan: borrow up to $4,000 at 12% flat, repaid automatically at the shift
 *    bell. Cash now, a smaller take-home for the next ten shifts.
 *  - Bulk lot: one seeded auction lot per day, priced at ~58% of its estimated
 *    resale. Cheap tonnage, but you buy it blind: one piece is usually dirty.
 *  - Maintenance contract: pay to bring every machine back to 100% condition
 *    at a discount versus servicing each station by hand.
 *
 * Pure: the store applies the cash/items, this module decides the numbers.
 */
import { MATERIAL_REGISTRY, type MetalGradeId } from './materials';

/* ------------------------------------------------------------------ */
/* Loan                                                                */
/* ------------------------------------------------------------------ */

export interface LoanState {
  /** Cash originally borrowed. */
  principal: number;
  /** What is still owed (principal + flat interest). */
  owed: number;
  /** Deducted at each shift bell. */
  paymentPerShift: number;
}

export const LOAN_MAX = 4000;
export const LOAN_MIN = 1000;
export const LOAN_INTEREST = 0.12;
export const LOAN_TERM_SHIFTS = 10;

export function createLoan(amount: number): LoanState | null {
  const a = Math.round(amount);
  if (!Number.isFinite(a) || a < LOAN_MIN || a > LOAN_MAX) return null;
  const owed = Math.round(a * (1 + LOAN_INTEREST));
  const paymentPerShift = Math.ceil(owed / LOAN_TERM_SHIFTS / 5) * 5;
  return { principal: a, owed, paymentPerShift };
}

export function normalizeLoan(raw: unknown): LoanState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<LoanState>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
  // A restored loan can never exceed the printed terms (max principal plus
  // flat interest), however corrupt the save that carried it.
  const maxOwed = Math.ceil(LOAN_MAX * (1 + LOAN_INTEREST));
  const owed = Math.min(maxOwed, Math.round(Math.min(n(r.owed), maxOwed) * 100) / 100);
  if (owed <= 0) return null;
  return {
    principal: Math.min(LOAN_MAX, Math.round(n(r.principal))),
    owed,
    paymentPerShift: Math.max(5, Math.min(maxOwed, Math.round(n(r.paymentPerShift)))),
  };
}

/** What the bell takes this shift (never more than what is owed). */
export function loanPaymentDue(loan: LoanState | null): number {
  if (!loan) return 0;
  const owed = Number.isFinite(loan.owed) ? Math.max(0, loan.owed) : 0;
  const payment = Number.isFinite(loan.paymentPerShift) ? Math.max(0, loan.paymentPerShift) : 0;
  return Math.min(owed, payment);
}

/** Loan after a shift's payment; null once it is paid off. */
export function applyLoanPayment(loan: LoanState | null): LoanState | null {
  if (!loan) return null;
  const next = Math.round((loan.owed - loanPaymentDue(loan)) * 100) / 100;
  return next > 0.005 ? { ...loan, owed: next } : null;
}

/* ------------------------------------------------------------------ */
/* Bulk lot auction                                                    */
/* ------------------------------------------------------------------ */

export interface BulkLotPiece {
  grade: MetalGradeId;
  weightKg: number;
  contaminationRate: number;
}

export interface BulkLotOffer {
  id: string;
  day: number;
  title: string;
  price: number;
  pieces: BulkLotPiece[];
  totalWeightKg: number;
  /** Base-price resale estimate, before market multipliers. */
  estimatedResale: number;
  /** Pieces carrying contamination (the gamble). */
  dirtyPieces: number;
}

const LOT_TITLES = [
  'Mixed yard lot',
  'Estate cleanout',
  'Shop teardown',
  'Contractor surplus',
  'Warehouse clearout',
];

/** Bulk-lot grade pool; estate crates draw from the same pool/day gates. */
export const LOT_GRADES: Array<{ grade: MetalGradeId; fromDay: number; weight: [number, number] }> = [
  { grade: 'ferrous_steel', fromDay: 1, weight: [18, 42] },
  { grade: 'aluminum_sheet', fromDay: 1, weight: [6, 16] },
  { grade: 'aluminum_can', fromDay: 1, weight: [4, 10] },
  { grade: 'copper_pipe', fromDay: 1, weight: [3, 9] },
  { grade: 'brass_valve', fromDay: 1, weight: [2, 6] },
  { grade: 'insulated_copper_wire', fromDay: 2, weight: [4, 12] },
  { grade: 'stainless_steel', fromDay: 3, weight: [8, 20] },
  { grade: 'copper_radiator', fromDay: 5, weight: [5, 12] },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One deterministic auction lot per day; bigger reputation draws bigger lots. */
export function bulkLotForDay(day: number, reputation: number): BulkLotOffer {
  const d = Math.min(1_000_000, Math.max(1, Math.floor(Number.isFinite(day) ? day : 1)));
  const rnd = mulberry32(d * 7919 + 101);
  const pool = LOT_GRADES.filter((g) => d >= g.fromDay);
  const pieceCount = 5 + Math.floor(rnd() * 5) + (reputation >= 25 ? 2 : 0);
  const pieces: BulkLotPiece[] = [];
  for (let i = 0; i < pieceCount; i += 1) {
    const g = pool[Math.floor(rnd() * pool.length)];
    const weight = Math.round((g.weight[0] + rnd() * (g.weight[1] - g.weight[0])) * 10) / 10;
    pieces.push({ grade: g.grade, weightKg: weight, contaminationRate: 0 });
  }
  // One dirty piece: the buyer is gambling on what is under the paint.
  const dirtyIdx = Math.floor(rnd() * pieces.length);
  pieces[dirtyIdx] = {
    ...pieces[dirtyIdx],
    contaminationRate: Math.round((0.08 + rnd() * 0.22) * 100) / 100,
  };
  const totalWeightKg = Math.round(pieces.reduce((a, p) => a + p.weightKg, 0) * 10) / 10;
  const estimatedResale = Math.round(
    pieces.reduce((a, p) => {
      const base = MATERIAL_REGISTRY[p.grade].basePricePerKg * p.weightKg;
      return a + base * (1 - p.contaminationRate * 0.5);
    }, 0) * 100
  ) / 100;
  const price = Math.max(120, Math.round((estimatedResale * 0.58) / 10) * 10);
  return {
    id: `lot_d${d}`,
    day: d,
    title: LOT_TITLES[Math.floor(rnd() * LOT_TITLES.length)],
    price,
    pieces,
    totalWeightKg,
    estimatedResale,
    dirtyPieces: 1,
  };
}

/**
 * Validate a bulk lot from a save/import. Returns null for anything that
 * could mint cash (negative/non-finite price) or crash material lookups
 * (unknown grade); totals are recomputed from the pieces, never trusted.
 */
export function normalizeBulkLot(raw: unknown): BulkLotOffer | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<BulkLotOffer>;
  if (!Array.isArray(r.pieces) || r.pieces.length === 0 || r.pieces.length > 24) return null;
  const pieces: BulkLotPiece[] = [];
  for (const p of r.pieces) {
    if (!p || typeof p !== 'object') return null;
    const piece = p as Partial<BulkLotPiece>;
    if (typeof piece.grade !== 'string' || !(piece.grade in MATERIAL_REGISTRY)) return null;
    if (typeof piece.weightKg !== 'number' || !Number.isFinite(piece.weightKg) ||
        piece.weightKg <= 0 || piece.weightKg > 500) return null;
    const contamination =
      typeof piece.contaminationRate === 'number' && Number.isFinite(piece.contaminationRate)
        ? Math.max(0, Math.min(1, piece.contaminationRate))
        : 0;
    const weightKg = Math.round(piece.weightKg * 10) / 10;
    if (weightKg <= 0) return null; // rounds to a zero-weight piece
    pieces.push({
      grade: piece.grade as MetalGradeId,
      weightKg,
      contaminationRate: Math.round(contamination * 100) / 100,
    });
  }
  if (typeof r.price !== 'number' || !Number.isFinite(r.price) || r.price <= 0 || r.price > 100000) return null;
  if (Math.round(r.price * 100) / 100 <= 0) return null; // sub-cent price = free lot
  const totalWeightKg = Math.round(pieces.reduce((a, p) => a + p.weightKg, 0) * 10) / 10;
  const estimatedResale = Math.round(
    pieces.reduce((a, p) => a + MATERIAL_REGISTRY[p.grade].basePricePerKg * p.weightKg * (1 - p.contaminationRate * 0.5), 0) * 100
  ) / 100;
  return {
    id: typeof r.id === 'string' && r.id ? r.id.slice(0, 64) : 'lot_saved',
    day: typeof r.day === 'number' && Number.isFinite(r.day)
      ? Math.min(1_000_000, Math.max(1, Math.floor(r.day)))
      : 1,
    title: typeof r.title === 'string' && r.title ? r.title.slice(0, 80) : 'Mixed yard lot',
    price: Math.round(r.price * 100) / 100,
    pieces,
    totalWeightKg,
    estimatedResale,
    dirtyPieces: pieces.filter((p) => p.contaminationRate > 0).length,
  };
}

/* ------------------------------------------------------------------ */
/* Maintenance contract                                                */
/* ------------------------------------------------------------------ */

/** $4 per missing condition point, $40 minimum (nothing to do = 0). */
export function maintenanceContractCost(conditions: number[]): number {
  const missing = conditions.reduce(
    // A non-finite condition is unknown, not "destroyed": it adds no cost
    // (and must never turn the whole quote NaN).
    (a, c) => a + (Number.isFinite(c) ? Math.max(0, 100 - Math.max(0, Math.min(100, c))) : 0),
    0
  );
  if (missing <= 0) return 0;
  return Math.max(40, Math.round(missing * 4));
}
