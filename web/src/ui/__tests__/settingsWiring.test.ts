import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';

/** Settings v2: no dead controls. Each new control must reach the code that applies it. */
describe('settings v2 wiring', () => {
  it('every big purchase button goes through guardSpend', async () => {
    const office = await readSource('../YardOfficeSheet.tsx');
    for (const call of ['hireCrew()', 'buyBulkLot()', 'buyEstateCrate()', 'buyMaintenance()']) {
      expect(office).toContain(`() => ${call})`);
    }
    expect(office).not.toMatch(/onClick=\{(buyBulkLot|buyEstateCrate|buyMaintenance)\}/);
    const ledger = await readSource('../YardModals.tsx');
    expect(ledger).toContain("guardSpend(cost, 'machine', spec.name, () => purchaseUpgrade(spec.id))");
    const vehicle = await readSource('../VehicleSheet.tsx');
    expect(vehicle).toContain("guardSpend(activeAsk, 'vehicle'");
    expect(vehicle).not.toContain('onClick={acceptVehicleAsking}');
    const cust = await readSource('../CustomerNegotiationSheet.tsx');
    expect(cust).not.toContain('onClick={acceptCustomerAsking}');
  });

  it('battery saver / effects / ui scale / hydraulics reach the renderer and HUD', async () => {
    const canvas = await readSource('../../scene/GameCanvas.tsx');
    expect(canvas).toContain('useEffectiveGraphics()');
    expect(canvas).not.toContain('s.settings.fpsCap');
    const particles = await readSource('../../scene/ParticleEffects.tsx');
    expect(particles).toContain('st.effectsEnabled !== false && !st.batterySaver');
    const atmo = await readSource('../../scene/Atmosphere.tsx');
    expect(atmo).toContain('effectsOn');
    const app = await readSource('../../App.tsx');
    expect(app).toContain("setProperty('--ui-scale'");
    expect(app).toContain('<SpendConfirmDialog />');
    const fork = await readSource('../ForkliftHud.tsx');
    for (const k of ['forkRaise', 'forkLower', 'mastTiltBack', 'mastTiltFwd']) expect(fork).toContain(`{...bindHydro('${k}')}`);
    const css = await readSource('../../styles.css');
    expect(css).toContain('scale(var(--ui-scale, 1))');
  });

  it('back closes a confirm step inside Settings before the sheet', async () => {
    const sheet = await readSource('../SettingsSheet.tsx');
    expect(sheet).toContain('pushBackInterceptor(');
    const back = await readSource('../hostBack.ts');
    expect(back.indexOf('backInterceptors[i]()')).toBeLessThan(back.indexOf('resolveBackAction('));
  });

  it('restore purchases is hidden without a live store and on the Amazon build', async () => {
    const sheet = await readSource('../SettingsSheet.tsx');
    expect(sheet).toContain("entPlatform === 'android' && entStoreAvailable && !isAmazonFlavor()");
    expect(sheet).toContain('{canRestore && (');
  });
});
