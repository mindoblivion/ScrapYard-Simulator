import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  INTRO_POSTER,
  INTRO_POSTER_HOLD_MS,
  INTRO_SRC,
  StudioIntroController,
  introShowsPoster,
  markStudioIntroShown,
  safeSessionStorage,
  type IntroEndReason,
} from '../boot/studioIntro';
import { setIntroBackHandler } from './hostBack';

const SKIP_KEYS = new Set(['Escape', 'Enter', 'NumpadEnter', 'Space']);

/** Exposed on <html data-studio-intro> for smoke tests: playing | done:<reason>. */
function markDom(state: string) {
  if (typeof document !== 'undefined') document.documentElement.dataset.studioIntro = state;
}

/**
 * Full-screen PHAT STUDIOS intro over the title screen (which mounts and loads
 * underneath). No visible text: tap/click anywhere, Esc/Enter/Space or Android
 * back skips. See boot/studioIntro.ts for the state machine.
 */
export function StudioIntro({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ctrlRef = useRef<StudioIntroController | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const [posterHold, setPosterHold] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) {
      onDoneRef.current();
      return undefined;
    }
    let holdTimer: number | undefined;
    const ctrl = new StudioIntroController(v, (reason: IntroEndReason) => {
      markDom(`done:${reason}`);
      if (introShowsPoster(reason)) {
        setPosterHold(true);
        holdTimer = window.setTimeout(() => onDoneRef.current(), INTRO_POSTER_HOLD_MS);
      } else {
        onDoneRef.current();
      }
    });
    ctrlRef.current = ctrl;
    markStudioIntroShown(safeSessionStorage());

    const offs: Array<() => void> = [];
    const on = (ev: string, fn: () => void) => {
      v.addEventListener(ev, fn);
      offs.push(() => v.removeEventListener(ev, fn));
    };
    on('playing', () => {
      markDom('playing');
      ctrl.onPlaying();
    });
    on('timeupdate', () => ctrl.onProgress(v.currentTime));
    on('waiting', () => ctrl.onWaiting());
    on('stalled', () => ctrl.onWaiting());
    on('ended', () => ctrl.onEnded());
    on('error', () => ctrl.onError());

    // Capture phase on window: runs before App's Esc -> host-back listener and
    // before the title screen's buttons see Enter/Space.
    const onKey = (e: KeyboardEvent) => {
      if (!SKIP_KEYS.has(e.code) && e.key !== ' ') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      ctrl.skip();
    };
    window.addEventListener('keydown', onKey, true);
    const onVisibility = () => {
      if (document.hidden) ctrl.onHidden();
    };
    document.addEventListener('visibilitychange', onVisibility);
    setIntroBackHandler(() => ctrl.skip());

    markDom('starting');
    // Listeners first, then the source, so a fast failure is never missed.
    v.src = INTRO_SRC;
    ctrl.start();

    return () => {
      offs.forEach((off) => off());
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVisibility);
      setIntroBackHandler(null);
      if (holdTimer !== undefined) window.clearTimeout(holdTimer);
      ctrl.dispose();
      ctrlRef.current = null;
    };
  }, []);

  return (
    <div
      className={`studio-intro${posterHold ? ' poster' : ''}`}
      data-testid="studio-intro"
      onClick={() => ctrlRef.current?.skip()}
    >
      <video
        ref={videoRef}
        className="studio-intro-video"
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        controls={false}
        aria-hidden="true"
      />
      <img className="studio-intro-poster" src={INTRO_POSTER} alt="" aria-hidden="true" hidden={!posterHold} />
    </div>
  );
}

/** If the intro itself throws while rendering, drop it and carry on to the title. */
export class StudioIntroBoundary extends Component<
  { onDone: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    markDom('done:error');
    this.props.onDone();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
