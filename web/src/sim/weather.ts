/**
 * Daily yard weather. One deterministic forecast per in-game day, chosen from
 * a seeded hash so a given save always replays the same weather and the
 * economy simulation stays reproducible. Weather is not just a tint: each kind
 * moves the ferrous market and the foundry's heat rate, and the scene uses the
 * kind for its sky/rain.
 *
 * Pure (no store, no three.js) so the forecast and its market nudge are tested.
 */
import type { MetalGradeId } from './materials';

export type WeatherKind = 'clear' | 'overcast' | 'rain' | 'heatwave';

export interface WeatherDef {
  kind: WeatherKind;
  label: string;
  blurb: string;
  /** Percent applied to the ferrous spot price for the day. */
  ferrousPct: number;
  /** Percent applied to the foundry heat rate for the day. */
  foundryHeatPct: number;
  /** True when the scene should show rain. */
  rain: boolean;
  /** True when the sky should use the flat overcast preset. */
  overcast: boolean;
}

export const WEATHER_DEFS: Record<WeatherKind, WeatherDef> = {
  clear: {
    kind: 'clear',
    label: 'Clear skies',
    blurb: 'Dry scrap, eager sellers: ferrous bids run a little hot.',
    ferrousPct: 4,
    foundryHeatPct: 0,
    rain: false,
    overcast: false,
  },
  overcast: {
    kind: 'overcast',
    label: 'Overcast',
    blurb: 'A flat grey day: steady prices, slightly cooler foundry.',
    ferrousPct: 0,
    foundryHeatPct: -5,
    rain: false,
    overcast: true,
  },
  rain: {
    kind: 'rain',
    label: 'Rain',
    blurb: 'Wet steel weighs heavy and rusts fast: ferrous bids drop.',
    ferrousPct: -6,
    foundryHeatPct: -2,
    rain: true,
    overcast: true,
  },
  heatwave: {
    kind: 'heatwave',
    label: 'Heatwave',
    blurb: 'The yard bakes: the foundry heats faster, ferrous bids firm up.',
    ferrousPct: 2,
    foundryHeatPct: 10,
    rain: false,
    overcast: false,
  },
};

export interface WeatherState {
  day: number;
  kind: WeatherKind;
}

/** Deterministic per-day forecast (same day -> same weather, always). */
export function weatherForDay(day: number): WeatherState {
  const d = Math.max(1, Math.floor(Number.isFinite(day) ? day : 1));
  let h = (d * 2654435761) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  const roll = (h >>> 0) % 100;
  const kind: WeatherKind =
    roll < 45 ? 'clear' : roll < 70 ? 'overcast' : roll < 88 ? 'rain' : 'heatwave';
  return { day: d, kind };
}

export function weatherDef(state: WeatherState | null | undefined): WeatherDef {
  return WEATHER_DEFS[state?.kind ?? 'clear'] ?? WEATHER_DEFS.clear;
}

/** Normalise a saved forecast; a missing/invalid one is re-rolled for the day. */
export function normalizeWeather(raw: unknown, day: number): WeatherState {
  const fallback = weatherForDay(day);
  if (!raw || typeof raw !== 'object') return fallback;
  const r = raw as Partial<WeatherState>;
  if (typeof r.kind !== 'string' || !(r.kind in WEATHER_DEFS)) return fallback;
  // A forecast stamped for another day is stale: re-roll for today instead
  // of re-stamping yesterday's kind as today's weather.
  if (r.day !== undefined && r.day !== day) return fallback;
  return { day, kind: r.kind as WeatherKind };
}

/**
 * Apply today's weather to the market multipliers. Only ferrous steel moves
 * (that is what rain and heat actually touch), and the result stays inside the
 * same 0.75..1.48 clamp the save loader enforces.
 */
export function applyWeatherToMarket(
  multipliers: Record<MetalGradeId, number>,
  weather: WeatherState
): Record<MetalGradeId, number> {
  const pct = weatherDef(weather).ferrousPct;
  if (!pct) return multipliers;
  const next = { ...multipliers };
  const current = next.ferrous_steel ?? 1;
  next.ferrous_steel = Math.round(
    Math.max(0.75, Math.min(1.48, current * (1 + pct / 100))) * 100
  ) / 100;
  return next;
}
