import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';
const css = await readSource('../../styles.css');
const ui = await readSource('../CustomerNegotiationSheet.tsx');
const strings = await readSource('../../i18n/strings.ts');
describe('continue perfection QA', () => {
  it('keeps focus and reduced-motion safeguards', () => {
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
  it('labels offer controls in both languages', () => {
    expect(ui).toContain("aria-label={t('cust.yourOffer')}");
    expect(ui.match(/cust\.adjustOffer/g)).toHaveLength(4);
    expect(strings.match(/'cust\.adjustOffer'/g)).toHaveLength(2);
  });
});
