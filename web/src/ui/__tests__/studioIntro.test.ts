import { beforeEach, describe, expect, it } from 'vitest';
import {
  INTRO_HARD_CAP_MS,
  INTRO_LOAD_TIMEOUT_MS,
  INTRO_SESSION_KEY,
  INTRO_STALL_MS,
  StudioIntroController,
  introShowsPoster,
  markStudioIntroShown,
  resetStudioIntroFlagForTests,
  shouldPlayStudioIntro,
  type IntroClock,
  type IntroEndReason,
  type IntroMedia,
} from '../../boot/studioIntro';
import { readSource } from './readSource';

/** Manual clock: advance(ms) fires due timers in order. */
function fakeClock() {
  let now = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock: IntroClock = {
    setTimeout(fn, ms) {
      const id = ++seq;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id as number);
    },
  };
  return {
    clock,
    pending: () => timers.size,
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    },
  };
}

type PlayOutcome = 'resolve' | 'reject-autoplay' | 'reject-unsupported' | 'pending' | 'throw';

function fakeMedia(outcomes: PlayOutcome[]) {
  const calls: Array<{ muted: boolean }> = [];
  let paused = 0;
  const media: IntroMedia = {
    muted: true,
    play() {
      calls.push({ muted: media.muted });
      const o = outcomes.shift() ?? 'pending';
      if (o === 'throw') throw new Error('boom');
      if (o === 'resolve') return Promise.resolve();
      if (o === 'reject-autoplay') return Promise.reject(Object.assign(new Error('autoplay'), { name: 'NotAllowedError' }));
      if (o === 'reject-unsupported') return Promise.reject(Object.assign(new Error('src'), { name: 'NotSupportedError' }));
      return new Promise<void>(() => undefined);
    },
    pause() {
      paused += 1;
    },
  };
  return { media, calls, paused: () => paused };
}

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function setup(outcomes: PlayOutcome[]) {
  const c = fakeClock();
  const m = fakeMedia(outcomes);
  const done: IntroEndReason[] = [];
  const ctrl = new StudioIntroController(m.media, (r) => done.push(r), {}, c.clock);
  return { c, m, done, ctrl };
}

describe('studio intro state machine', () => {
  it('plays with sound first, and ends at the title when the clip ends', async () => {
    const { m, done, ctrl, c } = setup(['resolve']);
    ctrl.start();
    expect(m.calls).toEqual([{ muted: false }]);
    await flush();
    expect(ctrl.phase).toBe('playing');
    expect(ctrl.mutedFallback).toBe(false);
    c.advance(INTRO_LOAD_TIMEOUT_MS + 100); // load timer was cleared by playing
    expect(done).toEqual([]);
    ctrl.onProgress(9.9);
    ctrl.onEnded();
    expect(done).toEqual(['ended']);
    expect(c.pending()).toBe(0);
  });

  it('retries muted when the sound-on play() is refused by autoplay policy', async () => {
    const { m, done, ctrl } = setup(['reject-autoplay', 'resolve']);
    ctrl.start();
    await flush();
    expect(m.calls).toEqual([{ muted: false }, { muted: true }]);
    expect(ctrl.mutedFallback).toBe(true);
    expect(ctrl.phase).toBe('playing');
    expect(done).toEqual([]);
  });

  it('goes to the title (blocked) when even muted play() is refused', async () => {
    const { m, done, ctrl } = setup(['reject-autoplay', 'reject-autoplay']);
    ctrl.start();
    await flush();
    expect(m.calls.length).toBe(2);
    expect(done).toEqual(['blocked']);
    expect(introShowsPoster('blocked')).toBe(true);
  });

  it('a synchronous throw from play() also falls back to muted', async () => {
    const { m, done, ctrl } = setup(['throw', 'resolve']);
    ctrl.start();
    await flush();
    expect(m.calls.map((x) => x.muted)).toEqual([false, true]);
    expect(done).toEqual([]);
  });

  it('an unplayable source ends with error immediately, without a muted retry', async () => {
    const { m, done, ctrl } = setup(['reject-unsupported']);
    ctrl.start();
    await flush();
    expect(m.calls.length).toBe(1);
    expect(done).toEqual(['error']);
  });

  it('a media error event mid-play ends at the title', async () => {
    const { done, ctrl } = setup(['resolve']);
    ctrl.start();
    await flush();
    ctrl.onError();
    expect(done).toEqual(['error']);
    expect(introShowsPoster('error')).toBe(true);
  });

  it('gives up after the 2 s load timeout if playback never starts', async () => {
    const { done, ctrl, c } = setup(['pending']);
    ctrl.start();
    await flush();
    c.advance(INTRO_LOAD_TIMEOUT_MS - 1);
    expect(done).toEqual([]);
    c.advance(1);
    expect(done).toEqual(['load-timeout']);
    expect(introShowsPoster('load-timeout')).toBe(false);
    expect(c.pending()).toBe(0);
  });

  it('a timeupdate with forward progress counts as started (no load timeout)', async () => {
    const { done, ctrl, c } = setup(['pending']);
    ctrl.start();
    ctrl.onProgress(0.2);
    expect(ctrl.phase).toBe('playing');
    c.advance(INTRO_LOAD_TIMEOUT_MS + 500);
    expect(done).toEqual([]);
  });

  it('a stall longer than the stall budget ends at the title; progress clears it', async () => {
    const { done, ctrl, c } = setup(['resolve']);
    ctrl.start();
    await flush();
    ctrl.onProgress(1);
    ctrl.onWaiting();
    c.advance(INTRO_STALL_MS - 200);
    ctrl.onProgress(1.5); // recovered
    c.advance(INTRO_STALL_MS);
    expect(done).toEqual([]);
    ctrl.onWaiting();
    c.advance(INTRO_STALL_MS);
    expect(done).toEqual(['stall']);
  });

  it('the hard cap ends it even when the clip keeps playing', async () => {
    const { done, ctrl, c } = setup(['resolve']);
    ctrl.start();
    await flush();
    for (let t = 0; t < INTRO_HARD_CAP_MS - 500; t += 250) {
      c.advance(250);
      ctrl.onProgress(t / 1000 + 0.25);
    }
    expect(done).toEqual([]);
    c.advance(600);
    expect(done).toEqual(['hard-cap']);
    expect(INTRO_HARD_CAP_MS).toBeLessThanOrEqual(13000);
  });

  it('skip ends it once, pauses the video, and later events are ignored', async () => {
    const { m, done, ctrl, c } = setup(['resolve']);
    ctrl.start();
    await flush();
    ctrl.skip();
    ctrl.skip();
    ctrl.onEnded();
    ctrl.onError();
    c.advance(INTRO_HARD_CAP_MS * 2);
    expect(done).toEqual(['skip']);
    expect(m.paused()).toBeGreaterThanOrEqual(1);
  });

  it('skip before playback starts still goes straight to the title', async () => {
    const { done, ctrl } = setup(['pending']);
    ctrl.start();
    ctrl.skip();
    expect(done).toEqual(['skip']);
  });

  it('going to the background mid-intro ends it (no resume into the intro)', async () => {
    const { done, ctrl } = setup(['resolve']);
    ctrl.start();
    await flush();
    ctrl.onHidden();
    expect(done).toEqual(['hidden']);
  });

  it('dispose tears down silently (unmount) and leaves no timers', async () => {
    const { done, ctrl, c } = setup(['pending']);
    ctrl.start();
    ctrl.dispose();
    c.advance(INTRO_HARD_CAP_MS * 2);
    expect(done).toEqual([]);
    expect(c.pending()).toBe(0);
  });

  it('start is idempotent', async () => {
    const { m, ctrl } = setup(['resolve', 'resolve']);
    ctrl.start();
    ctrl.start();
    await flush();
    expect(m.calls.length).toBe(1);
  });
});

describe('studio intro: cold boot only', () => {
  const mem = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      data,
    };
  };

  beforeEach(() => resetStudioIntroFlagForTests());

  it('plays on a fresh launch', () => {
    expect(shouldPlayStudioIntro({ search: '', storage: mem() })).toBe(true);
  });

  it('does not replay once the session flag is set (reload in the same WebView)', () => {
    const s = mem();
    markStudioIntroShown(s);
    expect(s.data.get(INTRO_SESSION_KEY)).toBe('1');
    resetStudioIntroFlagForTests(); // a reload loses JS memory but keeps sessionStorage
    expect(shouldPlayStudioIntro({ search: '', storage: s })).toBe(false);
  });

  it('does not replay within the same page even if storage is unavailable', () => {
    markStudioIntroShown(null);
    expect(shouldPlayStudioIntro({ search: '', storage: null })).toBe(false);
  });

  it('survives storage that throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(shouldPlayStudioIntro({ search: '', storage: throwing })).toBe(true);
    expect(() => markStudioIntroShown(throwing)).not.toThrow();
    expect(shouldPlayStudioIntro({ search: '', storage: throwing })).toBe(false);
  });

  it('skips for renderer-crash recovery (?recovered=1)', () => {
    expect(shouldPlayStudioIntro({ search: '?recovered=1', storage: mem() })).toBe(false);
  });

  it('?nointro / ?nointro=1 and the dev switch skip it; ?nointro=0 keeps it', () => {
    expect(shouldPlayStudioIntro({ search: '?debug&nointro=1', storage: mem() })).toBe(false);
    expect(shouldPlayStudioIntro({ search: '?nointro', storage: mem() })).toBe(false);
    expect(shouldPlayStudioIntro({ search: '?nointro=0', storage: mem() })).toBe(true);
    expect(shouldPlayStudioIntro({ search: '', storage: mem(), devSkip: true })).toBe(false);
  });
});

describe('studio intro: wiring', () => {
  it('shows no visible text, so it needs no EN/ES strings', async () => {
    const src = await readSource('../StudioIntro.tsx');
    expect(src).not.toMatch(/\btx\(|\bt\(['"]/);
    // JSX text nodes: anything between > and < that is not whitespace / an expression.
    const jsx = src.slice(src.indexOf('return ('));
    const textNodes = [...jsx.matchAll(/>\s*([^<>{}\s][^<>{}]*)</g)].map((m) => m[1].trim()).filter(Boolean);
    expect(textNodes).toEqual([]);
  });

  it('back button and keyboard skip the intro; App mounts it only when shouldPlayStudioIntro says so', async () => {
    const intro = await readSource('../StudioIntro.tsx');
    expect(intro).toContain("setIntroBackHandler(() => ctrl.skip())");
    expect(intro).toContain("window.addEventListener('keydown', onKey, true)");
    const back = await readSource('../hostBack.ts');
    expect(back).toMatch(/if \(introBackHandler\) \{\s*introBackHandler\(\);\s*return;/);
    const app = await readSource('../../App.tsx');
    expect(app).toContain('shouldPlayStudioIntro(');
    expect(app).toContain('{introActive && (');
  });

  it('the Android WebView plays media without a user gesture', async () => {
    const kt = await readSource('../../../../app/src/main/java/com/mindoblivion/scrapyard/MainActivity.kt');
    expect(kt).toContain('mediaPlaybackRequiresUserGesture = false');
    expect(kt).toContain('?recovered=1');
  });
});
