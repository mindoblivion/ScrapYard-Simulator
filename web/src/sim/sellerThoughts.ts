/**
 * Seller thoughts at the gate (Wave A identity): one plain line that makes
 * the hidden loyalty number legible. The thought is selected only from
 * state the sim already tracks — loyalty, visit count, last outcome,
 * personality, weather, and how full the yard looks — so it never claims
 * something the game does not know. Pure: the UI maps the kind to a
 * localized string.
 */
import type { CustomerPersonality } from './customers';
import type { WeatherKind } from './weather';

export type SellerThoughtKind =
  | 'turned_away_last'
  | 'burned'
  | 'trusted'
  | 'urgent'
  | 'shady'
  | 'yard_full'
  | 'rain'
  | 'heatwave'
  | 'loyal'
  | 'bargain_hunter'
  | 'contractor'
  | 'first_visit'
  | 'fair_prices';

export interface SellerThoughtInput {
  personality: CustomerPersonality;
  /** 0-100, neutral 50 for a new seller. */
  loyalty: number;
  /** Deals completed before this visit. */
  visitCount: number;
  /** Outcome of the most recent deal, if any. */
  lastOutcome?: 'purchased' | 'rejected' | null;
  weatherKind?: WeatherKind | null;
  /** Pieces currently in the yard; the gate cap is 34. */
  yardPieceCount?: number;
}

/** Yard looks full to a seller well before the hard gate cap (34). */
export const YARD_FULL_PIECE_COUNT = 28;

export function sellerThoughtKind(input: SellerThoughtInput): SellerThoughtKind {
  const loyalty = Number.isFinite(input.loyalty)
    ? Math.max(0, Math.min(100, input.loyalty))
    : 50;
  const visits = Math.max(0, Math.floor(input.visitCount) || 0);
  const returning = visits > 0;

  // History first: it is the diagnosis loyalty alone cannot show.
  if (returning && input.lastOutcome === 'rejected') return 'turned_away_last';
  if (returning && loyalty < 35) return 'burned';
  if (returning && loyalty >= 85) return 'trusted';
  // Personality pressure next: it shapes this deal, weather does not.
  if (input.personality === 'urgent_seller') return 'urgent';
  if (input.personality === 'unreliable_seller') return 'shady';
  if ((input.yardPieceCount ?? 0) >= YARD_FULL_PIECE_COUNT) return 'yard_full';
  if (input.weatherKind === 'rain') return 'rain';
  if (input.weatherKind === 'heatwave') return 'heatwave';
  if (returning && loyalty >= 65) return 'loyal';
  if (input.personality === 'bargain_hunter') return 'bargain_hunter';
  if (input.personality === 'commercial_supplier') return 'contractor';
  if (!returning) return 'first_visit';
  return 'fair_prices';
}
