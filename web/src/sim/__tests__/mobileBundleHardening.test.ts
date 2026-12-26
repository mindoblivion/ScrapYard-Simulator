import { describe, expect, it } from 'vitest';
import indexHtml from '../../../index.html?raw';
import machineModelsSrc from '../../scene/MachineModels.tsx?raw';
describe('mobile layout invariants', () => {
  it('viewport covers safe areas', () => {
    expect(indexHtml).toContain('width=device-width');
    expect(indexHtml).toContain('viewport-fit=cover');
  });
  // CSS safe-area invariants pinned in ui/__tests__/safeArea.test.ts
  it('GLB machines stay off until Walter device verdict', () => {
    expect(machineModelsSrc).toContain('export const GLB_MACHINES_ENABLED = false;');
  });
});
