import { useMemo, useState } from 'react';
import { CloudDownload, CloudUpload, LogIn, LogOut, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  LEADERBOARDS,
  PLAY_COMPLIANCE,
  usePlayGamesStore,
} from '../sim/playGames';
import { getYardLevel } from '../sim/progression';
import { useGameStore } from '../sim/store';

type PlayTab = 'overview' | 'achievements' | 'leaderboards' | 'compliance';

function formatWhen(iso: string | null): string {
  if (!iso) return 'Never';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function PlayGamesSheet() {
  const [tab, setTab] = useState<PlayTab>('overview');
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmResetPlay, setConfirmResetPlay] = useState(false);
  const [busy, setBusy] = useState(false);

  const open = useGameStore((s) => s.playGamesModalOpen);
  const setOpen = useGameStore((s) => s.setPlayGamesModalOpen);
  const syncCloudSave = useGameStore((s) => s.syncCloudSave);
  const restoreCloudSave = useGameStore((s) => s.restoreCloudSave);
  const xp = useGameStore((s) => s.xp);
  const progression = useGameStore((s) => s.progression);

  const signedIn = usePlayGamesStore((s) => s.signedIn);
  const playerName = usePlayGamesStore((s) => s.playerName);
  const achievements = usePlayGamesStore((s) => s.achievements);
  const scores = usePlayGamesStore((s) => s.scores);
  const lastCloudSyncIso = usePlayGamesStore((s) => s.lastCloudSyncIso);
  const cloudSaveAvailable = usePlayGamesStore((s) => s.cloudSaveAvailable);
  const signIn = usePlayGamesStore((s) => s.signIn);
  const signOut = usePlayGamesStore((s) => s.signOut);
  const resetPlayData = usePlayGamesStore((s) => s.resetPlayData);

  const unlocked = useMemo(
    () => ACHIEVEMENTS.filter((def) => Boolean(achievements[def.id])),
    [achievements]
  );
  const earnedPoints = unlocked.reduce((acc, def) => acc + def.points, 0);
  const totalPoints = ACHIEVEMENTS.reduce((acc, def) => acc + def.points, 0);

  const snapshot = useMemo(
    () => ({
      level: getYardLevel(xp).level,
      xp,
      stats: progression.stats,
      upgrades: progression.upgrades,
    }),
    [xp, progression]
  );

  if (!open) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card play-card">
        <div className="modal-header">
          <div>
            <h2>GOOGLE PLAY GAMES</h2>
            <p className="modal-sub">
              Stage 5 · Phase 5B — Achievements, leaderboards & cloud saves
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setOpen(false)}
            aria-label="Close Play Games"
          >
            <X size={20} />
          </button>
        </div>

        <div className="play-account-strip">
          <div className={`play-account-dot ${signedIn ? 'online' : ''}`} />
          <div className="play-account-text">
            <strong>{signedIn ? playerName : 'Not signed in'}</strong>
            <span>
              {signedIn
                ? 'Achievements, leaderboards & cloud saves active'
                : 'Sign in to sync Google Play Games progress'}
            </span>
          </div>
          <button
            type="button"
            className="career-mini-btn"
            onClick={() => (signedIn ? signOut() : signIn())}
          >
            {signedIn ? <LogOut size={14} /> : <LogIn size={14} />}
            {signedIn ? 'Sign Out' : 'Sign In'}
          </button>
        </div>
        <p className="play-mode-note">
          Preview mode uses local Play Games records. Android builds connect through the
          native Play Games bridge with your Play Console IDs.
        </p>

        <div className="tab-row play-tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            Overview
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'achievements' ? 'active' : ''}`}
            onClick={() => setTab('achievements')}
          >
            Awards
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'leaderboards' ? 'active' : ''}`}
            onClick={() => setTab('leaderboards')}
          >
            Boards
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'compliance' ? 'active' : ''}`}
            onClick={() => setTab('compliance')}
          >
            Policy
          </button>
        </div>

        {tab === 'overview' && (
          <div className="career-panel">
            <div className="play-kpi-grid">
              <div>
                <span>ACHIEVEMENTS</span>
                <strong>
                  {unlocked.length}/{ACHIEVEMENTS.length}
                </strong>
              </div>
              <div>
                <span>PLAY POINTS</span>
                <strong>
                  {earnedPoints}/{totalPoints}
                </strong>
              </div>
              <div>
                <span>LAST CLOUD SYNC</span>
                <strong className="play-when">{formatWhen(lastCloudSyncIso)}</strong>
              </div>
            </div>

            <div className="play-cloud-card">
              <div>
                <strong>Saved Games cloud save</strong>
                <p>
                  {cloudSaveAvailable
                    ? 'A cloud snapshot is available for this profile.'
                    : 'No cloud snapshot yet. Sync to back up this yard.'}
                </p>
              </div>
              <div className="play-cloud-actions">
                <button
                  type="button"
                  className="career-mini-btn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await syncCloudSave();
                    setBusy(false);
                  }}
                >
                  <CloudUpload size={14} /> Sync
                </button>
                <button
                  type="button"
                  className="career-mini-btn"
                  disabled={busy || !cloudSaveAvailable}
                  onClick={() => setConfirmRestore(true)}
                >
                  <CloudDownload size={14} /> Restore
                </button>
              </div>
            </div>

            {confirmRestore && (
              <div className="play-confirm-row">
                <span>Overwrite the current yard with the cloud snapshot?</span>
                <div>
                  <button
                    type="button"
                    className="career-mini-btn danger"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await restoreCloudSave();
                      setBusy(false);
                      setConfirmRestore(false);
                    }}
                  >
                    Overwrite
                  </button>
                  <button
                    type="button"
                    className="career-mini-btn"
                    onClick={() => setConfirmRestore(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="play-tip">
              <ShieldCheck size={16} />
              <span>
                Leaderboard scores submit automatically as you sell, crush and cast.
                No ads, no purchases and no tracking.
              </span>
            </div>
          </div>
        )}

        {tab === 'achievements' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>
                {unlocked.length} of {ACHIEVEMENTS.length} unlocked · {earnedPoints} points
              </span>
              <span className="career-effect-summary">{Math.round((unlocked.length / ACHIEVEMENTS.length) * 100)}%</span>
            </div>
            <div className="achievement-list">
              {ACHIEVEMENTS.map((def) => {
                const unlockedAt = achievements[def.id];
                return (
                  <div
                    key={def.id}
                    className={`achievement-card ${unlockedAt ? 'unlocked' : ''}`}
                  >
                    <span className="achievement-emoji">{def.emoji}</span>
                    <div className="achievement-text">
                      <strong>{def.name}</strong>
                      <p>{def.description}</p>
                      <span className="achievement-meta">
                        {unlockedAt ? `Unlocked ${formatWhen(unlockedAt)}` : 'Locked'}
                      </span>
                    </div>
                    <span className="achievement-points">+{def.points}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'leaderboards' && (
          <div className="career-panel">
            <div className="career-panel-head">
              <span>Play Games leaderboards</span>
              <span className="career-effect-summary">{signedIn ? 'Submitting' : 'Sign in to submit'}</span>
            </div>
            <div className="leaderboard-list">
              {LEADERBOARDS.map((def) => {
                const localBest = scores[def.id] ?? def.score(snapshot);
                return (
                  <div key={def.id} className="leaderboard-row">
                    <div>
                      <strong>{def.name}</strong>
                      <p>{def.description}</p>
                    </div>
                    <span className="leaderboard-score tabular">{def.format(localBest)}</span>
                  </div>
                );
              })}
            </div>
            <p className="play-mode-note">
              Local bests appear here immediately. On Android, the same scores post to the
              leaderboard IDs configured in Play Console.
            </p>
          </div>
        )}

        {tab === 'compliance' && (
          <div className="career-panel">
            <div className="play-kpi-grid">
              <div>
                <span>TARGET SDK</span>
                <strong>{PLAY_COMPLIANCE.targetSdk}</strong>
              </div>
              <div>
                <span>CONTENT RATING</span>
                <strong className="play-when">{PLAY_COMPLIANCE.contentRating}</strong>
              </div>
              <div>
                <span>ADS / IAP</span>
                <strong>None</strong>
              </div>
            </div>

            <h3 className="career-section-title">DATA SAFETY</h3>
            <ul className="play-policy-list">
              {PLAY_COMPLIANCE.dataSafety.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            <h3 className="career-section-title">PERMISSIONS</h3>
            <ul className="play-policy-list">
              {PLAY_COMPLIANCE.permissions.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            <h3 className="career-section-title">DATA DELETION</h3>
            <ul className="play-policy-list">
              {PLAY_COMPLIANCE.deletion.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>

            <div className="play-confirm-row">
              <span>Delete local achievement and leaderboard records?</span>
              <div>
                {confirmResetPlay ? (
                  <>
                    <button
                      type="button"
                      className="career-mini-btn danger"
                      onClick={() => {
                        resetPlayData();
                        setConfirmResetPlay(false);
                      }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                    <button
                      type="button"
                      className="career-mini-btn"
                      onClick={() => setConfirmResetPlay(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="career-mini-btn"
                    onClick={() => setConfirmResetPlay(true)}
                  >
                    <Trash2 size={14} /> Reset Play Data
                  </button>
                )}
              </div>
            </div>

            <p className="play-mode-note">
              Host PRIVACY_POLICY.md from the repository and add its URL to the Play Console
              listing before publishing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
