/**
 * "Closing the Gate" Day Card (Wave 1): the settle-up stamp on the
 * end-of-shift report.
 *
 * Every number is a true ledger number, never invented:
 * - Income / costs / net are re-derived from the exact rows the report
 *   already prints (gross sales + bell bonus + challenge cash, minus
 *   purchases, operating costs, capital, upkeep, crew wage, loan), so the
 *   card's net always equals the summary's netProfit.
 * - Best sale and best machine come from add-only per-shift counters in
 *   ShiftDailyStats that started tracking with this feature. A shift that
 *   was already under way on an older save is flagged `partialTracking`
 *   so the UI can say so instead of presenting a partial best as the day's.
 *
 * The card is stored as an optional field on EndOfDaySummary (sanitized on
 * load); older reports simply have no card section beyond the stamp the UI
 * derives from netProfit.
 */

export type DayCardStamp = 'profit' | 'loss' | 'even' | 'quiet';

export type DayCardMachineId =
  | 'wire_stripper'
  | 'hydraulic_baler'
  | 'vehicle_crusher'
  | 'foundry';

export interface DayCardBestSale {
  /** Total payout of the single biggest scale sale this shift. */
  payout: number;
  weightKg: number;
  itemCount: number;
}

export interface DayCardBestMachine {
  id: DayCardMachineId;
  /** Completed cycles this shift (strips, bales, shells, batches). */
  cycles: number;
  /** Finished kg those cycles produced. */
  kg: number;
}

export interface DayCard {
  /** Gross sales + shift bell bonus + daily-challenge cash. */
  income: number;
  /** Every cost row on the report, summed. */
  costs: number;
  /** income - costs; equals the summary's netProfit. */
  net: number;
  stamp: DayCardStamp;
  /** Absent when no scale sale was tracked this shift. */
  bestSale?: DayCardBestSale;
  /** Absent when no machine completed a cycle this shift. */
  bestMachine?: DayCardBestMachine;
  /**
   * True when best-sale/machine tracking began mid-shift (save predates
   * the counters), so those two lines may understate the full shift.
   */
  partialTracking?: boolean;
}

export interface DayCardInput {
  grossSales: number;
  shiftBonusCash?: number;
  challengeCash?: number;
  scrapPurchases: number;
  vehiclePurchases: number;
  operatingExpenses: number;
  capitalInvestments?: number;
  upkeepCharged: number;
  crewWage?: number;
  loanPayment?: number;
  /** Add-only per-shift counters (absent on pre-feature saves). */
  bestSalePayout?: number;
  bestSaleKg?: number;
  bestSaleCount?: number;
  stripperCycles?: number;
  stripperKg?: number;
  balerCycles?: number;
  balerKg?: number;
  crusherCycles?: number;
  crusherKg?: number;
  foundryCycles?: number;
  foundryKg?: number;
  partialTracking?: boolean;
}

function fin(n: unknown): number {
  return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

function nonNeg(n: unknown): number {
  const v = fin(n);
  return v > 0 ? v : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function dayCardStamp(net: number, income: number, costs: number): DayCardStamp {
  if (income <= 0 && costs <= 0) return 'quiet';
  if (net > 0) return 'profit';
  if (net < 0) return 'loss';
  return 'even';
}

const MACHINE_ORDER: Array<{
  id: DayCardMachineId;
  cycles: (i: DayCardInput) => number;
  kg: (i: DayCardInput) => number;
}> = [
  { id: 'wire_stripper', cycles: (i) => nonNeg(i.stripperCycles), kg: (i) => nonNeg(i.stripperKg) },
  { id: 'hydraulic_baler', cycles: (i) => nonNeg(i.balerCycles), kg: (i) => nonNeg(i.balerKg) },
  { id: 'vehicle_crusher', cycles: (i) => nonNeg(i.crusherCycles), kg: (i) => nonNeg(i.crusherKg) },
  { id: 'foundry', cycles: (i) => nonNeg(i.foundryCycles), kg: (i) => nonNeg(i.foundryKg) },
];

/** Most completed cycles wins; finished kg breaks ties, then fixed order. */
export function bestMachineOf(input: DayCardInput): DayCardBestMachine | undefined {
  let best: DayCardBestMachine | undefined;
  for (const m of MACHINE_ORDER) {
    const cycles = Math.floor(m.cycles(input));
    if (cycles <= 0) continue;
    const kg = round1(m.kg(input));
    if (!best || cycles > best.cycles || (cycles === best.cycles && kg > best.kg)) {
      best = { id: m.id, cycles, kg };
    }
  }
  return best;
}

export function computeDayCard(input: DayCardInput): DayCard {
  const income = round2(
    nonNeg(input.grossSales) + nonNeg(input.shiftBonusCash) + nonNeg(input.challengeCash)
  );
  const costs = round2(
    nonNeg(input.scrapPurchases) +
      nonNeg(input.vehiclePurchases) +
      nonNeg(input.operatingExpenses) +
      nonNeg(input.capitalInvestments) +
      nonNeg(input.upkeepCharged) +
      nonNeg(input.crewWage) +
      nonNeg(input.loanPayment)
  );
  const net = round2(income - costs);
  const bestSalePayout = round2(nonNeg(input.bestSalePayout));
  return {
    income,
    costs,
    net,
    stamp: dayCardStamp(net, income, costs),
    bestSale:
      bestSalePayout > 0
        ? {
            payout: bestSalePayout,
            weightKg: round1(nonNeg(input.bestSaleKg)),
            itemCount: Math.floor(nonNeg(input.bestSaleCount)),
          }
        : undefined,
    bestMachine: bestMachineOf(input),
    partialTracking: input.partialTracking === true ? true : undefined,
  };
}

const STAMPS = new Set<DayCardStamp>(['profit', 'loss', 'even', 'quiet']);
const MACHINE_IDS = new Set<DayCardMachineId>([
  'wire_stripper',
  'hydraulic_baler',
  'vehicle_crusher',
  'foundry',
]);

/** Repair a saved card; anything malformed drops the section, not the save. */
export function sanitizeDayCard(raw: unknown): DayCard | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!STAMPS.has(r.stamp as DayCardStamp)) return undefined;
  const money = (v: unknown) => round2(Math.max(-1e9, Math.min(1e9, fin(v))));
  const income = round2(Math.min(1e9, nonNeg(r.income)));
  const costs = round2(Math.min(1e9, nonNeg(r.costs)));
  const net = money(r.net);
  const saleRaw =
    r.bestSale && typeof r.bestSale === 'object' && !Array.isArray(r.bestSale)
      ? (r.bestSale as Record<string, unknown>)
      : null;
  const payout = saleRaw ? round2(Math.min(1e9, nonNeg(saleRaw.payout))) : 0;
  const machRaw =
    r.bestMachine && typeof r.bestMachine === 'object' && !Array.isArray(r.bestMachine)
      ? (r.bestMachine as Record<string, unknown>)
      : null;
  const cycles = machRaw ? Math.floor(Math.min(1e9, nonNeg(machRaw.cycles))) : 0;
  return {
    income,
    costs,
    net,
    // Stamp is re-derived from the sanitized numbers so a tampered save
    // cannot stamp PROFIT on a losing day.
    stamp: dayCardStamp(net, income, costs),
    bestSale:
      payout > 0
        ? {
            payout,
            weightKg: round1(Math.min(1e6, nonNeg(saleRaw!.weightKg))),
            itemCount: Math.floor(Math.min(1e6, nonNeg(saleRaw!.itemCount))),
          }
        : undefined,
    bestMachine:
      machRaw && MACHINE_IDS.has(machRaw.id as DayCardMachineId) && cycles > 0
        ? {
            id: machRaw.id as DayCardMachineId,
            cycles,
            kg: round1(Math.min(1e6, nonNeg(machRaw.kg))),
          }
        : undefined,
    partialTracking: r.partialTracking === true ? true : undefined,
  };
}
