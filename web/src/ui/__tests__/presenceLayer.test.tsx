import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PresenceContext } from 'framer-motion';
import { PresenceLayer } from '../PresenceLayer';
import { END_SHIFT_CONFIRM_MS, endShiftTapDecision } from '../../sim/simulatorSystems';

function render(isPresent: boolean) {
  return renderToStaticMarkup(
    <PresenceContext.Provider
      value={{
        id: 'test',
        isPresent,
        initial: false,
        custom: undefined,
        register: () => () => {},
        onExitComplete: () => {},
      }}
    >
      <PresenceLayer className="modal-backdrop" style={{ zIndex: 30 }}>
        <button type="button">Resume</button>
      </PresenceLayer>
    </PresenceContext.Provider>
  );
}

describe('PresenceLayer: a closing backdrop never swallows the next tap', () => {
  it('an open layer takes taps as usual', () => {
    const html = render(true);
    expect(html).not.toContain('data-exiting');
    expect(html).not.toContain('pointer-events:none');
  });

  it('a layer that is animating out turns pointer events off at once', () => {
    const html = render(false);
    expect(html).toContain('data-exiting="true"');
    expect(html).toContain('pointer-events:none');
    expect(html).toContain('z-index:30');
  });
});

describe('END SHIFT two-tap confirm', () => {
  it('first tap arms, a second tap inside the window ends the shift', () => {
    expect(endShiftTapDecision(null, 1000, 200)).toBe('arm');
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS - 1, 200)).toBe('end');
  });
  it('a late second tap re-arms instead of ending', () => {
    expect(endShiftTapDecision(1000, 1000 + END_SHIFT_CONFIRM_MS + 1, 200)).toBe('arm');
  });
  it('with the clock run out, one tap ends the shift', () => {
    expect(endShiftTapDecision(null, 5, 0)).toBe('end');
  });
});
