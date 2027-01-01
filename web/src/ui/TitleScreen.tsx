import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Crown, Lock, Play, Plus, Settings, Trophy } from 'lucide-react';
import { useGameStore } from '../sim/store';
import { useEntitlements, canUseSaveSlot } from '../sim/entitlements';
import {
  getLastUsedSaveSlot,
  readSaveSlotSummary,
  type SaveSlot,
  type SaveSlotSummary,
} from '../sim/saveSystem';
import { getCareerProgress } from '../sim/career';
import { audioEngine } from '../sim/audio';
import { isAmazonStore } from '../sim/platformBridge';
import { tx, useT } from '../i18n/strings';
import {
  DIFFICULTIES,
  difficultyDef,
  formatMult,
  type DifficultyId,
} from '../sim/difficulty';

const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? '2.0';

/**
 * Title / continue screen: shown at launch and from Pause -> Main Menu.
 * Continue picks up the last slot; each slot can also be started fresh (with a
 * confirm when it holds a yard). Slot 2 is part of the Yard Owner Pass.
 */
export function TitleScreen() {
  const amazonStore = isAmazonStore();
  const ownsPass = useEntitlements((s) => s.ownsPass);
  const startFromTitle = useGameStore((s) => s.startFromTitle);
  const [slots, setSlots] = useState<SaveSlotSummary[] | null>(null);
  const [slotsFailed, setSlotsFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmSlot, setConfirmSlot] = useState<SaveSlot | null>(null);
  // Per-yard difficulty for the NEXT fresh yard only; existing yards keep
  // the tier locked in their save (shown on the slot card).
  const [difficulty, setDifficulty] = useState<DifficultyId>('standard');
  const lastSlot = getLastUsedSaveSlot();
  const t = useT();
  // Short landscape phones cannot fit the whole title column (difficulty
  // fine print, slots, pass row): the column scrolls, and a visible hint
  // says so until the player reaches the bottom.
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const checkMoreBelow = () => {
    const el = contentRef.current;
    if (!el) return;
    setMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
  };
  useEffect(() => {
    checkMoreBelow();
    window.addEventListener('resize', checkMoreBelow);
    return () => window.removeEventListener('resize', checkMoreBelow);
  }, [slots]);

  useEffect(() => {
    audioEngine.setMusicScene('title');
    const unlockTitle = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockTitle);
      window.removeEventListener('keydown', unlockTitle);
    };
    window.addEventListener('pointerdown', unlockTitle, { once: true });
    window.addEventListener('keydown', unlockTitle, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockTitle);
      window.removeEventListener('keydown', unlockTitle);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void Promise.all([readSaveSlotSummary(1), readSaveSlotSummary(2)])
      .then((r) => {
        if (alive) setSlots(r);
      })
      .catch(() => {
        // A storage read failure must not leave the title on "Opening the
        // gate…" forever: offer a fresh yard and say what happened.
        if (!alive) return;
        setSlotsFailed(true);
        setSlots([
          { slot: 1, exists: false },
          { slot: 2, exists: false },
        ]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const go = async (slot: SaveSlot, fresh: boolean) => {
    if (busy) return;
    audioEngine.unlock();
    audioEngine.setMusicScene('gameplay');
    setBusy(true);
    try {
      const ok = await startFromTitle(slot, fresh, fresh ? difficulty : undefined);
      if (!ok) setBusy(false);
    } catch {
      setBusy(false);
    }
  };

  const continueSlot =
    slots?.find((s) => s.slot === lastSlot && s.exists && canUseSaveSlot(s.slot, ownsPass)) ??
    slots?.find((s) => s.exists && canUseSaveSlot(s.slot, ownsPass));

  // Android rebuilt the WebView after its renderer was killed (`?recovered=1`):
  // drop the player straight back into their yard from the last autosave.
  const recoveredRef = useRef(false);
  useEffect(() => {
    if (recoveredRef.current || !slots || !continueSlot) return;
    if (!new URLSearchParams(window.location.search).has('recovered')) return;
    recoveredRef.current = true;
    void go(continueSlot.slot, false).then(() =>
      useGameStore.getState().showToast('The game restarted to free memory. Your yard was restored from the last save.')
    );
  }, [slots, continueSlot]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="title-screen" data-testid="title-screen">
      <div className="title-backdrop" />
      <div className="title-content" ref={contentRef} onScroll={checkMoreBelow}>
        <div className="title-logo">
          <img src="./title_badge.png" alt="" className="title-badge" />
          <div>
            <h1>SCRAP YARD</h1>
            <div className="title-sub">SIMULATOR</div>
          </div>
        </div>
        <p className="title-tagline">{t('title.tagline')}</p>

        <div className="title-actions">
          {slotsFailed && (
            <div className="title-loading" role="alert">
              {tx("Could not read your save slots. You can still start a new yard.")}
            </div>
          )}
          {slots === null ? (
            <div className="title-loading" role="status">{t('title.opening')}</div>
          ) : continueSlot ? (
            <button
              type="button"
              className="menu-btn primary title-continue"
              data-testid="title-continue"
              disabled={busy}
              onClick={() => void go(continueSlot.slot, false)}
            >
              <Play size={20} />
              <span>
                {busy ? t('title.loadingYard') : t('title.continue', { day: continueSlot.dayNumber ?? 1, slot: continueSlot.slot })}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="menu-btn primary title-continue"
              data-testid="title-new"
              disabled={busy}
              onClick={() => void go(1, true)}
            >
              <Play size={20} />
              <span>{busy ? t('title.loadingYard') : t('title.start')}</span>
            </button>
          )}

          {slots && (
            <div className="title-difficulty" data-testid="title-difficulty">
              <div className="title-difficulty-head">{t('difficulty.pick')}</div>
              <div className="title-difficulty-grid" role="group" aria-label={t('difficulty.pick')}>
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`menu-btn title-difficulty-btn ${difficulty === d.id ? 'primary' : ''}`}
                    aria-pressed={difficulty === d.id}
                    data-testid={`title-difficulty-${d.id}`}
                    disabled={busy}
                    onClick={() => setDifficulty(d.id)}
                  >
                    <span>{t(`difficulty.${d.id}`)}</span>
                    <small>
                      {t('difficulty.line', {
                        payout: formatMult(d.payoutMult),
                        costs: formatMult(d.costMult),
                        xp: formatMult(d.xpMult),
                      })}
                    </small>
                  </button>
                ))}
              </div>
              <small className="title-difficulty-note">
                {t(`difficulty.${difficulty}Blurb`)} {t('difficulty.note')}{' '}
                {t('difficulty.included')} {t('difficulty.excluded')}
              </small>
            </div>
          )}

          {slots && (
            <div className="title-slots">
              {slots.filter((s) => !amazonStore || s.slot === 1).map((s) => {
                const locked = !canUseSaveSlot(s.slot, ownsPass);
                const level = s.exists ? getCareerProgress(s.xp ?? 0).level : 0;
                return (
                  <div key={s.slot} className={`title-slot ${locked ? 'locked' : ''}`} data-testid={`title-slot-${s.slot}`}>
                    <div className="title-slot-head">
                      <strong>{s.yardName ?? t('title.yard', { slot: s.slot })}</strong>
                      {locked && (
                        <span className="locked-chip">
                          <Lock size={11} /> {t('title.ownerPassBadge')}
                        </span>
                      )}
                    </div>
                    <small>
                      {s.exists
                        ? t('title.slotMeta', {
                            day: s.dayNumber ?? 1,
                            cash: `$${Math.round(s.cash ?? 0).toLocaleString()}`,
                            lv: level,
                          })
                        : t('title.empty')}
                    </small>
                    {s.exists && (
                      <small>
                        {t('difficulty.slot', {
                          name: t(`difficulty.${difficultyDef(s.difficulty).id}`),
                        })}
                        {' · '}
                        {t('difficulty.line', {
                          payout: formatMult(difficultyDef(s.difficulty).payoutMult),
                          costs: formatMult(difficultyDef(s.difficulty).costMult),
                          xp: formatMult(difficultyDef(s.difficulty).xpMult),
                        })}
                      </small>
                    )}
                    {s.exists && ((s.profitableStreak ?? 0) > 0 || (s.bestShiftProfit ?? 0) > 0) && (
                      <small style={{ color: '#fbbf24' }}>
                        {(s.profitableStreak ?? 0) > 0
                          ? t('title.slotStreak', {
                              streak: s.profitableStreak ?? 0,
                              best: `$${Math.round(s.bestShiftProfit ?? 0).toLocaleString()}`,
                            })
                          : t('title.slotBestOnly', {
                              best: `$${Math.round(s.bestShiftProfit ?? 0).toLocaleString()}`,
                            })}
                      </small>
                    )}
                    {confirmSlot === s.slot ? (
                      <div className="title-slot-actions">
                        <button type="button" className="menu-btn danger" onClick={() => void go(s.slot, true)}>
                          {t('title.eraseStart')}
                        </button>
                        <button type="button" className="menu-btn" onClick={() => setConfirmSlot(null)}>
                          {t('title.keep')}
                        </button>
                      </div>
                    ) : (
                      <div className="title-slot-actions">
                        {s.exists && (
                          <button
                            type="button"
                            className="menu-btn"
                            disabled={busy}
                            onClick={() => void go(s.slot, false)}
                          >
                            {locked ? <Lock size={14} /> : <Play size={14} />} {t('title.load')}
                          </button>
                        )}
                        <button
                          type="button"
                          className="menu-btn"
                          disabled={busy}
                          data-testid={`title-new-${s.slot}`}
                          onClick={() => {
                            if (locked) void go(s.slot, true);
                            else if (s.exists) setConfirmSlot(s.slot);
                            else void go(s.slot, true);
                          }}
                        >
                          {locked ? <Lock size={14} /> : <Plus size={14} />} {t('title.new')}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="title-row">
            <button
              type="button"
              className="menu-btn"
              data-testid="title-settings"
              onClick={() => useGameStore.getState().setSettingsOpen(true)}
            >
              <Settings size={16} />
              <span>{t('title.settings')}</span>
            </button>
            {!amazonStore && (
              <button
                type="button"
                className="menu-btn"
                data-testid="title-pass"
                onClick={() => useGameStore.getState().setPassStoreOpen(true, 'title')}
              >
                {ownsPass ? <Trophy size={16} /> : <Crown size={16} />}
                <span>{ownsPass ? t('title.passActive') : t('title.pass')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {moreBelow && (
        <button
          type="button"
          className="title-scroll-hint"
          data-testid="title-scroll-hint"
          onClick={() => {
            const el = contentRef.current;
            if (!el) return;
            const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            el.scrollBy({ top: el.clientHeight * 0.7, behavior: reduce ? 'auto' : 'smooth' });
          }}
        >
          <span>{t('title.scrollMore')}</span>
          <ChevronDown size={16} aria-hidden />
        </button>
      )}
      <div className="title-version">{t('title.footer', { v: APP_VERSION })}</div>
    </div>
  );
}
