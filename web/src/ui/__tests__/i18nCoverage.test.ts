import { describe, expect, it } from 'vitest';
import { STRINGS, txAutoIn, txIn } from '../../i18n/strings';
import { ES_CONTENT } from '../../i18n/contentEs';
import { CONTROL_SECTIONS, HOW_TO_PLAY, QUICK_TIPS, STATION_HELP } from '../../sim/helpContent';
import { CAMPAIGN_COMPLETE_NEXT } from '../../sim/objectives';
import { ACHIEVEMENTS, DAILY_JOB_TEMPLATES } from '../../sim/progression';
import { computeShiftChecklist } from '../../sim/simulatorSystems';
import { OBJECTIVES } from '../../sim/objectives';
import { CAREER_RANKS } from '../../sim/career';
import { MATERIAL_REGISTRY } from '../../sim/materials';
import { readSource } from './readSource';

const placeholders = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join(',');

/** Source files whose visible text goes through tx(). */
const TX_FILES = [
  'WireStripperSheet',
  'HydraulicBalerSheet',
  'VehicleSheet',
  'VehicleCrusherSheet',
  'FoundrySheet',
  'HelpSheet',
  'AchievementsSheet',
  'TouchHud',
  'JuiceLayer',
  'ForkliftHud',
  'ExitConfirm',
  'CareerSheet',
  'ObjectivesSheet',
  'CharacterCustomizer',
  'ObjectiveTracker',
  // Files that used to hardcode English outside tx() (2026-12-11 UI/i18n audit):
  'LoadingOverlay',
  'GuideWaypointMeter',
  'ShiftQuotaPanel',
  'SettingsSheet',
  'YardModals',
  'TitleScreen',
  'PanelErrorBoundary',
];

/** Settings v2 (Dec 31 2026): keyed strings the settings menu and big-spend prompt use. */
const SETTINGS_V2_KEYS = [
  'set.mute',
  'set.effects',
  'set.batterySaver',
  'set.batterySaverOn',
  'set.uiScale',
  'set.hydraulics',
  'set.hydro.hold',
  'set.hydro.tap',
  'set.confirmSpends',
  'set.resetAll',
  'set.resetAllConfirm',
  'set.resetAllYes',
  'set.resetAllDone',
  'tab.account',
  'data.purchases',
  'data.restoreNote',
  'about.privacyOpen',
  'about.privacyRead',
  'about.build',
  'about.fullLicenses',
  'spend.title',
  'spend.body',
  'spend.settingHint',
  'spend.buy',
  'spend.item.hire',
  'spend.item.lot',
  'spend.item.crate',
  'spend.item.maintenance',
  'spend.item.vehicle',
  'spend.item.vehicleOffer',
  'spend.item.scrap',
  'spend.item.scrapOffer',
] as const;

function txLiterals(src: string): string[] {
  const out: string[] = [];
  for (const m of src.matchAll(/\btx\(\s*"((?:[^"\\]|\\.)*)"/g)) out.push(JSON.parse(`"${m[1]}"`));
  for (const m of src.matchAll(/\btx\(\s*'((?:[^'\\]|\\.)*)'/g)) out.push(m[1].replace(/\\'/g, "'"));
  return out;
}

/** showToast('...') / showToast(`... ${x} ...`) first arguments as {0} patterns. */
function toastTemplates(src: string): string[] {
  const out = new Set<string>();
  for (const m of src.matchAll(/showToast\(\s*(?:'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`)/g)) {
    if (m[1] !== undefined) out.add(m[1].replace(/\\'/g, "'"));
    else {
      let i = 0;
      out.add(m[2].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => `{${i++}}`));
    }
  }
  return [...out];
}

describe('i18n: English and Spanish coverage', () => {
  it('settings v2 + big-spend prompt strings exist in both languages with matching placeholders', () => {
    const en = STRINGS.en as Record<string, string>;
    const es = STRINGS.es as Record<string, string>;
    const names = (s: string) => (s.match(/\{[a-z]+\}/gi) ?? []).sort().join(',');
    for (const k of SETTINGS_V2_KEYS) {
      expect(en[k], `en ${k}`).toBeTruthy();
      expect(es[k], `es ${k}`).toBeTruthy();
      expect(names(es[k]), k).toBe(names(en[k]));
    }
  });

  it('every keyed UI string (title, pause, settings, HUD chrome) exists in both languages', () => {
    const en = Object.keys(STRINGS.en);
    const es = STRINGS.es;
    const missing = en.filter((k) => !(k in es) || !(es as Record<string, string>)[k]);
    expect(missing).toEqual([]);
    expect(Object.keys(es).filter((k) => !(k in STRINGS.en))).toEqual([]);
  });

  it('every Spanish source-text entry keeps the same {n} placeholders as its English key', () => {
    const bad = Object.entries(ES_CONTENT).filter(([en, es]) => placeholders(en) !== placeholders(es));
    expect(bad).toEqual([]);
  });

  it('every tx("…") string in the machine sheets, help, jobs & achievements, HUD and reward cards has Spanish', async () => {
    const missing: string[] = [];
    let total = 0;
    for (const f of TX_FILES) {
      const src = await readSource(`../${f}.tsx`);
      const lits = txLiterals(src);
      // HelpSheet's fixed labels use keyed t(); its data rows go through tx(variable).
      if (f !== 'HelpSheet') expect(lits.length, `${f} has no tx() strings`).toBeGreaterThan(0);
      // No hardcoded English aria-label/title either: screen-reader text is UI text.
      for (const m of src.matchAll(/(?:aria-label|title)="([^"]*[A-Za-z]{2}[^"]*)"/g)) {
        missing.push(`${f}: hardcoded aria/title "${m[1]}"`);
      }
      total += lits.length;
      for (const s of lits) if (ES_CONTENT[s] === undefined) missing.push(`${f}: ${s}`);
    }
    expect(missing).toEqual([]);
    // Many fixed labels in these files use keyed t() strings instead, so ~320 tx() literals remain.
    expect(total).toBeGreaterThan(300);
  });

  it('shift guide steps, help pages, achievements and daily-job hints have Spanish', () => {
    const steps = computeShiftChecklist({
      totalSalesCount: 0,
      items: [],
      purchaseHistoryCount: 0,
      wireStripperStrippedKg: 0,
      hydraulicBalerTotalBales: 0,
      vehicleHistoryCount: 0,
      foundryIngotsProduced: 0,
    });
    const texts = [
      ...steps.flatMap((s) => [s.label, s.hintTouch, s.hintKeys]),
      ...CONTROL_SECTIONS.flatMap((s) => [s.title, ...s.rows.flatMap((r) => [r.action, r.touch, r.keys])]),
      ...STATION_HELP.flatMap((s) => [s.name, s.where, s.takes, s.gives]),
      ...QUICK_TIPS,
      ...HOW_TO_PLAY.flatMap((sec) => [sec.title, ...sec.lines]),
      CAMPAIGN_COMPLETE_NEXT,
      ...ACHIEVEMENTS.flatMap((a) => [a.title, a.description]),
      ...DAILY_JOB_TEMPLATES.map((j) => j.hint),
    ];
    const missing = texts.filter((t) => ES_CONTENT[t] === undefined);
    expect(missing).toEqual([]);
  });

  it('daily-job labels (built with numbers and plurals in the sim) translate', () => {
    for (const j of DAILY_JOB_TEMPLATES) {
      for (const n of new Set([1, ...j.targets])) {
        const label = j.label(n);
        const es = txAutoIn('es', label);
        expect(es, label).not.toBe(label);
        expect(es).toContain(String(n));
      }
    }
  });

  it('every toast template in the store has Spanish', async () => {
    const src = await readSource('../../sim/store.ts');
    const toasts = toastTemplates(src).filter((t) => /[A-Za-z]{2,}/.test(t));
    const missing = toasts.filter((t) => ES_CONTENT[t] === undefined);
    expect(toasts.length).toBeGreaterThan(150);
    expect(missing, `untranslated toasts:\n${missing.join('\n')}`).toEqual([]);
  });

  it('finished strings translate through their placeholder pattern, values included', () => {
    expect(txAutoIn('es', 'Sold 3 item(s) for +$12.50')).toBe('Vendiste 3 pieza(s) por +$12.50');
    // the material name inside the value is translated too
    expect(txAutoIn('es', 'Sorted Heavy Melt Steel (+15% purity bonus!)')).toBe(
      '¡Acero de fundición pesado clasificado (+15% bono de pureza)!',
    );
    expect(txAutoIn('es', 'Complete 2 scale sales')).toBe('Completa 2 ventas en la báscula');
    // unknown text and English stay as they are
    expect(txAutoIn('es', 'zzz not a game string')).toBe('zzz not a game string');
    expect(txAutoIn('en', 'Sold 3 item(s) for +$12.50')).toBe('Sold 3 item(s) for +$12.50');
    expect(txIn('es', 'Loaded {0} ({1}/{2} kg)', ['Crushed Aluminum Cans', 4, 18])).toBe(
      'Latas de aluminio aplastadas cargado (4/18 kg)',
    );
    expect(txIn('en', 'Guide {0}/{1}', [3, 11])).toBe('Guide 3/11');
  });

  it('every worker customizer label and style option has Spanish', async () => {
    const ui = await readSource('../CharacterCustomizer.tsx');
    const sim = await readSource('../../sim/characterAppearance.ts');
    const labels = new Set<string>();
    for (const m of ui.matchAll(/\blabel="([^"]+)"/g)) labels.add(m[1]);
    for (const src of [ui, sim]) for (const m of src.matchAll(/\blabel: '([^']+)'/g)) labels.add(m[1]);
    expect(labels.size).toBeGreaterThan(60);
    expect([...labels].filter((l) => ES_CONTENT[l] === undefined)).toEqual([]);
  });

  it('every campaign objective, career rank and material name has Spanish', () => {
    const texts = [
      ...OBJECTIVES.flatMap((o) => [o.title, o.description]),
      ...CAREER_RANKS.flatMap((r) => [r.title, r.blurb]),
      ...Object.values(MATERIAL_REGISTRY).flatMap((m) => [m.name, m.shortLabel]),
    ];
    expect(texts.filter((s) => ES_CONTENT[s] === undefined)).toEqual([]);
  });
});
