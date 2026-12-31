/**
 * Studio intro (PHAT STUDIOS boot splash): pure, DOM-free logic.
 *
 * The intro video plays full screen on every cold launch, before the title
 * screen. It must never black-screen or block boot, so every path ends at
 * the title:
 *
 *   start -> play() with sound
 *          -> rejected (autoplay policy) -> muted play()
 *               -> rejected again -> done('blocked')
 *          -> 'ended'                         -> done('ended')
 *          -> tap / click / Esc / Enter / Space / Android back -> done('skip')
 *          -> media 'error' / NotSupportedError -> done('error')
 *          -> not playing within LOAD_TIMEOUT  -> done('load-timeout')
 *          -> stuck buffering for STALL        -> done('stall')
 *          -> HARD_CAP since start             -> done('hard-cap')
 *          -> app sent to background           -> done('hidden')
 *
 * Shown only on a fresh launch: a per-process in-memory flag plus a
 * sessionStorage flag (survives location.reload() in the same WebView) stop
 * it replaying on resume, WebGL context restore or a reload. Android's
 * renderer-crash recovery builds a new WebView (fresh sessionStorage) and
 * opens the game with `?recovered=1`, which also skips it.
 */

export const INTRO_SRC = './intro/phat-studios-intro.mp4';
export const INTRO_POSTER = './intro/phat-studios-intro-poster.webp';

/** Give up and go to the title if the video has not started by then. */
export const INTRO_LOAD_TIMEOUT_MS = 2000;
/** Buffering this long mid-play counts as a stall. */
export const INTRO_STALL_MS = 2000;
/** Absolute ceiling from start (the clip is 10.0 s). */
export const INTRO_HARD_CAP_MS = 12000;
/** On a playback failure, hold the wordmark poster this long before the title. */
export const INTRO_POSTER_HOLD_MS = 600;

export const INTRO_SESSION_KEY = 'scrapyard.studioIntroShown';

export type IntroEndReason =
  | 'ended'
  | 'skip'
  | 'error'
  | 'blocked'
  | 'load-timeout'
  | 'stall'
  | 'hard-cap'
  | 'hidden';

export type IntroPhase = 'idle' | 'starting' | 'playing' | 'done';

/** The slice of HTMLMediaElement the controller drives. */
export interface IntroMedia {
  muted: boolean;
  play(): Promise<void> | void;
  pause(): void;
}

export interface IntroClock {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}

export interface IntroTimings {
  loadTimeoutMs: number;
  stallMs: number;
  hardCapMs: number;
}

const DEFAULT_TIMINGS: IntroTimings = {
  loadTimeoutMs: INTRO_LOAD_TIMEOUT_MS,
  stallMs: INTRO_STALL_MS,
  hardCapMs: INTRO_HARD_CAP_MS,
};

const realClock: IntroClock = {
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof setTimeout>),
};

/** Failure reasons that show the poster briefly instead of cutting straight to the title. */
export function introShowsPoster(reason: IntroEndReason): boolean {
  return reason === 'error' || reason === 'blocked';
}

export class StudioIntroController {
  phase: IntroPhase = 'idle';
  reason: IntroEndReason | null = null;
  /** True once the sound-on attempt was refused and playback fell back to muted. */
  mutedFallback = false;

  private readonly timings: IntroTimings;
  private loadTimer: unknown = null;
  private capTimer: unknown = null;
  private stallTimer: unknown = null;
  private lastTime = 0;

  constructor(
    private readonly media: IntroMedia,
    private readonly onDone: (reason: IntroEndReason) => void,
    timings: Partial<IntroTimings> = {},
    private readonly clock: IntroClock = realClock,
  ) {
    this.timings = { ...DEFAULT_TIMINGS, ...timings };
  }

  get done(): boolean {
    return this.phase === 'done';
  }

  start(): void {
    if (this.phase !== 'idle') return;
    this.phase = 'starting';
    this.loadTimer = this.clock.setTimeout(() => {
      this.loadTimer = null;
      if (this.phase === 'starting') this.finish('load-timeout');
    }, this.timings.loadTimeoutMs);
    this.capTimer = this.clock.setTimeout(() => {
      this.capTimer = null;
      this.finish('hard-cap');
    }, this.timings.hardCapMs);
    this.media.muted = false;
    this.attempt(false);
  }

  private attempt(muted: boolean): void {
    let result: Promise<void> | void;
    try {
      result = this.media.play();
    } catch (err) {
      this.onRejected(muted, err);
      return;
    }
    if (result && typeof (result as Promise<void>).then === 'function') {
      (result as Promise<void>).then(
        () => this.onPlaying(),
        (err: unknown) => this.onRejected(muted, err),
      );
    }
    // A play() without a promise (old engines) reports through 'playing'.
  }

  private onRejected(wasMuted: boolean, err: unknown): void {
    if (this.done) return;
    const name = (err as { name?: string } | null)?.name;
    // The source itself cannot play (missing / undecodable): muting won't help.
    if (name === 'NotSupportedError') {
      this.finish('error');
      return;
    }
    // A pause() racing play() (e.g. skip) is not a failure of its own.
    if (name === 'AbortError' && this.phase !== 'starting') return;
    if (!wasMuted) {
      this.mutedFallback = true;
      this.media.muted = true;
      this.attempt(true);
      return;
    }
    this.finish('blocked');
  }

  /** 'playing' event, or play() resolved. */
  onPlaying(): void {
    if (this.done) return;
    this.phase = 'playing';
    this.clearTimer('loadTimer');
    this.clearTimer('stallTimer');
  }

  /** 'timeupdate': forward progress clears a pending stall. */
  onProgress(currentTime: number): void {
    if (this.done) return;
    if (currentTime > this.lastTime) {
      this.lastTime = currentTime;
      this.clearTimer('stallTimer');
      if (this.phase === 'starting') this.onPlaying();
    }
  }

  /** 'waiting' / 'stalled' while playing: arm the stall timer. */
  onWaiting(): void {
    if (this.phase !== 'playing' || this.stallTimer !== null) return;
    this.stallTimer = this.clock.setTimeout(() => {
      this.stallTimer = null;
      this.finish('stall');
    }, this.timings.stallMs);
  }

  onEnded(): void {
    this.finish('ended');
  }

  onError(): void {
    this.finish('error');
  }

  skip(): void {
    this.finish('skip');
  }

  /** The app went to the background mid-intro: go to the title instead of resuming it. */
  onHidden(): void {
    this.finish('hidden');
  }

  /** Tear down without reporting (component unmount). */
  dispose(): void {
    this.clearAll();
    if (!this.done) {
      this.phase = 'done';
      this.safePause();
    }
  }

  private finish(reason: IntroEndReason): void {
    if (this.done) return;
    this.phase = 'done';
    this.reason = reason;
    this.clearAll();
    this.safePause();
    this.onDone(reason);
  }

  private safePause(): void {
    try {
      this.media.pause();
    } catch {
      // ignore
    }
  }

  private clearTimer(key: 'loadTimer' | 'capTimer' | 'stallTimer'): void {
    if (this[key] !== null) {
      this.clock.clearTimeout(this[key]);
      this[key] = null;
    }
  }

  private clearAll(): void {
    this.clearTimer('loadTimer');
    this.clearTimer('capTimer');
    this.clearTimer('stallTimer');
  }
}

/* ---------------- cold-boot-only flag ---------------- */

type FlagStorage = Pick<Storage, 'getItem' | 'setItem'>;

let shownInProcess = false;

export interface IntroEnv {
  /** window.location.search */
  search: string;
  /** window.sessionStorage (may be null / throw when storage is blocked) */
  storage?: FlagStorage | null;
  /** Developer opt-out (e.g. a localStorage switch in dev builds). */
  devSkip?: boolean;
}

/** Should this page load show the intro? Pure apart from the in-process flag. */
export function shouldPlayStudioIntro(env: IntroEnv): boolean {
  const q = new URLSearchParams(env.search);
  // Automation / dev: ?nointro or ?nointro=1 (?nointro=0 keeps it on).
  if (q.has('nointro') && q.get('nointro') !== '0') return false;
  // Android rebuilt the WebView after a renderer crash: straight back to the yard.
  if (q.has('recovered')) return false;
  if (env.devSkip) return false;
  if (shownInProcess) return false;
  try {
    if (env.storage?.getItem(INTRO_SESSION_KEY) === '1') return false;
  } catch {
    // Storage blocked: the in-memory flag still covers this page.
  }
  return true;
}

/** Record that the intro has started, so nothing in this process replays it. */
export function markStudioIntroShown(storage?: FlagStorage | null): void {
  shownInProcess = true;
  try {
    storage?.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // ignore
  }
}

/** Test-only: forget the in-process flag. */
export function resetStudioIntroFlagForTests(): void {
  shownInProcess = false;
}

/** sessionStorage, or null where reading it throws (sandboxed / blocked storage). */
export function safeSessionStorage(): FlagStorage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}
