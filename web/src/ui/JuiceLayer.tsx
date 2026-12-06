import { tx, txAuto, useLang } from '../i18n/strings';
import { useEffect, useState } from 'react';
import { Award, BadgeCheck, TrendingUp } from 'lucide-react';
import { haptic, useGameStore } from '../sim/store';
import { audioEngine } from '../sim/audio';
import { diffJuice, type JuiceEvent, type JuiceSnapshot } from '../sim/juice';

interface Shown {
  id: number;
  ev: JuiceEvent;
}

let seq = 0;

function snap(s: ReturnType<typeof useGameStore.getState>): JuiceSnapshot {
  return {
    initialized: s.initialized,
    titleScreenOpen: s.titleScreenOpen,
    saveSlot: s.saveSlot,
    playerTeleportSeq: s.playerTeleportSeq,
    cash: s.cash,
    xp: s.xp,
    dayNumber: s.dayNumber,
    progression: s.progression,
  };
}

/**
 * Small rewards feedback: a "+$" pop-up by the cash chip on every payout, a
 * level-up celebration, and achievement / daily-job cards, each with its own
 * sound and haptic. Driven by diffing the store (sim/juice.ts), so no game
 * logic changes. Respects Reduce motion (no float / burst animation).
 */
export function JuiceLayer() {
  useLang();
  const [pops, setPops] = useState<Shown[]>([]);
  const [cards, setCards] = useState<Shown[]>([]);
  const [level, setLevel] = useState<Shown | null>(null);

  useEffect(() => {
    let prev = snap(useGameStore.getState());
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const unsub = useGameStore.subscribe((state) => {
      const next = snap(state);
      const events = diffJuice(prev, next);
      prev = next;
      let cardDelay = 0;
      for (const ev of events) {
        const item = { id: ++seq, ev };
        if (ev.kind === 'cash') {
          setPops((p) => [...p.slice(-3), item]);
          later(() => setPops((p) => p.filter((x) => x.id !== item.id)), 1500);
        } else if (ev.kind === 'levelup') {
          setLevel(item);
          audioEngine.playLevelUp();
          haptic(45);
          later(() => setLevel((l) => (l?.id === item.id ? null : l)), 3200);
        } else {
          const d = cardDelay;
          cardDelay += 900;
          later(() => {
            setCards((c) => [...c.slice(-2), item]);
            if (ev.kind === 'achievement') audioEngine.playAchievement();
            else audioEngine.playJobDone();
            haptic(ev.kind === 'achievement' ? 30 : 22);
          }, 400 + d);
          later(() => setCards((c) => c.filter((x) => x.id !== item.id)), 4200 + d);
        }
      }
    });
    return () => {
      unsub();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <>
      <div className="juice-pops" aria-live="polite">
        {pops.map(({ id, ev }) =>
          ev.kind === 'cash' ? (
            <div key={id} className="cash-pop tabular" data-testid="cash-pop">
              +${ev.amount.toFixed(2)}
            </div>
          ) : null
        )}
      </div>
      {level && level.ev.kind === 'levelup' && (
        <div className="levelup-burst" data-testid="levelup" role="status">
          <div className="levelup-rays" />
          <TrendingUp size={28} />
          <div className="levelup-title">{tx("LEVEL")}{' '}{level.ev.level}</div>
          <div className="levelup-sub">{level.ev.rankedUp ? tx("Promoted: {0}", [level.ev.rank]) : txAuto(level.ev.rank)}</div>
        </div>
      )}
      <div className="juice-cards" aria-live="polite">
        {cards.map(({ id, ev }) =>
          ev.kind === 'achievement' ? (
            <div key={id} className="juice-card achievement" data-testid="achievement-toast">
              <Award size={22} />
              <div>
                <small>{tx("ACHIEVEMENT UNLOCKED")}</small>
                <strong>{tx(ev.title)}</strong>
                <span>+{ev.xp}{' '}{tx("XP")}</span>
              </div>
            </div>
          ) : ev.kind === 'job' ? (
            <div key={id} className="juice-card job" data-testid="job-toast">
              <BadgeCheck size={22} />
              <div>
                <small>{tx("DAILY JOB DONE")}</small>
                <strong>{txAuto(ev.label)}</strong>
                <span>
                  +${ev.cash} · +{ev.xp}{' '}{tx("XP")}</span>
              </div>
            </div>
          ) : null
        )}
      </div>
    </>
  );
}
