import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';
const ui = await readSource('../VehicleSheet.tsx');
describe('autopilot continue QA', () => {
  it('labels vehicle offer controls', () => {
    expect(ui).toContain("aria-label={t('veh.yourOffer')}");
    expect(ui.match(/cust\.adjustOffer/g)).toHaveLength(4);
  });
});
