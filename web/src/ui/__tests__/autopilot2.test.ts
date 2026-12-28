import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';
const ach = await readSource('../AchievementsSheet.tsx');
const veh = await readSource('../VehicleSheet.tsx');
const modals = await readSource('../YardModals.tsx');
describe('autopilot2 QA', () => {
  it('tab buttons expose pressed state', () => {
    expect(ach.match(/aria-pressed=\{tab ===/g)).toHaveLength(2);
    expect(veh).toContain('aria-pressed={activeStage === st}');
    expect(modals.match(/aria-pressed=\{ledgerTab ===/g)).toHaveLength(6);
    expect(modals.match(/aria-pressed=\{priceFilter ===/g)).toHaveLength(2);
  });
});
