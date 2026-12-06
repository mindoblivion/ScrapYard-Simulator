import { useGameStore } from '../sim/store';
import type { LanguageCode } from '../sim/saveSystem';
import { ES_CONTENT } from './contentEs';

/**
 * UI string table. English is the source; Spanish is the first translation.
 * Keyed strings (below) cover the title screen, pause menu, settings and HUD
 * chrome. Everything else (machine sheets, shift guide steps, help, jobs &
 * achievements, toasts) goes through tx(): the English source text is the key
 * into contentEs.ts, with {0}, {1} placeholders for values. Strings built in
 * the sim (toasts, daily-job labels) are matched against those placeholder
 * patterns at render time with txAuto(). A missing entry falls back to English;
 * i18nCoverage.test.ts fails when a visible string has no Spanish entry.
 */
const en = {
  // title
  'title.tagline': 'Buy it, sort it, bale it, crush it, melt it, sell it.',
  'title.opening': 'Opening the gate…',
  'title.loadingYard': 'Loading yard…',
  'title.start': 'Start your yard',
  'title.continue': 'Continue · Day {day} · Yard {slot}',
  'title.yard': 'Yard {slot}',
  'title.empty': 'Empty',
  'title.load': 'Load',
  'title.new': 'New',
  'title.eraseStart': 'Erase & start',
  'title.keep': 'Keep',
  'title.settings': 'Settings',
  'title.achievements': 'Achievements',
  // pause
  'pause.title': 'PAUSED',
  'pause.sub': 'The yard clock is stopped while this menu is open.',
  'pause.resume': 'Resume',
  'pause.settings': 'Settings',
  'pause.help': 'Controls & Help',
  'pause.achievements': 'Jobs & Achievements',
  'pause.customize': 'Customize Worker',
  'pause.pass': 'Yard Owner Pass',
  'pause.passActive': 'Owner Pass (active)',
  'pause.save': 'Save Game',
  'pause.saved': 'Game saved',
  'pause.mainMenu': 'Save & Main Menu',
  'pause.newYard': 'New Yard',
  'pause.newYardConfirm': 'Erase this yard and start over? This cannot be undone.',
  'pause.erase': 'Yes, erase',
  'pause.keepPlaying': 'Keep playing',
  'pause.contracts': 'Contracts & Upgrades',
  'pause.resetForklift': 'Reset Forklift',
  'pause.stuck': 'Stuck? Return to Office',
  'pause.guideShow': 'Show Shift Guide',
  'pause.guideHide': 'Hide Shift Guide',
  'pause.hint': 'Back / Esc resumes · Yard {slot}',
  // settings chrome
  'settings.title': 'SETTINGS',
  'settings.sub': 'Saved on this device. Changes apply right away unless marked.',
  'settings.reset': 'Reset to defaults',
  'settings.resetDone': '{section} reset to defaults',
  'settings.restart': 'applies on restart',
  'tab.audio': 'Audio',
  'tab.graphics': 'Graphics',
  'tab.controls': 'Controls',
  'tab.gameplay': 'Gameplay',
  'tab.accessibility': 'Accessibility',
  'tab.language': 'Language',
  'tab.data': 'Data',
  'tab.about': 'About',
  // audio
  'set.sound': 'Sound',
  'set.master': 'Master volume',
  'set.music': 'Music',
  'set.sfx': 'Sound effects',
  'set.ambient': 'Yard ambience',
  'set.muteBg': 'Mute when the app is in the background',
  // graphics
  'set.quality': 'Quality preset',
  'set.q.auto': 'Auto (recommended)',
  'set.q.low': 'Low (older phones)',
  'set.q.medium': 'Medium',
  'set.q.high': 'High',
  'set.renderScale': 'Render scale',
  'set.shadows': 'Shadows',
  'set.viewDistance': 'View distance',
  'set.vd.near': 'Near (fastest)',
  'set.vd.medium': 'Medium',
  'set.vd.far': 'Far',
  'set.fpsCap': 'Frame rate cap',
  'set.fps60': '60 FPS (smooth)',
  'set.fps30': '30 FPS (battery saver)',
  'set.showFps': 'Show FPS counter',
  'set.brightness': 'Brightness',
  'set.textureNote': 'Texture detail follows the quality preset the next time the yard loads.',
  // controls
  'set.lookX': 'Look sensitivity (horizontal)',
  'set.lookY': 'Look sensitivity (vertical)',
  'set.invertY': 'Invert look Y-axis',
  'set.stickSize': 'Joystick size',
  'set.stickOpacity': 'Joystick opacity',
  'set.leftHanded': 'Left-handed (swap stick and buttons)',
  'set.haptics': 'Haptics',
  'set.hapticStrength': 'Haptic strength',
  'set.keys': 'Keyboard bindings',
  // gameplay
  'set.hints': 'Show shift guide & hints',
  'set.headBob': 'Camera head-bob',
  'set.fov': 'Field of view',
  'set.units': 'Weight units',
  'set.autosave': 'Periodic autosave',
  'set.autosaveOff': 'Only after actions',
  'set.everySec': 'Every {n} s',
  'set.everyMin': 'Every {n} min',
  // accessibility
  'set.textSize': 'Text size',
  'set.colorblind': 'Colour-blind friendly cues (labels + icons on colour codes)',
  'set.reduceMotion': 'Reduce motion & screen shake',
  'set.highContrast': 'High-contrast HUD',
  // language
  'set.language': 'Language',
  'set.langNote': 'Menus, HUD, machine panels, the shift guide, help, jobs, achievements and messages are translated.',
  // data
  'data.export': 'Export save (JSON)',
  'data.import': 'Import save (JSON)',
  'data.reset': 'Reset all progress',
  'data.resetConfirm1': 'Erase this yard? Cash, stock, upgrades and achievements on Yard {slot} will be lost.',
  'data.resetConfirm2': 'Last chance: this cannot be undone. Erase it for good?',
  'data.resetYes': 'Yes, erase',
  'data.resetReally': 'Erase permanently',
  'data.cancel': 'Cancel',
  'data.inGameOnly': 'Open a yard to export, import or reset its save.',
  'data.note': 'Saves live only on this device. Export one to keep a backup.',
  // about
  'about.version': 'Version {v}',
  'about.credits': 'Credits',
  'about.creditsText':
    'Design, code and art: mindoblivion. Worker models: Quaternius (CC0). Engine: three.js, React Three Fiber (MIT). Sounds are synthesised in-game.',
  'about.licenses': 'Asset licenses',
  'about.privacy': 'Privacy policy',
  'about.restore': 'Restore Purchases',
  'about.contact': 'Questions: mindoblivion101@gmail.com',
  // common / HUD
  'common.close': 'Close',
  'common.on': 'On',
  'common.off': 'Off',
  'hud.grab': 'GRAB',
  'hud.drop': 'DROP',
  'hud.menu': 'Menu',
  'cue.ok': 'OK',
  'cue.warn': 'HIGH',
  'cue.danger': 'TRIP',
} as const;

export type StringKey = keyof typeof en;

const es: Partial<Record<StringKey, string>> = {
  'title.tagline': 'Cómpralo, clasifícalo, embálalo, aplástalo, fúndelo, véndelo.',
  'title.opening': 'Abriendo la puerta…',
  'title.loadingYard': 'Cargando el depósito…',
  'title.start': 'Empieza tu depósito',
  'title.continue': 'Continuar · Día {day} · Depósito {slot}',
  'title.yard': 'Depósito {slot}',
  'title.empty': 'Vacío',
  'title.load': 'Cargar',
  'title.new': 'Nuevo',
  'title.eraseStart': 'Borrar y empezar',
  'title.keep': 'Conservar',
  'title.settings': 'Ajustes',
  'title.achievements': 'Logros',
  'pause.title': 'PAUSA',
  'pause.sub': 'El reloj del depósito se detiene mientras este menú está abierto.',
  'pause.resume': 'Reanudar',
  'pause.settings': 'Ajustes',
  'pause.help': 'Controles y ayuda',
  'pause.achievements': 'Trabajos y logros',
  'pause.customize': 'Personalizar trabajador',
  'pause.pass': 'Pase de Dueño',
  'pause.passActive': 'Pase de Dueño (activo)',
  'pause.save': 'Guardar partida',
  'pause.saved': 'Partida guardada',
  'pause.mainMenu': 'Guardar y menú principal',
  'pause.newYard': 'Nuevo depósito',
  'pause.newYardConfirm': '¿Borrar este depósito y empezar de nuevo? No se puede deshacer.',
  'pause.erase': 'Sí, borrar',
  'pause.keepPlaying': 'Seguir jugando',
  'pause.contracts': 'Contratos y mejoras',
  'pause.resetForklift': 'Reiniciar montacargas',
  'pause.stuck': '¿Atascado? Volver a la oficina',
  'pause.guideShow': 'Mostrar guía del turno',
  'pause.guideHide': 'Ocultar guía del turno',
  'pause.hint': 'Atrás / Esc reanuda · Depósito {slot}',
  'settings.title': 'AJUSTES',
  'settings.sub': 'Guardados en este dispositivo. Los cambios se aplican al momento salvo que se indique.',
  'settings.reset': 'Restablecer valores',
  'settings.resetDone': '{section}: valores restablecidos',
  'settings.restart': 'se aplica al reiniciar',
  'tab.audio': 'Audio',
  'tab.graphics': 'Gráficos',
  'tab.controls': 'Controles',
  'tab.gameplay': 'Juego',
  'tab.accessibility': 'Accesibilidad',
  'tab.language': 'Idioma',
  'tab.data': 'Datos',
  'tab.about': 'Acerca de',
  'set.sound': 'Sonido',
  'set.master': 'Volumen general',
  'set.music': 'Música',
  'set.sfx': 'Efectos de sonido',
  'set.ambient': 'Ambiente del depósito',
  'set.muteBg': 'Silenciar cuando la app está en segundo plano',
  'set.quality': 'Calidad',
  'set.q.auto': 'Automática (recomendada)',
  'set.q.low': 'Baja (teléfonos antiguos)',
  'set.q.medium': 'Media',
  'set.q.high': 'Alta',
  'set.renderScale': 'Escala de renderizado',
  'set.shadows': 'Sombras',
  'set.viewDistance': 'Distancia de visión',
  'set.vd.near': 'Cerca (más rápida)',
  'set.vd.medium': 'Media',
  'set.vd.far': 'Lejos',
  'set.fpsCap': 'Límite de FPS',
  'set.fps60': '60 FPS (fluido)',
  'set.fps30': '30 FPS (ahorro de batería)',
  'set.showFps': 'Mostrar contador de FPS',
  'set.brightness': 'Brillo',
  'set.textureNote': 'El detalle de texturas sigue la calidad la próxima vez que cargue el depósito.',
  'set.lookX': 'Sensibilidad de cámara (horizontal)',
  'set.lookY': 'Sensibilidad de cámara (vertical)',
  'set.invertY': 'Invertir eje Y',
  'set.stickSize': 'Tamaño del joystick',
  'set.stickOpacity': 'Opacidad del joystick',
  'set.leftHanded': 'Zurdo (intercambiar joystick y botones)',
  'set.haptics': 'Vibración',
  'set.hapticStrength': 'Intensidad de vibración',
  'set.keys': 'Teclas',
  'set.hints': 'Mostrar guía del turno y pistas',
  'set.headBob': 'Balanceo de cámara al caminar',
  'set.fov': 'Campo de visión',
  'set.units': 'Unidades de peso',
  'set.autosave': 'Autoguardado periódico',
  'set.autosaveOff': 'Solo tras acciones',
  'set.everySec': 'Cada {n} s',
  'set.everyMin': 'Cada {n} min',
  'set.textSize': 'Tamaño del texto',
  'set.colorblind': 'Ayudas para daltónicos (etiquetas e iconos en los colores)',
  'set.reduceMotion': 'Reducir movimiento y sacudidas',
  'set.highContrast': 'HUD de alto contraste',
  'set.language': 'Idioma',
  'set.langNote': 'Menús, HUD, paneles de máquinas, guía del turno, ayuda, trabajos, logros y mensajes están traducidos.',
  'data.export': 'Exportar partida (JSON)',
  'data.import': 'Importar partida (JSON)',
  'data.reset': 'Borrar todo el progreso',
  'data.resetConfirm1': '¿Borrar este depósito? Se perderán dinero, existencias, mejoras y logros del Depósito {slot}.',
  'data.resetConfirm2': 'Última oportunidad: no se puede deshacer. ¿Borrarlo para siempre?',
  'data.resetYes': 'Sí, borrar',
  'data.resetReally': 'Borrar definitivamente',
  'data.cancel': 'Cancelar',
  'data.inGameOnly': 'Abre un depósito para exportar, importar o borrar su partida.',
  'data.note': 'Las partidas solo se guardan en este dispositivo. Exporta una como copia de seguridad.',
  'about.version': 'Versión {v}',
  'about.credits': 'Créditos',
  'about.creditsText':
    'Diseño, código y arte: mindoblivion. Modelos de trabajadores: Quaternius (CC0). Motor: three.js, React Three Fiber (MIT). Los sonidos se sintetizan en el juego.',
  'about.licenses': 'Licencias de recursos',
  'about.privacy': 'Política de privacidad',
  'about.restore': 'Restaurar compras',
  'about.contact': 'Preguntas: mindoblivion101@gmail.com',
  'common.close': 'Cerrar',
  'common.on': 'Sí',
  'common.off': 'No',
  'hud.grab': 'AGARRAR',
  'hud.drop': 'SOLTAR',
  'hud.menu': 'Menú',
  'cue.ok': 'OK',
  'cue.warn': 'ALTA',
  'cue.danger': 'DISPARO',
};

export const STRINGS: Record<LanguageCode, Partial<Record<StringKey, string>>> = { en, es };

/** Translate a key for a language, filling {name} placeholders. Falls back to English. */
export function translate(lang: LanguageCode | undefined, key: StringKey, vars?: Record<string, string | number>): string {
  let s: string = STRINGS[lang ?? 'en'][key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Hook: `t('pause.resume')` in the current language; re-renders when the language changes. */
export function useT() {
  const lang = useGameStore((s) => s.settings.language ?? 'en');
  return (key: StringKey, vars?: Record<string, string | number>) => translate(lang, key, vars);
}

/* ------------------------------------------------------------------ */
/* Source-text translation (machine sheets, guide, help, jobs, toasts)  */
/* ------------------------------------------------------------------ */

export type TxArg = string | number;

const CONTENT: Record<LanguageCode, Record<string, string>> = { en: {}, es: ES_CONTENT };

/** The language currently selected in settings (read once, not subscribed). */
export function currentLang(): LanguageCode {
  return useGameStore.getState().settings.language ?? 'en';
}

/** Subscribe a component to the language so its tx() calls re-render on a switch. */
export function useLang(): LanguageCode {
  return useGameStore((s) => s.settings.language ?? 'en');
}

function fill(s: string, args: readonly TxArg[] | undefined, lang: LanguageCode): string {
  if (!args || args.length === 0) return s;
  return s.replace(/\{(\d+)\}/g, (m, i) => {
    const v = args[Number(i)];
    if (v === undefined) return m;
    return typeof v === 'string' && lang !== 'en' ? txAutoIn(lang, v) : String(v);
  });
}

/** Translate English source text for a language; {0}… are filled from args. */
export function txIn(lang: LanguageCode, text: string, args?: readonly TxArg[]): string {
  const hit = CONTENT[lang]?.[text];
  return fill(hit ?? text, args, lang);
}

/** tx('Load wire') / tx('Loaded {0} kg', [kg]) in the current language. */
export function tx(text: string, args?: readonly TxArg[]): string {
  return txIn(currentLang(), text, args);
}

type Pattern = { re: RegExp; es: string };
const patternCache: Partial<Record<LanguageCode, Pattern[]>> = {};
function patterns(lang: LanguageCode): Pattern[] {
  const cached = patternCache[lang];
  if (cached) return cached;
  const list = Object.entries(CONTENT[lang] ?? {})
    .filter(([k]) => /\{\d+\}/.test(k))
    // most literal text first, so "Sold {0} item(s) for +${1}" beats "{0} {1}"
    .sort((a, b) => b[0].replace(/\{\d+\}/g, '').length - a[0].replace(/\{\d+\}/g, '').length)
    .map(([k, es]) => {
      const order: number[] = [];
      const src = k
        .split(/(\{\d+\})/)
        .map((part) => {
          const m = /^\{(\d+)\}$/.exec(part);
          if (m) {
            order.push(Number(m[1]));
            return '([\\s\\S]+?)';
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        })
        .join('');
      const re = new RegExp(`^${src}$`);
      // remap capture order -> placeholder index
      return { re, es: es.replace(/\{(\d+)\}/g, (_m, i) => `{@${order.indexOf(Number(i))}}`) };
    });
  patternCache[lang] = list;
  return list;
}

/**
 * Translate a finished string built elsewhere (a toast, a daily-job label):
 * exact entry first, then the placeholder patterns, translating each captured
 * value too (material names, station names). Unknown text stays English.
 */
export function txAutoIn(lang: LanguageCode, text: string): string {
  if (lang === 'en' || !text) return text;
  const table = CONTENT[lang] ?? {};
  if (table[text] !== undefined) return table[text];
  for (const p of patterns(lang)) {
    const m = p.re.exec(text);
    if (!m) continue;
    return p.es.replace(/\{@(\d+)\}/g, (_x, i) => {
      const v = m[Number(i) + 1] ?? '';
      return table[v] ?? v;
    });
  }
  return text;
}

export function txAuto(text: string): string {
  return txAutoIn(currentLang(), text);
}
