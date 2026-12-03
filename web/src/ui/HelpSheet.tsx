import { useState } from 'react';
import { CheckCircle2, CircleHelp, Circle, Keyboard, Smartphone, X } from 'lucide-react';
import { CONTROL_SECTIONS, QUICK_TIPS, STATION_HELP } from '../sim/helpContent';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { useInputMode, type InputMode } from './inputMode';
import { useShiftGuide } from './useShiftGuide';

type HelpTab = 'controls' | 'guide' | 'stations' | 'tips';

/**
 * Controls & help: reachable from the pause menu, the guide card's "?" and
 * the forklift cab. Shows touch or keyboard controls (follows the last input,
 * with a switch), the full guide checklist, what every station does, and tips.
 */
export function HelpSheet() {
  const open = useGameStore((s) => s.helpOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const detected = useInputMode();
  const [override, setOverride] = useState<InputMode | null>(null);
  const mode = override ?? detected;
  const [tab, setTab] = useState<HelpTab>('controls');
  const guide = useShiftGuide();

  return (
    <AnimatedSheet
      open={open}
      sheetClassName="negotiation-sheet help-sheet"
      renderContent={() => (
        <>
          <div className="modal-header">
            <div>
              <h2>
                <CircleHelp size={18} className="accent-icon" /> CONTROLS & HELP
              </h2>
              <p className="modal-sub">Everything the yard expects of you, in one place.</p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setHelpOpen(false)}
              aria-label="Close help"
            >
              <X size={20} />
            </button>
          </div>

          <div className="tab-row help-tabs" role="tablist">
            {(
              [
                ['controls', 'Controls'],
                ['guide', `Guide ${guide.doneCount}/${guide.steps.length}`],
                ['stations', 'Stations'],
                ['tips', 'Tips'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`tab-btn ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="help-body">
            {tab === 'controls' && (
              <>
                <div className="help-mode-switch" role="group" aria-label="Show controls for">
                  <button
                    type="button"
                    className={`cz-chip ${mode === 'touch' ? 'active' : ''}`}
                    onClick={() => setOverride('touch')}
                  >
                    <Smartphone size={14} /> Touch
                  </button>
                  <button
                    type="button"
                    className={`cz-chip ${mode === 'keys' ? 'active' : ''}`}
                    onClick={() => setOverride('keys')}
                  >
                    <Keyboard size={14} /> Keyboard
                  </button>
                </div>
                {CONTROL_SECTIONS.map((sec) => (
                  <section key={sec.id} className="help-section">
                    <h3>{sec.title}</h3>
                    <dl className="help-grid">
                      {sec.rows.map((r) => (
                        <div key={r.action} className="help-row">
                          <dt>{r.action}</dt>
                          <dd>{mode === 'touch' ? r.touch : r.keys}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </>
            )}

            {tab === 'guide' && (
              <section className="help-section">
                <ol className="help-guide-list">
                  {guide.steps.map((st, i) => (
                    <li
                      key={st.id}
                      className={st.done ? 'done' : i === guide.activeIndex ? 'active' : ''}
                    >
                      {st.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                      <div>
                        <div className="help-guide-label">{st.label}</div>
                        {!st.done && (
                          <div className="help-guide-hint">
                            {mode === 'touch' ? st.hintTouch : st.hintKeys}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
                {guide.active && (
                  <button type="button" className="menu-btn" onClick={dismissShiftGuide}>
                    {shiftGuideDismissed ? 'Show guide card on screen' : 'Hide guide card'}
                  </button>
                )}
              </section>
            )}

            {tab === 'stations' && (
              <section className="help-section">
                {STATION_HELP.map((st) => (
                  <div key={st.id} className="help-station">
                    <div className="help-station-name">{st.name}</div>
                    <div className="help-station-where">{st.where}</div>
                    <div className="help-station-io">
                      <span>Takes: {st.takes}</span>
                      <span>Gives: {st.gives}</span>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {tab === 'tips' && (
              <section className="help-section">
                <ul className="help-tips">
                  {QUICK_TIPS.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </>
      )}
    />
  );
}
