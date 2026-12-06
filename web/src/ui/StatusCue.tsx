import { useGameStore } from '../sim/store';
import { useT } from '../i18n/strings';

export type CueLevel = 'ok' | 'warn' | 'danger';

const GLYPH: Record<CueLevel, string> = { ok: '✓', warn: '▲', danger: '✕' };

/**
 * Colour-blind cue: a glyph + short word next to a value whose meaning is
 * otherwise carried only by its colour (green / amber / red). Shown while the
 * Accessibility "Colour-blind cues" setting is on (the default).
 */
export function StatusCue({ level }: { level: CueLevel }) {
  const on = useGameStore((s) => s.settings.colorblindCues !== false);
  const t = useT();
  if (!on) return null;
  return (
    <span className={`status-cue status-cue-${level}`} data-testid="status-cue">
      <span aria-hidden="true">{GLYPH[level]}</span> {t(`cue.${level}`)}
    </span>
  );
}
