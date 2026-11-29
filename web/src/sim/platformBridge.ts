export interface PlatformBridge {
  isAndroid: boolean;
  hasNativePlayGames: boolean;
  vibrate: (durationMs?: number) => void;
  exportSaveJson: (filename: string, json: string) => Promise<boolean>;
  requestImportSaveJson: () => Promise<string | null>;
  exitApp: () => void;
  playGamesSignIn: () => void;
  playGamesUnlock: (achievementId: string) => void;
  playGamesSubmitScore: (leaderboardId: string, score: number) => void;
  playGamesSaveSnapshot: (json: string) => Promise<boolean>;
  playGamesLoadSnapshot: () => Promise<string | null>;
  getPlayGamesPlayerName: () => string | null;
}

interface AndroidBridgeNative {
  getPlatform?: () => string;
  vibrate?: (durationMs: number) => void;
  exportSaveJson?: (filename: string, json: string) => void;
  requestImportSaveJson?: () => void;
  exitApp?: () => void;
  playGamesSignIn?: () => void;
  playGamesUnlock?: (achievementId: string) => void;
  playGamesSubmitScore?: (leaderboardId: string, score: number) => void;
  playGamesSaveSnapshot?: (json: string) => void;
  playGamesLoadSnapshot?: () => void;
  getPlayGamesPlayerName?: () => string;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeNative;
    __onAndroidSaveExported?: (success: boolean) => void;
    __onAndroidSaveImported?: (json: string | null) => void;
    __onPlayGamesSnapshotSaved?: (success: boolean) => void;
    __onPlayGamesSnapshotLoaded?: (json: string | null) => void;
    __onHostPause?: () => void;
    __onHostResume?: () => void;
    __onHostBackPressed?: () => void;
  }
}

export function getPlatformBridge(): PlatformBridge {
  const nativeBridge =
    typeof window !== 'undefined' ? window.AndroidBridge : undefined;
  const isAndroid = Boolean(nativeBridge && nativeBridge.getPlatform?.() === 'android');
  const hasNativePlayGames = Boolean(isAndroid && nativeBridge?.playGamesSignIn);

  return {
    isAndroid,
    hasNativePlayGames,
    vibrate(durationMs = 18) {
      if (isAndroid && nativeBridge?.vibrate) {
        nativeBridge.vibrate(durationMs);
        return;
      }
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(durationMs);
        } catch {
          // Ignore unsupported browser vibration
        }
      }
    },
    exportSaveJson(filename: string, json: string): Promise<boolean> {
      if (isAndroid && nativeBridge?.exportSaveJson) {
        return new Promise((resolve) => {
          window.__onAndroidSaveExported = (ok: boolean) => {
            window.__onAndroidSaveExported = undefined;
            resolve(ok);
          };
          nativeBridge.exportSaveJson!(filename, json);
        });
      }

      try {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        return Promise.resolve(true);
      } catch {
        return Promise.resolve(false);
      }
    },
    requestImportSaveJson(): Promise<string | null> {
      if (isAndroid && nativeBridge?.requestImportSaveJson) {
        return new Promise((resolve) => {
          window.__onAndroidSaveImported = (json: string | null) => {
            window.__onAndroidSaveImported = undefined;
            resolve(json);
          };
          nativeBridge.requestImportSaveJson!();
        });
      }

      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) {
            resolve(null);
            return;
          }
          try {
            resolve(await file.text());
          } catch {
            resolve(null);
          }
        };
        input.click();
      });
    },
    exitApp() {
      if (isAndroid && nativeBridge?.exitApp) {
        nativeBridge.exitApp();
      }
    },
    playGamesSignIn() {
      if (hasNativePlayGames) nativeBridge?.playGamesSignIn?.();
    },
    playGamesUnlock(achievementId: string) {
      if (hasNativePlayGames) nativeBridge?.playGamesUnlock?.(achievementId);
    },
    playGamesSubmitScore(leaderboardId: string, score: number) {
      if (hasNativePlayGames) nativeBridge?.playGamesSubmitScore?.(leaderboardId, score);
    },
    playGamesSaveSnapshot(json: string): Promise<boolean> {
      if (hasNativePlayGames && nativeBridge?.playGamesSaveSnapshot) {
        return new Promise((resolve) => {
          window.__onPlayGamesSnapshotSaved = (ok: boolean) => {
            window.__onPlayGamesSnapshotSaved = undefined;
            resolve(ok);
          };
          nativeBridge.playGamesSaveSnapshot!(json);
        });
      }
      return Promise.resolve(false);
    },
    playGamesLoadSnapshot(): Promise<string | null> {
      if (hasNativePlayGames && nativeBridge?.playGamesLoadSnapshot) {
        return new Promise((resolve) => {
          window.__onPlayGamesSnapshotLoaded = (json: string | null) => {
            window.__onPlayGamesSnapshotLoaded = undefined;
            resolve(json);
          };
          nativeBridge.playGamesLoadSnapshot!();
        });
      }
      return Promise.resolve(null);
    },
    getPlayGamesPlayerName(): string | null {
      if (hasNativePlayGames) return nativeBridge?.getPlayGamesPlayerName?.() ?? null;
      return null;
    },
  };
}
