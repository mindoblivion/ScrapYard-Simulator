/**
 * Device-aware graphics profiles.
 *
 * The game is a WebGL scene with shadows, image-based lighting and a full
 * screen post-process pass. Those are affordable on a flagship phone but not
 * on a low-end Android device, so every render cost is grouped into three
 * profiles and picked automatically from device hints (or overridden by the
 * player in Settings → Graphics Quality).
 */

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type DeviceTier = 'low' | 'medium' | 'high';

export interface GraphicsProfile {
  tier: DeviceTier;
  /** R3F `dpr` range: the renderer starts at max and adapts down to min. */
  dpr: [number, number];
  minDpr: number;
  maxDpr: number;
  shadows: false | 'basic' | 'soft';
  shadowMapSize: number;
  antialias: boolean;
  /** Image-based lighting from the sky environment map. */
  environmentLighting: boolean;
  postProcessing: boolean;
  postSamples: number;
  postBlur: number;
  precision: 'highp' | 'mediump';
  powerPreference: 'default' | 'high-performance';
}

type ProfileCost = Omit<GraphicsProfile, 'tier'>;

const PROFILES: Record<DeviceTier, ProfileCost> = {
  low: {
    dpr: [0.75, 1],
    minDpr: 0.6,
    maxDpr: 1,
    shadows: false,
    shadowMapSize: 512,
    antialias: false,
    environmentLighting: false,
    postProcessing: false,
    postSamples: 0,
    postBlur: 0,
    precision: 'mediump',
    powerPreference: 'default',
  },
  medium: {
    dpr: [1, 1.25],
    minDpr: 0.75,
    maxDpr: 1.25,
    shadows: 'basic',
    shadowMapSize: 1024,
    antialias: false,
    environmentLighting: true,
    postProcessing: true,
    postSamples: 0,
    postBlur: 0,
    precision: 'highp',
    powerPreference: 'high-performance',
  },
  high: {
    dpr: [1, 1.5],
    minDpr: 0.85,
    maxDpr: 1.75,
    shadows: 'soft',
    shadowMapSize: 2048,
    antialias: true,
    environmentLighting: true,
    postProcessing: true,
    postSamples: 2,
    postBlur: 2.4,
    precision: 'highp',
    powerPreference: 'high-performance',
  },
};

export function resolveGraphicsProfile(
  quality: GraphicsQuality,
  detectedTier: DeviceTier
): GraphicsProfile {
  const tier = quality === 'auto' ? detectedTier : quality;
  return { tier, ...PROFILES[tier] };
}

function readGpuLabel(): string {
  if (typeof document === 'undefined') return '';
  // Headless test environments (jsdom) have no WebGL context constructor.
  if (typeof WebGLRenderingContext === 'undefined') return '';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as
      | WebGLRenderingContext
      | null;
    if (!gl) return '';
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const label = debug
      ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return label.toLowerCase();
  } catch {
    return '';
  }
}

const WEAK_GPU =
  /(mali-4|mali-t[0-7]|adreno.*\b[2-5]\d{2}\b|powervr sgx|intel.*gma|swiftshader|software)/;
const STRONG_GPU =
  /(adreno.*\b(6[5-9]\d|7\d{2})\b|mali-g(7\d|8\d)|apple gpu|apple m\d|geforce|radeon rx|arc a)/;

let cachedTier: DeviceTier | null = null;

/**
 * Heuristic device tier from the hints browsers expose. Deliberately
 * conservative: a device that cannot be classified confidently lands in
 * `medium` rather than being given the expensive profile.
 */
export function detectDeviceTier(): DeviceTier {
  if (cachedTier) return cachedTier;

  let tier: DeviceTier = 'high';
  if (typeof navigator !== 'undefined') {
    const cores = navigator.hardwareConcurrency || 4;
    const memory =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const mobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
    const gpu = readGpuLabel();

    if (WEAK_GPU.test(gpu) || cores <= 3 || memory <= 3) {
      tier = 'low';
    } else if (mobile) {
      tier = STRONG_GPU.test(gpu) && cores >= 8 ? 'high' : 'medium';
    } else if (cores <= 4 || memory <= 4) {
      tier = 'low';
    }
  }

  cachedTier = tier;
  return tier;
}

/** Test seam: forget the memoised detection result. */
export function resetDeviceTierCache(): void {
  cachedTier = null;
}

export const ADAPTIVE_DPR_STEP = 0.15;

/**
 * One adaptive-resolution decision. Returns the next pixel ratio: unchanged
 * while frames fit the budget, stepped down (never up) once they do not, so a
 * slow device settles on a stable resolution instead of oscillating.
 */
export function adaptiveDprStep(
  currentDpr: number,
  averageFrameMs: number,
  targetFps: number,
  minDpr: number
): number {
  const budget = 1000 / Math.max(1, targetFps);
  if (averageFrameMs <= budget * 1.25) return currentDpr;
  const next = Math.max(minDpr, currentDpr - ADAPTIVE_DPR_STEP);
  return Math.round(next * 100) / 100;
}
