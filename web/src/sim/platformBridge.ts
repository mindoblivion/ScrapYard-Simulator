const ANDROID_SAVE_PICKER_TIMEOUT_MS = 5 * 60 * 1000;

/** Hard cap for an imported save file. Real exports are well under 1 MB;
 *  anything larger is not a Scrap Yard save and must not be read/parsed
 *  whole into memory (a stray huge file would OOM the WebView). */
export const MAX_SAVE_IMPORT_BYTES = 4_000_000;

export function isSaveImportTooLarge(size: number): boolean {
  return !Number.isFinite(size) || size > MAX_SAVE_IMPORT_BYTES;
}

export interface PlatformBridge {
  isAndroid: boolean;
  vibrate: (durationMs?: number) => void;
  exportSaveJson: (filename: string, json: string) => Promise<boolean>;
  requestImportSaveJson: () => Promise<string | null>;
  exitApp: () => void;
}

interface AndroidBridgeNative {
  getPlatform?: () => string;
  /** Storefront the native build ships to ("play" | "amazon"); missing on older builds = play. */
  getStore?: () => string;
  /** True only when this native build sells the Yard Owner Pass. The amazon
   *  flavor reports false unless it was built with AMAZON_IAP_ENABLED=true;
   *  missing on older builds (Play-only builds sold it, Amazon builds did not). */
  isPassSold?: () => boolean;
  exportSaveJson?: (filename: string, json: string) => void;
  requestImportSaveJson?: () => void;
  exitApp?: () => void;
  /** Play Billing (Yard Owner Pass). State JSON comes back via __onBillingUpdate. */
  billingState?: () => string;
  billingPurchase?: () => void;
  billingRestore?: () => void;
  /** "versionName|versionCode" from BuildConfig (Settings > About). */
  getAppVersion?: () => string;
  /** Opens the fixed privacy-policy URL in the device browser (no arbitrary URLs). */
  openPrivacyPolicy?: () => void;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeNative;
    AndroidHaptics?: { vibrate?: (durationMs: number) => void };
    __onAndroidSaveExported?: (success: boolean) => void;
    __onAndroidSaveImported?: (json: string | null) => void;
    __onHostPause?: () => void;
    __onHostResume?: () => void;
    __onHostBackPressed?: () => void;
    __onBillingUpdate?: (json: string) => void;
  }
}

export type HostStore = 'play' | 'amazon' | 'web';

/** Which storefront this build belongs to. Native builds before the store
 *  bridge existed were Play-only, so an Android host without getStore is Play. */
/** Whether the native host sells the Yard Owner Pass. Play hosts without the
 *  method sold it; an Amazon host sells it only when it says so explicitly. */
export function isHostPassSold(store: HostStore = getHostStore()): boolean {
  if (store !== 'amazon') return true;
  try {
    return window.AndroidBridge?.isPassSold?.() === true;
  } catch {
    return false;
  }
}

export function getHostStore(): HostStore {
  if (typeof window === 'undefined') return 'web';
  const native = window.AndroidBridge;
  if (!native || native.getPlatform?.() !== 'android') return 'web';
  try {
    return native.getStore?.() === 'amazon' ? 'amazon' : 'play';
  } catch {
    return 'play';
  }
}

export function getPlatformBridge(): PlatformBridge {
  const nativeBridge =
    typeof window !== 'undefined' ? window.AndroidBridge : undefined;
  const isAndroid = Boolean(nativeBridge && nativeBridge.getPlatform?.() === 'android');

  return {
    isAndroid,
    vibrate(durationMs = 18) {
      const haptics = typeof window !== "undefined" ? window.AndroidHaptics : undefined;
      if (isAndroid && haptics?.vibrate) {
        haptics.vibrate(durationMs);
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
          let settled = false;
          const finish = (ok: boolean) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            if (window.__onAndroidSaveExported === onExported) {
              window.__onAndroidSaveExported = undefined;
            }
            resolve(ok);
          };
          const onExported = (ok: boolean) => finish(ok);
          const timeout = setTimeout(() => finish(false), ANDROID_SAVE_PICKER_TIMEOUT_MS);
          window.__onAndroidSaveExported = onExported;
          try {
            nativeBridge.exportSaveJson!(filename, json);
          } catch {
            finish(false);
          }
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
        // Give the browser time to consume the object URL for the download.
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        return Promise.resolve(true);
      } catch {
        return Promise.resolve(false);
      }
    },
    requestImportSaveJson(): Promise<string | null> {
      if (isAndroid && nativeBridge?.requestImportSaveJson) {
        return new Promise((resolve) => {
          let settled = false;
          const finish = (json: string | null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            if (window.__onAndroidSaveImported === onImported) {
              window.__onAndroidSaveImported = undefined;
            }
            resolve(json);
          };
          const onImported = (json: string | null) =>
            finish(json !== null && isSaveImportTooLarge(json.length) ? null : json);
          const timeout = setTimeout(() => finish(null), ANDROID_SAVE_PICKER_TIMEOUT_MS);
          window.__onAndroidSaveImported = onImported;
          try {
            nativeBridge.requestImportSaveJson!();
          } catch {
            finish(null);
          }
        });
      }

      return new Promise((resolve) => {
        const input = document.createElement('input');
        let settled = false;
        const finish = (json: string | null) => {
          if (settled) return;
          settled = true;
          input.onchange = null;
          resolve(json);
        };
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) {
            finish(null);
            return;
          }
          if (isSaveImportTooLarge(file.size)) {
            finish(null);
            return;
          }
          try {
            finish(await file.text());
          } catch {
            finish(null);
          }
        };
        // Modern browsers fire a cancel event when the picker closes without a selection.
        input.addEventListener('cancel', () => finish(null), { once: true });
        try {
          input.click();
        } catch {
          finish(null);
        }
      });
    },
    exitApp() {
      if (isAndroid && nativeBridge?.exitApp) {
        nativeBridge.exitApp();
      }
    },
  };
}

/** The one external page the game links to (Play / Amazon listing privacy URL). */
export const PRIVACY_POLICY_URL = 'https://mindoblivion.github.io/scrapyard-privacy/';

/** Open the privacy policy outside the game: native intent on Android, a new tab on the web. */
export function openPrivacyPolicy(): boolean {
  try {
    const native = typeof window !== 'undefined' ? window.AndroidBridge : undefined;
    if (native?.getPlatform?.() === 'android') {
      if (!native.openPrivacyPolicy) return false;
      native.openPrivacyPolicy();
      return true;
    }
    window.open(PRIVACY_POLICY_URL, '_blank', 'noopener,noreferrer');
    return true;
  } catch {
    return false;
  }
}

/** True on the Amazon Appstore build (Yard Owner Pass hidden there). Reads the
 *  amazon-flavor branch's native `getStore()` bridge when present. */
export function isAmazonFlavor(): boolean {
  try {
    const native = (typeof window !== 'undefined' ? window.AndroidBridge : undefined) as
      | { getPlatform?: () => string; getStore?: () => string }
      | undefined;
    return native?.getPlatform?.() === 'android' && native.getStore?.() === 'amazon';
  } catch {
    return false;
  }
}
