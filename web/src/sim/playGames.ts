import { create } from 'zustand';
import { getPlatformBridge } from './platformBridge';
import type { LifetimeStats, UpgradeState } from './progression';

/**
 * Phase 5B — Google Play Games Services layer.
 *
 * On Android the native shell can back these calls with Play Games Services
 * (achievements, leaderboards and Saved Games snapshots) through the
 * `AndroidBridge` methods declared in platformBridge.ts. In the browser
 * preview the same features run in a clearly-labelled local mode so the
 * progression loop is fully playable and testable.
 */

export interface ProgressionSnapshot {
  level: number;
  xp: number;
  stats: LifetimeStats;
  upgrades: UpgradeState;
  /** Career goals claimed so far (Phase 6). */
  claimedGoalCount?: number;
  /** Total crew hands hired (Phase 6). */
  crewHands?: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  emoji: string;
  points: number;
  check: (snapshot: ProgressionSnapshot) => boolean;
}

export interface LeaderboardDef {
  id: string;
  name: string;
  description: string;
  format: (value: number) => string;
  score: (snapshot: ProgressionSnapshot) => number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_sale',
    name: 'First Weigh-In',
    description: 'Sell your first load on the platform scale.',
    emoji: '⚖️',
    points: 5,
    check: (s) => s.stats.piecesSold >= 1,
  },
  {
    id: 'first_purchase',
    name: 'Wheeler Dealer',
    description: 'Buy your first customer delivery.',
    emoji: '🤝',
    points: 5,
    check: (s) => s.stats.deliveriesPurchased >= 1,
  },
  {
    id: 'first_vehicle',
    name: 'Salvage Title',
    description: 'Acquire your first vehicle for the dismantling bay.',
    emoji: '🚗',
    points: 10,
    check: (s) => s.stats.vehiclesAcquired >= 1,
  },
  {
    id: 'first_crush',
    name: 'Flat Rate',
    description: 'Crush your first stripped vehicle shell.',
    emoji: '🧱',
    points: 10,
    check: (s) => s.stats.shellsCrushed >= 1,
  },
  {
    id: 'first_ingot',
    name: 'Molten Metal',
    description: 'Cast your first foundry ingot.',
    emoji: '🔥',
    points: 10,
    check: (s) => s.stats.ingotsCast >= 1,
  },
  {
    id: 'level_5',
    name: 'Yard Boss',
    description: 'Reach yard level 5.',
    emoji: '🏅',
    points: 25,
    check: (s) => s.level >= 5,
  },
  {
    id: 'level_10',
    name: 'Scrap Magnate',
    description: 'Reach yard level 10.',
    emoji: '🏆',
    points: 50,
    check: (s) => s.level >= 10,
  },
  {
    id: 'ton_up',
    name: 'Ton of Trouble',
    description: 'Sell 1,000 kg of scrap in total.',
    emoji: '📦',
    points: 20,
    check: (s) => s.stats.kgSold >= 1000,
  },
  {
    id: 'five_figures',
    name: 'Five Figures',
    description: 'Earn $10,000 from scale sales.',
    emoji: '💵',
    points: 30,
    check: (s) => s.stats.earnings >= 10000,
  },
  {
    id: 'contract_5',
    name: 'Contractor',
    description: 'Complete 5 yard contracts.',
    emoji: '📋',
    points: 20,
    check: (s) => s.stats.contractsCompleted >= 5,
  },
  {
    id: 'max_upgrade',
    name: 'Fully Equipped',
    description: 'Max out any equipment upgrade track.',
    emoji: '🔧',
    points: 25,
    check: (s) => Object.values(s.upgrades).some((tier) => tier >= 5),
  },
  {
    id: 'crusher_crew',
    name: 'Crusher Crew',
    description: 'Crush 10 vehicle shells.',
    emoji: '🚜',
    points: 40,
    check: (s) => s.stats.shellsCrushed >= 10,
  },
  {
    id: 'first_goal',
    name: 'Goal Getter',
    description: 'Claim your first yard goal.',
    emoji: '🎯',
    points: 5,
    check: (s) => (s.claimedGoalCount ?? 0) >= 1,
  },
  {
    id: 'goal_5',
    name: 'Career Climber',
    description: 'Claim 5 yard goals.',
    emoji: '🧭',
    points: 30,
    check: (s) => (s.claimedGoalCount ?? 0) >= 5,
  },
  {
    id: 'crew_hired',
    name: 'Help Wanted',
    description: 'Hire your first crew hand.',
    emoji: '🧑‍🔧',
    points: 10,
    check: (s) => (s.crewHands ?? 0) >= 1,
  },
  {
    id: 'crew_full',
    name: 'Full Crew',
    description: 'Have 4 crew hands working the yard.',
    emoji: '👷',
    points: 25,
    check: (s) => (s.crewHands ?? 0) >= 4,
  },
];

export const LEADERBOARDS: LeaderboardDef[] = [
  {
    id: 'yard_earnings',
    name: 'Yard Net Worth',
    description: 'Lifetime earnings from scale sales.',
    format: (value) => `$${Math.round(value).toLocaleString('en-US')}`,
    score: (s) => Math.round(s.stats.earnings),
  },
  {
    id: 'yard_kg',
    name: 'Scrap Hauler',
    description: 'Lifetime kilograms sold.',
    format: (value) => `${Math.round(value).toLocaleString('en-US')} kg`,
    score: (s) => Math.round(s.stats.kgSold),
  },
  {
    id: 'yard_crusher',
    name: 'Crusher Crew',
    description: 'Vehicle shells crushed.',
    format: (value) => `${Math.round(value)} shells`,
    score: (s) => s.stats.shellsCrushed,
  },
  {
    id: 'yard_rank',
    name: 'Yard Rank',
    description: 'Current career level.',
    format: (value) => `Level ${Math.round(value)}`,
    score: (s) => s.level,
  },
  {
    id: 'yard_crew',
    name: 'Yard Crew',
    description: 'Crew hands hired at the yard.',
    format: (value) => `${Math.round(value)} hands`,
    score: (s) => s.crewHands ?? 0,
  },
];

export const PLAY_COMPLIANCE = {
  targetSdk: 36,
  contentRating: 'Everyone 3+ (ESRB E / PEGI 3)',
  permissions: [
    'VIBRATE — touch haptics for tools and machinery.',
    'INTERNET — only when Google Play Games sign-in, achievements, leaderboards or cloud saves are used.',
  ],
  dataSafety: [
    'Game progress is stored on your device. No account is required to play.',
    'If you sign in to Google Play Games, your Play Games player ID is used for achievements, leaderboards and Saved Games cloud saves.',
    'No advertising, no in-app purchases and no third-party analytics or tracking SDKs.',
    'No access to location, contacts, camera, microphone or personal files.',
  ],
  deletion: [
    'Reset the current yard from the pause menu to delete local game progress.',
    'Deleting Play Games data below removes local achievement and leaderboard records; cloud snapshots can be deleted from Play Games settings.',
  ],
} as const;

const STORAGE_KEY = 'scrapyard_play_games_v1';
const CLOUD_KEY = 'scrapyard_play_cloud_v1';

interface PersistedPlayGames {
  signedIn: boolean;
  playerName: string;
  achievements: Record<string, string>;
  scores: Record<string, number>;
  lastCloudSyncIso: string | null;
  cloudSaveAvailable: boolean;
}

interface PlayGamesState extends PersistedPlayGames {
  signIn: () => void;
  signOut: () => void;
  unlockAchievement: (id: string) => void;
  submitScore: (id: string, value: number) => void;
  syncFromGame: (snapshot: ProgressionSnapshot) => void;
  saveToCloud: (json: string) => Promise<boolean>;
  loadFromCloud: () => Promise<string | null>;
  resetPlayData: () => void;
}

function readPersisted(): Partial<PersistedPlayGames> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedPlayGames>;
  } catch {
    return {};
  }
}

function persist(state: PersistedPlayGames): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const payload: PersistedPlayGames = {
      signedIn: state.signedIn,
      playerName: state.playerName,
      achievements: state.achievements,
      scores: state.scores,
      lastCloudSyncIso: state.lastCloudSyncIso,
      cloudSaveAvailable: state.cloudSaveAvailable,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage can be unavailable in private browsing; the session still works.
  }
}

export function getLeaderboardScore(
  def: LeaderboardDef,
  snapshot: ProgressionSnapshot
): number {
  return Math.max(0, Math.round(def.score(snapshot)));
}

export function evaluateNewAchievements(
  snapshot: ProgressionSnapshot,
  unlocked: Record<string, string>
): AchievementDef[] {
  return ACHIEVEMENTS.filter((def) => !unlocked[def.id] && def.check(snapshot));
}

const persisted = readPersisted();

export const usePlayGamesStore = create<PlayGamesState>((set, get) => ({
  signedIn: persisted.signedIn ?? false,
  playerName: persisted.playerName ?? 'Preview Player',
  achievements: persisted.achievements ?? {},
  scores: persisted.scores ?? {},
  lastCloudSyncIso: persisted.lastCloudSyncIso ?? null,
  cloudSaveAvailable: persisted.cloudSaveAvailable ?? false,

  signIn: () => {
    const bridge = getPlatformBridge();
    bridge.playGamesSignIn();
    const name = bridge.getPlayGamesPlayerName() ?? 'Preview Player';
    set({ signedIn: true, playerName: name });
    persist(get());
  },

  signOut: () => {
    set({ signedIn: false });
    persist(get());
  },

  unlockAchievement: (id) => {
    const current = get().achievements;
    if (current[id]) return;
    const next = { ...current, [id]: new Date().toISOString() };
    set({ achievements: next });
    getPlatformBridge().playGamesUnlock(id);
    persist(get());
  },

  submitScore: (id, value) => {
    const current = get().scores;
    const rounded = Math.max(0, Math.round(value));
    if ((current[id] ?? 0) >= rounded) return;
    set({ scores: { ...current, [id]: rounded } });
    getPlatformBridge().playGamesSubmitScore(id, rounded);
    persist(get());
  },

  syncFromGame: (snapshot) => {
    const state = get();
    const newlyUnlocked = evaluateNewAchievements(snapshot, state.achievements);
    if (newlyUnlocked.length > 0) {
      const achievements = { ...state.achievements };
      const iso = new Date().toISOString();
      for (const def of newlyUnlocked) {
        achievements[def.id] = iso;
        getPlatformBridge().playGamesUnlock(def.id);
      }
      set({ achievements });
      persist(get());
    }

    const nextScores = { ...get().scores };
    let scoresChanged = false;
    for (const def of LEADERBOARDS) {
      const value = getLeaderboardScore(def, snapshot);
      if (value > (nextScores[def.id] ?? 0)) {
        nextScores[def.id] = value;
        scoresChanged = true;
        getPlatformBridge().playGamesSubmitScore(def.id, value);
      }
    }
    if (scoresChanged) {
      set({ scores: nextScores });
      persist(get());
    }
  },

  saveToCloud: async (json) => {
    const bridge = getPlatformBridge();
    if (bridge.hasNativePlayGames) {
      const ok = await bridge.playGamesSaveSnapshot(json);
      if (ok) {
        set({ lastCloudSyncIso: new Date().toISOString(), cloudSaveAvailable: true });
        persist(get());
        return true;
      }
    }
    if (typeof localStorage === 'undefined') return false;
    try {
      localStorage.setItem(CLOUD_KEY, json);
      set({ lastCloudSyncIso: new Date().toISOString(), cloudSaveAvailable: true });
      persist(get());
      return true;
    } catch {
      return false;
    }
  },

  loadFromCloud: async () => {
    const bridge = getPlatformBridge();
    if (bridge.hasNativePlayGames) {
      const nativeJson = await bridge.playGamesLoadSnapshot();
      if (nativeJson) return nativeJson;
    }
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(CLOUD_KEY);
    } catch {
      return null;
    }
  },

  resetPlayData: () => {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(CLOUD_KEY);
      } catch {
        // Ignore storage failures
      }
    }
    set({
      achievements: {},
      scores: {},
      lastCloudSyncIso: null,
      cloudSaveAvailable: false,
    });
    persist(get());
  },
}));
