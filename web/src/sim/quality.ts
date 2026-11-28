export type QualityTier = 'low' | 'medium' | 'high';

export interface QualityPreset {
  shadows: false | 'soft';
  postFx: boolean;
  maxDpr: number;
  shadowMapSize: number;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  low: { shadows: false, postFx: false, maxDpr: 1, shadowMapSize: 512 },
  medium: { shadows: 'soft', postFx: true, maxDpr: 1.25, shadowMapSize: 1024 },
  high: { shadows: 'soft', postFx: true, maxDpr: 1.75, shadowMapSize: 2048 },
};

export const QUALITY_LABELS: Record<QualityTier, string> = {
  low: 'Low (Fastest / Battery)',
  medium: 'Medium (Balanced)',
  high: 'High (Sharpest)',
};

/** Pick a sensible starting tier for the device the game is running on. */
export function detectQualityTier(): QualityTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'high';
  }
  const touch =
    (navigator.maxTouchPoints ?? 0) > 0 ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches);
  if (!touch) return 'high';
  const cores = navigator.hardwareConcurrency ?? 4;
  return cores <= 4 ? 'low' : 'medium';
}

export function resolveQuality(tier: QualityTier, fpsCap: 30 | 60): QualityPreset {
  const preset = QUALITY_PRESETS[tier] ?? QUALITY_PRESETS.high;
  if (fpsCap === 30) {
    return { ...preset, maxDpr: Math.min(preset.maxDpr, 1) };
  }
  return preset;
}
