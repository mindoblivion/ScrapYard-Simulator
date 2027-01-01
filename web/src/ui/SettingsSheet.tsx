import { useState, type ReactNode } from 'react';
import {
  Accessibility,
  Crown,
  Download,
  Gamepad2,
  Info,
  Languages,
  Lock,
  Monitor,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useGameStore } from '../sim/store';
import { getHostStore } from '../sim/platformBridge';
import { restoreYardOwnerPass, useEntitlements } from '../sim/entitlements';
import type { GameSettings, GfxSetting, LanguageCode, ViewDistance, WeightUnit } from '../sim/saveSystem';
import { AUTOSAVE_INTERVALS, resetSection, type SettingsSection } from '../sim/settingsModel';
import { AnimatedSheet } from './AnimatedSheet';
import { PassControls } from './PassStoreSheet';
import { tx, useT, type StringKey } from '../i18n/strings';
import { difficultyDef, formatMult } from '../sim/difficulty';
import { feedbackMailto } from '../sim/feedback';
import privacyPolicy from '../../../play/PRIVACY_POLICY.md?raw';
import privacyPolicyEs from '../../../play/PRIVACY_POLICY_ES.md?raw';

const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? '2.0';

type Tab = SettingsSection | 'data' | 'about';
const TABS: Array<{ id: Tab; label: StringKey; icon: ReactNode }> = [
  { id: 'audio', label: 'tab.audio', icon: <Volume2 size={15} /> },
  { id: 'graphics', label: 'tab.graphics', icon: <Monitor size={15} /> },
  { id: 'controls', label: 'tab.controls', icon: <Gamepad2 size={15} /> },
  { id: 'gameplay', label: 'tab.gameplay', icon: <SlidersHorizontal size={15} /> },
  { id: 'accessibility', label: 'tab.accessibility', icon: <Accessibility size={15} /> },
  { id: 'language', label: 'tab.language', icon: <Languages size={15} /> },
  { id: 'data', label: 'tab.data', icon: <Save size={15} /> },
  { id: 'about', label: 'tab.about', icon: <Info size={15} /> },
];

const KEY_BINDINGS: Array<[string, string]> = [
  ['W A S D / Arrows', 'Walk · drive'],
  ['Shift', 'Sprint'],
  ['Mouse drag', 'Look'],
  ['E', 'Grab · use · interact'],
  ['F', 'Drop held item · lower forks'],
  ['V', 'Inspect'],
  ['1 / 2 (M)', 'Hands / magnet'],
  ['C', 'Camera mode'],
  ['R / F · T / G', 'Forklift: forks up/down · tilt'],
  ['Space', 'Forklift brake'],
  ['H · I · P · Q', 'Forklift: horn · engine · park brake · exit'],
  ['Esc', 'Pause · back'],
];

const LICENSES: Array<[string, string]> = [
  ['Worker models & base animations — Quaternius Ultimate Modular Men/Women', 'CC0 1.0'],
  ['Generated hair, beards, hats, gear and extra clips (from the CC0 kits)', 'CC0 1.0'],
  ['Textures, sky, decals, posters — procedural, this game', 'Project licence'],
  ['Sound effects & music — synthesised at runtime, this game', 'Project licence'],
  ['three.js, React Three Fiber, React, zustand, framer-motion', 'MIT'],
  ['lucide-react icons', 'ISC'],
  ['AndroidX libraries', 'Apache 2.0'],
  ['Google Play Billing Library', 'Android SDK licence'],
  ['ieee754 (transitive)', 'BSD-3-Clause'],
];

/* ---------------- small controls ---------------- */

function Toggle({ label, checked, onChange, testId }: { label: string; checked: boolean; onChange: (v: boolean) => void; testId?: string }) {
  return (
    <label className="setting-row">
      <span>{label}</span>
      <input type="checkbox" data-testid={testId} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  testId,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  testId?: string;
}) {
  return (
    <label className="setting-row setting-slider">
      <span>
        {label} <b className="tabular">{format(value)}</b>
      </span>
      <input
        type="range"
        aria-label={label}
        data-testid={testId}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
  testId,
  note,
}: {
  label: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
  testId?: string;
  note?: string;
}) {
  return (
    <label className="setting-row">
      <span>
        {label}
        {note && <small className="setting-inline-note"> · {note}</small>}
      </span>
      <select
        aria-label={label}
        data-testid={testId}
        value={String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          const match = options.find(([v]) => String(v) === raw);
          if (match) onChange(match[0]);
        }}
      >
        {options.map(([v, l]) => (
          <option key={String(v)} value={String(v)}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const mult = (v: number) => `${v.toFixed(1)}x`;

/** Settings: tabbed sections, each with Reset to defaults. Reachable from the title and pause menus. */
export function SettingsSheet() {
  const open = useGameStore((s) => s.settingsOpen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const shiftGuideDismissed = useGameStore((s) => s.shiftGuideDismissed);
  const inGame = useGameStore((s) => s.initialized && !s.titleScreenOpen);
  const saveSlot = useGameStore((s) => s.saveSlot);
  const difficulty = useGameStore((s) => s.difficulty);
  const ownsPass = useEntitlements((s) => s.ownsPass);
  const activeStore = getHostStore();
  const entBusy = useEntitlements((s) => s.busy);
  const entMessage = useEntitlements((s) => s.message);
  const entMessageKey = useEntitlements((s) => s.messageKey);
  const t = useT();
  const [tab, setTab] = useState<Tab>('audio');
  const [resetStep, setResetStep] = useState(0);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const close = () => {
    setResetStep(0);
    useGameStore.getState().setSettingsOpen(false);
  };
  const set = (p: Partial<GameSettings>) => updateSettings(p);
  const s = settings;

  const resetTab = (section: SettingsSection) => {
    const next = resetSection(useGameStore.getState().settings, section);
    updateSettings(next);
    if (section === 'gameplay' && inGame && useGameStore.getState().shiftGuideDismissed) {
      useGameStore.getState().dismissShiftGuide();
    }
    const label = TABS.find((x) => x.id === section)!.label;
    useGameStore.getState().showToast(t('settings.resetDone', { section: t(label) }));
  };

  const body = (): ReactNode => {
    switch (tab) {
      case 'audio':
        return (
          <>
            <Toggle label={t('set.sound')} testId="set-sound" checked={s.soundEnabled} onChange={(v) => set({ soundEnabled: v })} />
            <Slider label={t('set.master')} testId="set-master" value={s.masterVolume ?? 1} min={0} max={1} step={0.05} format={pct} onChange={(v) => set({ masterVolume: v })} />
            <Slider label={t('set.music')} testId="set-music" value={s.musicVolume ?? 0.45} min={0} max={1} step={0.05} format={pct} onChange={(v) => set({ musicVolume: v })} />
            <Slider label={t('set.sfx')} testId="set-sfx" value={s.sfxVolume ?? 0.85} min={0} max={1} step={0.05} format={pct} onChange={(v) => set({ sfxVolume: v })} />
            <Slider label={t('set.ambient')} testId="set-ambient" value={s.ambientVolume ?? 0.6} min={0} max={1} step={0.05} format={pct} onChange={(v) => set({ ambientVolume: v })} />
            <Toggle label={t('set.muteBg')} testId="set-mute-bg" checked={s.muteInBackground !== false} onChange={(v) => set({ muteInBackground: v })} />
          </>
        );
      case 'graphics':
        return (
          <>
            <Choice<GfxSetting>
              label={t('set.quality')}
              testId="set-quality"
              value={s.gfxTier ?? 'auto'}
              options={[
                ['auto', t('set.q.auto')],
                ['low', t('set.q.low')],
                ['medium', t('set.q.medium')],
                ['high', t('set.q.high')],
              ]}
              onChange={(v) => set({ gfxTier: v })}
            />
            <Slider label={t('set.renderScale')} testId="set-render-scale" value={s.renderScale ?? 1} min={0.5} max={1} step={0.05} format={pct} onChange={(v) => set({ renderScale: v })} />
            <Toggle label={t('set.shadows')} testId="set-shadows" checked={s.shadowsEnabled !== false} onChange={(v) => set({ shadowsEnabled: v })} />
            <Choice<ViewDistance>
              label={t('set.viewDistance')}
              testId="set-view-distance"
              value={s.viewDistance ?? 'far'}
              options={[
                ['near', t('set.vd.near')],
                ['medium', t('set.vd.medium')],
                ['far', t('set.vd.far')],
              ]}
              onChange={(v) => set({ viewDistance: v })}
            />
            <Choice<30 | 60>
              label={t('set.fpsCap')}
              testId="set-fps-cap"
              value={s.fpsCap}
              options={[
                [60, t('set.fps60')],
                [30, t('set.fps30')],
              ]}
              onChange={(v) => set({ fpsCap: v })}
            />
            <Toggle label={t('set.showFps')} testId="set-show-fps" checked={Boolean(s.showFps)} onChange={(v) => set({ showFps: v })} />
            <Slider label={t('set.brightness')} testId="set-brightness" value={s.brightness ?? 1} min={0.7} max={1.4} step={0.05} format={pct} onChange={(v) => set({ brightness: v })} />
            <p className="setting-note">{t('set.textureNote')}</p>
          </>
        );
      case 'controls':
        return (
          <>
            <Slider label={t('set.lookX')} testId="set-look-x" value={s.lookSensitivity} min={0.3} max={2.5} step={0.1} format={mult} onChange={(v) => set({ lookSensitivity: v })} />
            <Slider label={t('set.lookY')} testId="set-look-y" value={s.lookSensitivityY ?? 1} min={0.3} max={2.5} step={0.1} format={mult} onChange={(v) => set({ lookSensitivityY: v })} />
            <Toggle label={t('set.invertY')} testId="set-invert-y" checked={Boolean(s.invertY)} onChange={(v) => set({ invertY: v })} />
            <Slider label={t('set.stickSize')} testId="set-stick-size" value={s.joystickSize ?? 1} min={0.8} max={1.3} step={0.05} format={pct} onChange={(v) => set({ joystickSize: v })} />
            <Slider label={t('set.stickOpacity')} testId="set-stick-opacity" value={s.joystickOpacity ?? 0.85} min={0.3} max={1} step={0.05} format={pct} onChange={(v) => set({ joystickOpacity: v })} />
            <Toggle label={t('set.leftHanded')} testId="set-left-handed" checked={Boolean(s.leftHandedHud)} onChange={(v) => set({ leftHandedHud: v })} />
            <Toggle label={t('set.haptics')} testId="set-haptics" checked={s.hapticsEnabled} onChange={(v) => set({ hapticsEnabled: v })} />
            <Slider label={t('set.hapticStrength')} testId="set-haptic-strength" value={s.hapticStrength ?? 1} min={0.25} max={1.5} step={0.05} format={pct} onChange={(v) => set({ hapticStrength: v })} />
            <div className="settings-subhead">{t('set.keys')}</div>
            <table className="keybind-table">
              <tbody>
                {KEY_BINDINGS.map(([k, a]) => (
                  <tr key={k}>
                    <td>
                      <kbd>{tx(k)}</kbd>
                    </td>
                    <td>{tx(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        );
      case 'gameplay':
        return (
          <>
            {inGame && (
              <p className="setting-note" data-testid="settings-difficulty">
                {t('difficulty.current', {
                  name: t(`difficulty.${difficulty}`),
                  line: t('difficulty.line', {
                    payout: formatMult(difficultyDef(difficulty).payoutMult),
                    costs: formatMult(difficultyDef(difficulty).costMult),
                    xp: formatMult(difficultyDef(difficulty).xpMult),
                  }),
                })}{' '}
                {t('difficulty.included')} {t('difficulty.excluded')}
              </p>
            )}
            <Toggle
              label={t('set.hints')}
              testId="set-hints"
              checked={s.showHints !== false && !(inGame && shiftGuideDismissed)}
              onChange={(v) => {
                set({ showHints: v });
                const st = useGameStore.getState();
                if (inGame && v && st.shiftGuideDismissed) st.dismissShiftGuide();
              }}
            />
            <Toggle label={t('set.headBob')} testId="set-head-bob" checked={Boolean(s.headBob)} onChange={(v) => set({ headBob: v })} />
            <Slider label={t('set.fov')} testId="set-fov" value={s.fov ?? 64} min={55} max={85} step={1} format={(v) => `${Math.round(v)}°`} onChange={(v) => set({ fov: v })} />
            <Choice<WeightUnit>
              label={t('set.units')}
              testId="set-units"
              value={s.units ?? 'kg'}
              options={[
                ['kg', 'kg'],
                ['lb', 'lb'],
              ]}
              onChange={(v) => set({ units: v })}
            />
            <Choice<number>
              label={t('set.autosave')}
              testId="set-autosave"
              value={s.autosaveIntervalSec ?? 60}
              options={AUTOSAVE_INTERVALS.map((n) => [
                n,
                n === 0 ? t('set.autosaveOff') : n < 60 ? t('set.everySec', { n }) : t('set.everyMin', { n: n / 60 }),
              ])}
              onChange={(v) => set({ autosaveIntervalSec: v })}
            />
            {activeStore === 'amazon' ? null : ownsPass ? (
              <PassControls />
            ) : (
              <button
                type="button"
                className="setting-row locked-row"
                onClick={() => useGameStore.getState().setPassStoreOpen(true, inGame ? 'pause' : 'title')}
              >
                <span>
                  <Crown size={12} /> {tx("2x shift speed · Auto-sort conveyor")}
                </span>
                <span className="locked-chip">
                  <Lock size={12} /> {tx("Yard Owner Pass")}
                </span>
              </button>
            )}
          </>
        );
      case 'accessibility':
        return (
          <>
            <Slider label={t('set.textSize')} testId="set-text-size" value={s.textScale ?? 1} min={0.85} max={1.4} step={0.05} format={pct} onChange={(v) => set({ textScale: v })} />
            <Toggle label={t('set.colorblind')} testId="set-colorblind" checked={s.colorblindCues !== false} onChange={(v) => set({ colorblindCues: v })} />
            <Toggle label={t('set.reduceMotion')} testId="set-reduce-motion" checked={Boolean(s.reduceMotion)} onChange={(v) => set({ reduceMotion: v })} />
            <Toggle label={t('set.highContrast')} testId="set-high-contrast" checked={Boolean(s.highContrastHud)} onChange={(v) => set({ highContrastHud: v })} />
          </>
        );
      case 'language':
        return (
          <>
            <Choice<LanguageCode>
              label={t('set.language')}
              testId="set-language"
              value={s.language ?? 'en'}
              options={[
                ['en', 'English'],
                ['es', 'Español'],
              ]}
              onChange={(v) => set({ language: v })}
            />
            <p className="setting-note">{t('set.langNote')}</p>
          </>
        );
      case 'data':
        return inGame ? (
          <>
            <p className="setting-note">{t('data.note')}</p>
            <div className="settings-btn-row">
              <button type="button" className="menu-btn" data-testid="data-export" onClick={() => void useGameStore.getState().exportSave()}>
                <Download size={16} />
                <span>{t('data.export')}</span>
              </button>
              <button type="button" className="menu-btn" data-testid="data-import" onClick={() => void useGameStore.getState().importSave()}>
                <Upload size={16} />
                <span>{t('data.import')}</span>
              </button>
            </div>
            {resetStep === 0 && (
              <button type="button" className="menu-btn danger" data-testid="data-reset" onClick={() => setResetStep(1)}>
                <RotateCcw size={16} />
                <span>{t('data.reset')}</span>
              </button>
            )}
            {resetStep > 0 && (
              <div className="confirm-row" role="alert" data-testid="data-reset-confirm">
                <span>{resetStep === 1 ? t('data.resetConfirm1', { slot: saveSlot }) : t('data.resetConfirm2')}</span>
                <button
                  type="button"
                  className="menu-btn danger"
                  data-testid={resetStep === 1 ? 'data-reset-yes' : 'data-reset-really'}
                  onClick={() => {
                    if (resetStep === 1) {
                      setResetStep(2);
                      return;
                    }
                    setResetStep(0);
                    const st = useGameStore.getState();
                    st.setSettingsOpen(false);
                    st.setPauseMenuOpen(false);
                    void st.resetNewGame();
                  }}
                >
                  <span>{resetStep === 1 ? t('data.resetYes') : t('data.resetReally')}</span>
                </button>
                <button type="button" className="menu-btn" data-testid="data-reset-cancel" onClick={() => setResetStep(0)}>
                  <span>{t('data.cancel')}</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="setting-note">{t('data.inGameOnly')}</p>
        );
      case 'about':
        return (
          <>
            <p className="setting-row" data-testid="about-version">
              <span>Scrap Yard Simulator</span>
              <b className="tabular">{t('about.version', { v: APP_VERSION })}</b>
            </p>
            <div className="settings-subhead">{t('about.credits')}</div>
            <p className="setting-note">{t('about.creditsText')}</p>
            <div className="settings-subhead">{t('about.licenses')}</div>
            <table className="keybind-table">
              <tbody>
                {LICENSES.filter(([name]) => activeStore === 'amazon' ? !name.startsWith('Google Play') : activeStore === 'play' ? !name.startsWith('Amazon Appstore') : !name.startsWith('Google Play') && !name.startsWith('Amazon Appstore')).map(([a, l]) => (
                  <tr key={a}>
                    <td>{tx(a)}</td>
                    <td>
                      <b>{tx(l)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="settings-btn-row">
              <button type="button" className="menu-btn" data-testid="about-privacy" onClick={() => setShowPrivacy((v) => !v)}>
                <Info size={16} />
                <span>{t('about.privacy')}</span>
              </button>
              {activeStore !== 'amazon' && (
                <button type="button" className="menu-btn" data-testid="about-restore" disabled={entBusy} onClick={() => restoreYardOwnerPass()}>
                  <RotateCcw size={16} />
                  <span>{t('about.restore')}</span>
                </button>
              )}
            </div>
            {activeStore !== 'amazon' && (entMessageKey || entMessage) && (
              <p className="setting-note" role="status" data-testid="about-restore-status">
                {entMessageKey ? t(entMessageKey) : entMessage}
              </p>
            )}
            {showPrivacy && (
              <pre className="privacy-text" data-testid="privacy-text">
                {(s.language === 'es' ? privacyPolicyEs : privacyPolicy).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '')}
              </pre>
            )}
            <p className="setting-note">{t('about.feedbackNote')}</p>
            <div className="settings-btn-row">
              <a className="menu-btn" data-testid="about-feedback" href={feedbackMailto(APP_VERSION, s.language === 'es' ? 'es' : 'en')}>
                <Info size={16} />
                <span>{t('about.feedback')}</span>
              </a>
            </div>
            <p className="setting-note">{t('about.contact')}</p>
          </>
        );
    }
  };

  const resettable = tab !== 'data' && tab !== 'about';

  return (
    <AnimatedSheet
      open={open}
      topLayer
      sheetClassName="negotiation-sheet settings-sheet"
      renderContent={() => (
        <div data-testid="settings-sheet" className="settings-root">
          <div className="modal-header">
            <div>
              <h2>{t('settings.title')}</h2>
              <p className="modal-sub">{t('settings.sub')}</p>
            </div>
            <button type="button" className="modal-close-btn" onClick={close} aria-label={t('common.close')} data-testid="settings-close">
              <X size={20} />
            </button>
          </div>

          <div className="settings-layout">
            <nav className="settings-tabs" role="tablist">
              {TABS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === x.id}
                  data-testid={`settings-tab-${x.id}`}
                  className={`settings-tab ${tab === x.id ? 'active' : ''}`}
                  onClick={() => {
                    setTab(x.id);
                    setResetStep(0);
                  }}
                >
                  {x.icon}
                  <span>{t(x.label)}</span>
                </button>
              ))}
            </nav>
            <section className="settings-section settings-panel" data-testid={`settings-panel-${tab}`}>
              {body()}
              {resettable && (
                <button
                  type="button"
                  className="menu-btn settings-reset"
                  data-testid={`settings-reset-${tab}`}
                  onClick={() => resetTab(tab as SettingsSection)}
                >
                  <RotateCcw size={14} />
                  <span>{t('settings.reset')}</span>
                </button>
              )}
            </section>
          </div>
        </div>
      )}
    />
  );
}
