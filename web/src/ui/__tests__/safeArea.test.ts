import { describe, expect, it } from 'vitest';
import { readSource } from './readSource';

// Read from disk: vitest stubs CSS imports (even ?raw) to an empty string.
const css = await readSource('../../styles.css');
const mainActivity = await readSource('../../../../app/src/main/java/com/mindoblivion/scrapyard/MainActivity.kt');

describe('safe area (notch, punch-hole, gesture bar)', () => {
  it('each --safe-* var takes the larger of env() and the Android-bridged inset', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(css).toContain(`--android-safe-${side}: 0px;`);
      expect(css).toContain(
        `--safe-${side}: max(env(safe-area-inset-${side}, 0px), var(--android-safe-${side}));`,
      );
    }
  });

  it('no rule reads env(safe-area-inset-*) directly (that would skip the Android bridge)', () => {
    const uses = css.match(/env\(safe-area-inset-[a-z]+/g) ?? [];
    expect(uses).toHaveLength(4); // only the four :root definitions
  });

  it('the Android host bridges cutout, system-bar and gesture insets into the same vars', () => {
    expect(mainActivity).toContain('WindowInsetsCompat.Type.displayCutout()');
    expect(mainActivity).toContain('WindowInsetsCompat.Type.mandatorySystemGestures()');
    for (const side of ['top', 'right', 'bottom', 'left']) {
      expect(mainActivity).toContain(`'--android-safe-${side}'`);
    }
    expect(mainActivity).not.toMatch(/setProperty\('--safe-/);
  });

  it('the FPS counter sits bottom-centre under the sheet backdrop, clear of the top HUD and sheet borders', () => {
    const rule = css.slice(css.indexOf('.fps-counter {'), css.indexOf('}', css.indexOf('.fps-counter {')));
    expect(rule).toContain('bottom: calc(var(--safe-bottom)');
    expect(rule).not.toMatch(/\btop:/);
    const z = Number(/z-index:\s*(\d+)/.exec(rule)?.[1]);
    const sheetZ = Number(/\.sheet-backdrop \{[^}]*z-index:\s*(\d+)/.exec(css)?.[1]);
    expect(z).toBeLessThan(sheetZ);
  });
});
