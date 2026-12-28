import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';
import { resolveBackAction, type BackNavState } from '../../sim/backNav';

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

describe('back / Esc: yard office and customizer (perfection lane A)', () => {
  const closed: BackNavState = {
    exitConfirmOpen: false,
    passStoreOpen: false,
    settingsOpen: false,
    achievementsOpen: false,
    helpOpen: false,
    titleScreenOpen: false,
    initialized: true,
    forklift: { isMounted: false },
    customizerOpen: false,
    foundryModalOpen: false,
    careerModalOpen: false,
    vehicleCrusherModalOpen: false,
    vehicleModalOpen: false,
    balerModalOpen: false,
    stripperModalOpen: false,
    negotiationModalOpen: false,
    endOfDayModalOpen: false,
    ledgerModalOpen: false,
    yardOfficeOpen: false,
    pauseMenuOpen: false,
  };

  it('back closes the yard office instead of opening pause on top of it', () => {
    expect(resolveBackAction({ ...closed, yardOfficeOpen: true })).toBe('close_yard_office');
    // Host-pause stacked under the office: office paints on top, closes first.
    expect(resolveBackAction({ ...closed, yardOfficeOpen: true, pauseMenuOpen: true })).toBe(
      'close_yard_office'
    );
    // A z-70 sheet over the office still closes first.
    expect(resolveBackAction({ ...closed, yardOfficeOpen: true, settingsOpen: true })).toBe(
      'close_settings'
    );
    expect(resolveBackAction({ ...closed, customizerOpen: true })).toBe('close_customizer');
  });

  it('hostBack closes the office and returns the customizer to pause, like its X', async () => {
    const host = await readSource('../hostBack.ts');
    expect(host).toContain("case 'close_yard_office':");
    expect(host).toContain('s.setYardOfficeOpen(false);');
    // CharacterCustomizer close() reopens pause; hardware back must match.
    expect(host).toMatch(
      /case 'close_customizer':[\s\S]*?s\.setCustomizerOpen\(false\);\s*s\.setPauseMenuOpen\(true\);/
    );
  });
});

describe('focus traps: pause / ledger / EOD / office / customizer', () => {
  it('every aria-modal card traps focus via useModalFocus on a tabIndex -1 panel', async () => {
    const modals = await readSource('../YardModals.tsx');
    expect(modals).toContain('useModalFocus(eodCardRef, endOfDayModalOpen && Boolean(endOfDaySummary))');
    expect(modals).toContain('useModalFocus(ledgerCardRef, ledgerModalOpen)');
    expect(modals).toContain('useModalFocus(pauseCardRef, pauseMenuOpen)');
    expect(modals.match(/tabIndex=\{-1\}/g)).toHaveLength(3);
    const office = await readSource('../YardOfficeSheet.tsx');
    expect(office).toContain('useModalFocus(panelRef, open)');
    expect(office).toContain('tabIndex={-1}');
    const customizer = await readSource('../CharacterCustomizer.tsx');
    expect(customizer).toContain('useModalFocus(cardRef, open)');
    expect(customizer).toContain('<div ref={cardRef} tabIndex={-1} className="customizer-card">');
    // Hook must run before the customizer's early return, or it never traps.
    expect(customizer.indexOf('useModalFocus(cardRef, open)')).toBeLessThan(
      customizer.indexOf('if (!open) return null;')
    );
  });
});

describe('toasts above sheets, on title, and top-band stacking', () => {
  it('toast banner sits above z-70 sheets and never blocks taps', async () => {
    const css = await readSource('../../styles.css');
    const toast = css.slice(css.indexOf('.toast-banner {'), css.indexOf('.toast-banner.reward'));
    expect(toast).toContain('z-index: 75;');
    expect(toast).toContain('pointer-events: none;');
    expect(css).toContain('.sheet-backdrop.top-layer');
    expect(css).toMatch(/\.sheet-backdrop\.top-layer \{[\s\S]*?z-index: 70;/);
  });

  it('App renders the toast on the title screen where TouchHud is unmounted', async () => {
    const app = await readSource('../../App.tsx');
    expect(app).toContain('{!inGame && <TitleToast />}');
    expect(app).toContain('function TitleToast()');
  });

  it('guide card/pill reserves top-band height; CARRY and toast stack below it', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('--guide-stack: 0px;');
    expect(css).toContain('.hud-root:has(.shift-guide-pill)');
    expect(css).toContain('.hud-root:has(.shift-guide-card)');
    expect(css).toContain('.hud-root:has(.shift-guide-card .shift-guide-list)');
    expect(css).toContain('top: calc(var(--top-band) + var(--guide-stack) + 2px);');
    expect(css).toContain('var(--guide-stack, 0px) + 50px');
  });
});
