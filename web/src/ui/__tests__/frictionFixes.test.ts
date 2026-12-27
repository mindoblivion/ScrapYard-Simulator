import { describe, expect, it } from 'vitest';
import {
  initialInputMode,
  inputModeForPointerType,
  showKeyHints,
  showMoveStick,
} from '../inputMode';
import { cameraModeLabel } from '../cameraLabel';
import { trackerCompact } from '../ObjectiveTracker';
import { txIn, STRINGS } from '../../i18n/strings';
import { CONTROL_SECTIONS } from '../../sim/helpContent';
import { readSource } from './readSource';

/**
 * Friction fixes (2026-12-27): controls match the input in hand, the camera
 * toggle is labelled as a camera (not "FPS"), first-shift guidance is not
 * printed twice, the title column advertises its scroll, and a disabled
 * Owner Pass buy button looks disabled with its reason attached.
 */
describe('friction: controls match input', () => {
  it('touch phones start in touch mode; fine-pointer devices start in keys', () => {
    expect(initialInputMode(true)).toBe('touch');
    expect(initialInputMode(false)).toBe('keys');
  });

  it('last input wins on hybrid devices', () => {
    expect(inputModeForPointerType('touch')).toBe('touch');
    expect(inputModeForPointerType('mouse')).toBe('keys');
    expect(inputModeForPointerType('pen')).toBe('keys');
    expect(inputModeForPointerType('')).toBeNull();
  });

  it('joystick is touch-only and WASD/key hints are keys-only', () => {
    expect(showMoveStick('touch')).toBe(true);
    expect(showMoveStick('keys')).toBe(false);
    expect(showKeyHints('keys')).toBe(true);
    expect(showKeyHints('touch')).toBe(false);
  });

  it('TouchHud renders the stick only in touch mode', async () => {
    const src = await readSource('../TouchHud.tsx');
    expect(src).toContain('{showMoveStick(inputMode) && (');
    expect(src).toContain('data-testid="move-stick"');
  });
});

describe('friction: camera toggle label', () => {
  it('names the camera and the active view, never a frame rate', () => {
    expect(cameraModeLabel('fps')).toBe('CAM 1ST');
    expect(cameraModeLabel('tps')).toBe('CAM 3RD');
    expect(cameraModeLabel('overview')).toBe('CAM TOP');
    expect(cameraModeLabel('forks')).toBe('CAM FORKS');
    for (const mode of ['fps', 'tps', 'overview', 'forks'] as const) {
      expect(cameraModeLabel(mode)).not.toMatch(/^(FPS|TPS)$/);
    }
  });

  it('every camera label has Spanish', () => {
    for (const mode of ['fps', 'tps', 'overview', 'forks'] as const) {
      const en = cameraModeLabel(mode);
      expect(txIn('es', en)).not.toBe(en);
    }
    expect(txIn('es', 'Camera view: {0}. Activate to switch.', ['CAM 1ST'])).toContain('CÁM 1ª');
  });

  it('no HUD prints the raw internal camera mode name', async () => {
    for (const f of ['../TouchHud.tsx', '../ForkliftHud.tsx']) {
      const src = await readSource(f);
      expect(src).not.toContain('cameraMode.toUpperCase()');
      expect(src).toContain('cameraModeLabel(cameraMode)');
    }
  });

  it('help text describes the CAM button without FPS/TPS jargon', () => {
    const row = CONTROL_SECTIONS.flatMap((s) => s.rows).find((r) => r.action === 'Switch camera');
    expect(row?.touch).toContain('CAM button');
    expect(row?.touch).not.toMatch(/FPS|TPS/);
  });
});

describe('friction: first-shift guidance is not duplicated', () => {
  it('chip is compact only while the guide card covers the first shift', () => {
    expect(trackerCompact('first-shift', true)).toBe(true);
    expect(trackerCompact('first-shift', false)).toBe(false);
    expect(trackerCompact('campaign', true)).toBe(false);
    expect(trackerCompact('complete', true)).toBe(false);
  });

  it('compact chip suppresses NEXT/Then/step-count; full chip keeps them', async () => {
    const src = await readSource('../ObjectiveTracker.tsx');
    expect(src).toContain('{!compact && (');
    expect(src).toContain("banner.phase === 'first-shift' && !compact");
    expect(src).toContain('{!compact && banner.thenTitle && (');
    expect(src).toContain('data-testid="goal-next"');
  });
});

describe('friction: title scroll hint', () => {
  it('hint exists, is wired to overflow, and is translated', async () => {
    const src = await readSource('../TitleScreen.tsx');
    expect(src).toContain('data-testid="title-scroll-hint"');
    expect(src).toContain('onScroll={checkMoreBelow}');
    expect(STRINGS.en['title.scrollMore']).toBeTruthy();
    expect(STRINGS.es['title.scrollMore']).toBeTruthy();
    expect(STRINGS.es['title.scrollMore']).not.toBe(STRINGS.en['title.scrollMore']);
  });
});

describe('friction: pass buy disabled state', () => {
  it('reason is attached to the button and no price is invented', async () => {
    const src = await readSource('../PassStoreSheet.tsx');
    expect(src).toContain('data-testid="pass-buy-reason"');
    expect(src).toContain("aria-describedby={buyReasonKey ? 'pass-buy-reason' : undefined}");
    expect(src).toContain("'pass.msg.soldInApp'");
    expect(src).toContain("'pass.unavailable'");
    // Price still comes only from Play (ent.price); no hardcoded amount.
    expect(src).not.toMatch(/\$\d/);
  });

  it('disabled buy button is styled grey with a not-allowed cursor', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('.pass-buy:disabled');
    expect(css).toContain('cursor: not-allowed');
    expect(css).toContain('.pass-buy-reason');
  });
});

describe('friction: first-move hint placement', () => {
  it('ghost hint is a bottom pill, not floating mid-yard', async () => {
    const css = await readSource('../../styles.css');
    const friction = css.slice(css.indexOf('Friction fixes (2026-12-27)'));
    expect(friction).toContain('.control-ghost.look');
    expect(friction).toContain('bottom: calc(96px');
    expect(friction).not.toContain('top: 46%');
  });
});
