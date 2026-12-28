import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';

/** Polish wave 2026-12-27: mobile-fit audit fixes stay in styles.css. */
describe('polish: mobile fit', () => {
  it('modal cards cap against padded backdrop, not raw viewport', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('max-height: min(90dvh, 100%)');
    expect(css).toContain('max-height: min(82dvh, 100%)');
  });
  it('forklift HUD keeps safe-area insets on phones', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('calc(6px + var(--safe-top))');
    expect(css).toContain('calc(6px + var(--safe-bottom))');
  });
  it('portrait tool belt lifts clear of stick/action band; customizer stacks', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('.tool-belt { bottom: calc(150px + var(--safe-bottom)); }');
    expect(css).toContain('.customizer-preview { flex: 0 0 34dvh; min-width: 0; }');
  });
  it('44px touch floor for forklift/keepsake/range controls', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('.forklift-sys-btn, .forklift-primary-action-btn,');
    expect(css).toContain(".offer-controls input[type='range']");
  });
  it('juice overlays follow measured top-bar height', async () => {
    const css = await readSource('../../styles.css');
    expect(css).toContain('var(--hud-top-h, 46px) + 18px');
  });
});
