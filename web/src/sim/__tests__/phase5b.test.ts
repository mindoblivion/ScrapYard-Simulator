import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  LEADERBOARDS,
  evaluateNewAchievements,
  getLeaderboardScore,
  usePlayGamesStore,
  type ProgressionSnapshot,
} from '../playGames';
import { createInitialProgression, createInitialStats } from '../progression';
import {
  SAVE_SCHEMA_VERSION,
  computeSaveChecksum,
  createSavePayload,
  validateSavePayload,
} from '../saveSystem';
import { useGameStore } from '../store';

function makeSnapshot(overrides: Partial<ProgressionSnapshot> = {}): ProgressionSnapshot {
  return {
    level: 10,
    xp: 8200,
    stats: {
      ...createInitialStats(),
      piecesSold: 12,
      deliveriesPurchased: 4,
      vehiclesAcquired: 2,
      shellsCrushed: 10,
      ingotsCast: 6,
      kgSold: 1200,
      earnings: 12000,
      contractsCompleted: 5,
    },
    upgrades: {
      scale: 5,
      stripper: 0,
      baler: 0,
      crusher: 0,
      foundry: 0,
      forklift: 0,
      intake: 0,
      negotiation: 0,
    },
    claimedGoalCount: 5,
    crewHands: 5,
    ...overrides,
  };
}

describe('Phase 5B — Google Play Games Achievements, Leaderboards & Cloud Saves', () => {
  beforeEach(() => {
    usePlayGamesStore.setState({
      signedIn: false,
      playerName: 'Preview Player',
      achievements: {},
      scores: {},
      lastCloudSyncIso: null,
      cloudSaveAvailable: false,
    });
    useGameStore.setState({
      xp: 0,
      cash: 1000,
      progression: createInitialProgression(),
    });
  });

  describe('1. Achievement catalogue', () => {
    it('defines unique achievement and leaderboard IDs', () => {
      expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
      expect(new Set(LEADERBOARDS.map((b) => b.id)).size).toBe(LEADERBOARDS.length);
      expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(16);
      expect(LEADERBOARDS).toHaveLength(5);
    });

    it('evaluates only locked achievements that the snapshot satisfies', () => {
      const snapshot = makeSnapshot();
      const unlocked = evaluateNewAchievements(snapshot, {});
      const ids = unlocked.map((a) => a.id);
      expect(ids).toEqual(
        expect.arrayContaining([
          'first_sale',
          'first_purchase',
          'first_vehicle',
          'first_crush',
          'first_ingot',
          'level_5',
          'level_10',
          'ton_up',
          'five_figures',
          'contract_5',
          'max_upgrade',
          'crusher_crew',
        ])
      );

      const partial = evaluateNewAchievements(
        {
          ...snapshot,
          level: 1,
          stats: createInitialStats(),
          upgrades: {
            scale: 0,
            stripper: 0,
            baler: 0,
            crusher: 0,
            foundry: 0,
            forklift: 0,
            intake: 0,
            negotiation: 0,
          },
          claimedGoalCount: 0,
          crewHands: 0,
        },
        {}
      );
      expect(partial).toHaveLength(0);
    });
  });

  describe('2. Leaderboard scoring', () => {
    it('maps lifetime stats to the five Play Games leaderboards', () => {
      const snapshot = makeSnapshot();
      const earnings = LEADERBOARDS.find((b) => b.id === 'yard_earnings')!;
      const kg = LEADERBOARDS.find((b) => b.id === 'yard_kg')!;
      const crusher = LEADERBOARDS.find((b) => b.id === 'yard_crusher')!;
      const rank = LEADERBOARDS.find((b) => b.id === 'yard_rank')!;

      expect(getLeaderboardScore(earnings, snapshot)).toBe(12000);
      expect(getLeaderboardScore(kg, snapshot)).toBe(1200);
      expect(getLeaderboardScore(crusher, snapshot)).toBe(10);
      expect(getLeaderboardScore(rank, snapshot)).toBe(10);
    });

    it('never lowers a submitted score', () => {
      usePlayGamesStore.getState().submitScore('yard_earnings', 500);
      usePlayGamesStore.getState().submitScore('yard_earnings', 120);
      expect(usePlayGamesStore.getState().scores.yard_earnings).toBe(500);
    });
  });

  describe('3. Game sync', () => {
    it('unlocks achievements and submits best scores from a game snapshot', () => {
      const snapshot = makeSnapshot();
      usePlayGamesStore.getState().syncFromGame(snapshot);

      const state = usePlayGamesStore.getState();
      expect(Object.keys(state.achievements)).toHaveLength(ACHIEVEMENTS.length);
      expect(state.scores.yard_earnings).toBe(12000);
      expect(state.scores.yard_kg).toBe(1200);
      expect(state.scores.yard_crusher).toBe(10);
      expect(state.scores.yard_rank).toBe(10);
    });

    it('does not re-unlock or duplicate achievements on repeat syncs', () => {
      const snapshot = makeSnapshot();
      usePlayGamesStore.getState().syncFromGame(snapshot);
      const firstUnlock = usePlayGamesStore.getState().achievements.first_sale;
      usePlayGamesStore.getState().syncFromGame(snapshot);
      expect(usePlayGamesStore.getState().achievements.first_sale).toBe(firstUnlock);
      expect(Object.keys(usePlayGamesStore.getState().achievements)).toHaveLength(
        ACHIEVEMENTS.length
      );
    });

    it('clears local achievement and leaderboard records on reset', () => {
      usePlayGamesStore.getState().syncFromGame(makeSnapshot());
      usePlayGamesStore.getState().resetPlayData();
      const state = usePlayGamesStore.getState();
      expect(state.achievements).toEqual({});
      expect(state.scores).toEqual({});
      expect(state.cloudSaveAvailable).toBe(false);
    });
  });

  describe('4. Save schema v9 with progression state', () => {
    it('round-trips career progression through the save checksum', () => {
      const s = useGameStore.getState();
      const payload = createSavePayload({
        cash: s.cash,
        reputation: s.reputation,
        xp: s.xp,
        dayNumber: s.dayNumber,
        totalKgSold: s.totalKgSold,
        totalSalesCount: s.totalSalesCount,
        playerPosition: s.playerPosition,
        playerYaw: s.playerYaw,
        playerPitch: s.playerPitch,
        cameraMode: s.cameraMode,
        equippedTool: s.equippedTool,
        heldItemId: s.heldItemId,
        marketMultipliers: s.marketMultipliers,
        items: s.items,
        activeCustomer: s.activeCustomer,
        purchaseHistory: s.purchaseHistory,
        wireStripper: s.wireStripper,
        hydraulicBaler: s.hydraulicBaler,
        activeVehicle: s.activeVehicle,
        dismantlingJob: s.dismantlingJob,
        stagedShells: s.stagedShells,
        vehicleHistory: s.vehicleHistory,
        vehicleCrusher: s.vehicleCrusher,
        forklift: s.forklift,
        foundry: s.foundry,
        progression: s.progression,
        settings: s.settings,
      });

      expect(payload.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      expect(payload.data.progression.contracts).toHaveLength(3);
      expect(payload.data.progression.upgrades.scale).toBe(0);

      const valid = validateSavePayload(payload);
      expect(valid).not.toBeNull();
      expect(valid!.data.progression.lastKnownLevel).toBe(1);
    });

    it('migrates a schema v8 save to v9 and seeds progression from existing totals', () => {
      const s = useGameStore.getState();
      const payload = createSavePayload({
        cash: s.cash,
        reputation: s.reputation,
        xp: s.xp,
        dayNumber: s.dayNumber,
        totalKgSold: 42.5,
        totalSalesCount: 7,
        playerPosition: s.playerPosition,
        playerYaw: s.playerYaw,
        playerPitch: s.playerPitch,
        cameraMode: s.cameraMode,
        equippedTool: s.equippedTool,
        heldItemId: s.heldItemId,
        marketMultipliers: s.marketMultipliers,
        items: s.items,
        activeCustomer: s.activeCustomer,
        purchaseHistory: s.purchaseHistory,
        wireStripper: s.wireStripper,
        hydraulicBaler: s.hydraulicBaler,
        activeVehicle: s.activeVehicle,
        dismantlingJob: s.dismantlingJob,
        stagedShells: s.stagedShells,
        vehicleHistory: s.vehicleHistory,
        vehicleCrusher: s.vehicleCrusher,
        forklift: s.forklift,
        foundry: s.foundry,
        progression: s.progression,
        settings: s.settings,
      });

      const v8Data: Record<string, unknown> = { ...payload.data };
      delete v8Data.progression;
      const rawV8 = {
        schemaVersion: 8,
        savedAtIso: new Date().toISOString(),
        checksum: computeSaveChecksum(v8Data),
        data: v8Data,
      };

      const migrated = validateSavePayload(rawV8);
      expect(migrated).not.toBeNull();
      expect(migrated!.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
      expect(migrated!.data.progression.stats.kgSold).toBe(42.5);
      expect(migrated!.data.progression.stats.piecesSold).toBe(7);
      expect(migrated!.data.progression.lastKnownLevel).toBe(1);
    });
  });
});
