import { describe, expect, it } from 'vitest';
import { STRINGS } from '../../i18n/strings';
import { readSource } from './readSource';

/**
 * Machine specialisation is permanent (locks the other two lines for the
 * yard), so its buy button must never purchase on a single tap: first tap
 * arms it with the permanent warning + price + effect, a second tap on the
 * same button confirms, and cancel / another line / tab switch / closing
 * the ledger disarms it.
 */
describe('specialisation two-step confirm', () => {
  it('first tap only arms; chooseSpecialization runs only from the armed state', async () => {
    const src = await readSource('../YardModals.tsx');
    expect(src).toContain('const [armedSpec, setArmedSpec]');
    // No direct one-tap purchase handler left on the spec button.
    expect(src).not.toContain('onClick={() => chooseSpecialization(spec.id)}');
    const handler = src.slice(src.indexOf('data-testid={`spec-buy-${spec.id}`}'));
    expect(handler.indexOf('setArmedSpec(spec.id)')).toBeGreaterThan(-1);
    expect(handler.indexOf('setArmedSpec(spec.id)')).toBeLessThan(
      handler.indexOf('chooseSpecialization(spec.id)'),
    );
    expect(handler).toContain('if (!armed)');
  });

  it('armed state shows the permanent warning with price/effect and a cancel', async () => {
    const src = await readSource('../YardModals.tsx');
    expect(src).toContain('data-testid={`spec-confirm-${spec.id}`}');
    expect(src).toContain("t('ledger.specArmWarning'");
    expect(src).toContain('data-testid={`spec-cancel-${spec.id}`}');
    expect(src).toContain("t('ledger.specConfirm', { price })");
  });

  it('cancel, tab switch, ledger close and choosing all disarm', async () => {
    const src = await readSource('../YardModals.tsx');
    expect(src).toContain(
      "if (!ledgerModalOpen || ledgerTab !== 'upgrades' || specialization)",
    );
    // Cancel button and the confirm path both clear the armed line; arming
    // another line replaces it (single armedSpec slot).
    expect(src.match(/setArmedSpec\(null\)/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it('warning and confirm strings exist in English and Spanish with price', () => {
    for (const lang of ['en', 'es'] as const) {
      const warning = STRINGS[lang]['ledger.specArmWarning'];
      expect(warning).toContain('{name}');
      expect(warning).toContain('${price}');
      expect(warning).toContain('{effect}');
      expect(STRINGS[lang]['ledger.specConfirm']).toContain('${price}');
    }
    expect(STRINGS.en['ledger.specArmWarning']).toMatch(/Permanent/);
    expect(STRINGS.en['ledger.specArmWarning']).toMatch(/cannot be undone/);
    expect(STRINGS.es['ledger.specArmWarning']).toMatch(/permanente/);
    expect(STRINGS.es['ledger.specArmWarning']).toMatch(/no se puede deshacer/);
  });
});
