import { tx, useLang } from '../i18n/strings';
import { useState } from 'react';
import { CheckCircle2, CircleHelp, Circle, Keyboard, Smartphone, X } from 'lucide-react';
import { CONTROL_SECTIONS, HOW_TO_PLAY, QUICK_TIPS, STATION_HELP } from '../sim/helpContent';
import { useT } from '../i18n/strings';
import { useGameStore } from '../sim/store';
import { AnimatedSheet } from './AnimatedSheet';
import { useInputMode, type InputMode } from './inputMode';
import { useShiftGuide } from './useShiftGuide';

type HelpTab = 'play' | 'controls' | 'guide' | 'stations' | 'tips';

/**
 * Controls & help: reachable from the pause menu, the guide card's "?" and
 * the forklift cab. Shows touch or keyboard controls (follows the last input,
 * with a switch), the full guide checklist, what every station does, and tips.
 */
export function HelpSheet() {
  const t = useT();
  useLang();
  const open = useGameStore((s) => s.helpOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const dismissShiftGuide = useGameStore((s) => s.dismissShiftGuide);
  const detected = useInputMode();
  const [override, setOverride] = useState<InputMode | null>(null);
  const mode = override ?? detected;
  const [tab, setTab] = useState<HelpTab>('play');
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
                <CircleHelp size={18} className="accent-icon" /> {t('help.title')}
              </h2>
              <p className="modal-sub">{t('help.sub')}</p>
            </div>
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setHelpOpen(false)}
              aria-label={t('help.closeAria')}
            >
              <X size={20} />
            </button>
          </div>

          <div className="tab-row help-tabs" role="tablist">
            {(
              [
                ['play', t('help.tab.play')],
                ['controls', t('help.tab.controls')],
                [
                  'guide',
                  t('help.tab.guide', {
                    done: guide.doneCount,
                    total: guide.steps.length,
                  }),
                ],
                ['stations', t('help.tab.stations')],
                ['tips', t('help.tab.tips')],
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
                {tx(label)}
              </button>
            ))}
          </div>

          <div className="help-body">
            {tab === 'play' && (
              <>
                {HOW_TO_PLAY.map((sec) => (
                  <section key={sec.id} className="help-section" data-testid={`howto-${sec.id}`}>
                    <h3>{tx(sec.title)}</h3>
                    <ul className="help-tips">
                      {sec.lines.map((line) => (
                        <li key={line}>{tx(line)}</li>
                      ))}
                    </ul>
                  </section>
                ))}
              </>
            )}

            {tab === 'controls' && (
              <>
                <div className="help-mode-switch" role="group" aria-label={t('help.tab.controls')}>
                  <button
                    type="button"
                    className={`cz-chip ${mode === 'touch' ? 'active' : ''}`}
                    onClick={() => setOverride('touch')}
                  >
                    <Smartphone size={14} /> {t('help.touch')}
                  </button>
                  <button
                    type="button"
                    className={`cz-chip ${mode === 'keys' ? 'active' : ''}`}
                    onClick={() => setOverride('keys')}
                  >
                    <Keyboard size={14} /> {t('help.keyboard')}
                  </button>
                </div>
                {CONTROL_SECTIONS.map((sec) => (
                  <section key={sec.id} className="help-section">
                    <h3>{t(`help.sec.${sec.id}`)}</h3>
                    <dl className="help-grid">
                      {sec.rows.map((r) => (
                        <div key={r.action} className="help-row">
                          <dt>{tx(r.action)}</dt>
                          <dd>{tx(mode === 'touch' ? r.touch : r.keys)}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
              </>
            )}

            {tab === 'guide' && (
              <section className="help-section">
                <p className="help-guide-hint">
                  {tx("Your first shift, step by step. The goal banner and the orange beacon always point at the current step; finishing one moves you to the next.")}
                </p>
                <ol className="help-guide-list">
                  {guide.steps.map((st, i) => (
                    <li
                      key={st.id}
                      className={st.done ? 'done' : i === guide.activeIndex ? 'active' : ''}
                    >
                      {st.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                      <div>
                        <div className="help-guide-label">{tx(st.label)}</div>
                        {!st.done && (
                          <div className="help-guide-hint">
                            {tx(mode === 'touch' ? st.hintTouch : st.hintKeys)}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
                {guide.active && (
                  <button type="button" className="menu-btn" onClick={dismissShiftGuide}>
                    {shiftGuideDismissed ? t('help.showGuideCard') : t('help.hideGuideCard')}
                  </button>
                )}
              </section>
            )}

            {tab === 'stations' && (
              <section className="help-section">
                {STATION_HELP.map((st) => (
                  <div key={st.id} className="help-station">
                    <div className="help-station-name">{tx(st.name)}</div>
                    <div className="help-station-where">{tx(st.where)}</div>
                    <div className="help-station-io">
                      <span>
                        {t('help.takes')} {tx(st.takes)}
                      </span>
                      <span>
                        {t('help.gives')} {tx(st.gives)}
                      </span>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {tab === 'tips' && (
              <section className="help-section">
                <ul className="help-tips">
                  {QUICK_TIPS.map((tItem) => (
                    <li key={tItem}>{tx(tItem)}</li>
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
