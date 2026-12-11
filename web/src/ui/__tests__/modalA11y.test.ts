import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';

/**
 * Regression guards for the 2026-12-11 UI/UX + accessibility audit.
 * Source-level checks (the established pattern here): they pin the wiring
 * that a device / screen-reader pass would otherwise have to rediscover.
 */
describe('modal accessibility', () => {
  it('sheets are named modal dialogs with focus trapped inside', async () => {
    const sheet = await readSource('../AnimatedSheet.tsx');
    expect(sheet).toContain('role="dialog"');
    expect(sheet).toContain('aria-modal="true"');
    expect(sheet).toContain('useModalFocus(panelRef, open)');
    const hook = await readSource('../useModalFocus.ts');
    expect(hook).toContain("e.key !== 'Tab'");
    expect(hook).toContain('previouslyFocused');
  });

  it('a closing layer leaves the accessibility tree, not just pointer events', async () => {
    const layer = await readSource('../PresenceLayer.tsx');
    expect(layer).toContain('aria-hidden={isPresent ? undefined : true}');
  });

  it('pause / EOD / ledger cards and the exit confirm are modal dialogs', async () => {
    const modals = await readSource('../YardModals.tsx');
    expect(modals.match(/aria-modal="true"/g)).toHaveLength(3);
    const exit = await readSource('../ExitConfirm.tsx');
    expect(exit).toContain('aria-modal="true"');
    expect(exit).toContain('aria-describedby="exit-confirm-sub"');
    expect(exit).toContain('useModalFocus(cardRef, open)');
  });

  it('Escape backs out on the title screen too (TouchHud is not mounted there)', async () => {
    const app = await readSource('../../App.tsx');
    expect(app).toContain("if (e.code === 'Escape') handleHostBack();");
    expect(app).toContain('PanelErrorBoundary');
  });

  it('keyboard focus is visible and small controls meet the 44px floor', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain(':focus-visible');
    expect(css).toMatch(/\.forklift-btn-pill,[\s\S]*?min-height: 44px/);
    expect(css).toContain('.shift-guide-close::after');
  });

  it('toasts are announced and the loading bar is a labelled progressbar', async () => {
    const hud = await readSource('../TouchHud.tsx');
    expect(hud.match(/role="status" aria-live="polite"/g)).toHaveLength(2);
    const loading = await readSource('../LoadingOverlay.tsx');
    expect(loading).toContain('aria-valuemin={0}');
    expect(loading).toContain('aria-valuemax={100}');
  });
});
