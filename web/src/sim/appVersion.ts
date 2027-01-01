/**
 * Version name + build number for Settings > About and the feedback email.
 * On Android the native BuildConfig values (AndroidBridge.getAppVersion,
 * "name|code") win, so a CI build with -PVERSION_CODE shows its real number;
 * otherwise the values vite baked in from gradle.properties.
 */
export interface AppVersion {
  name: string;
  build: string;
}

export function parseBridgeVersion(raw: unknown): AppVersion | null {
  if (typeof raw !== 'string') return null;
  const [name, build] = raw.split('|');
  if (!name || !build || !/^\d+$/.test(build)) return null;
  return { name: name.slice(0, 32), build };
}

const BAKED: AppVersion = {
  name: typeof __APP_VERSION_NAME__ === 'string' ? __APP_VERSION_NAME__ : '2.0',
  build: typeof __APP_BUILD_NUMBER__ === 'string' ? __APP_BUILD_NUMBER__ : '0',
};

export function getAppVersion(): AppVersion {
  try {
    const bridge = typeof window !== 'undefined' ? window.AndroidBridge : undefined;
    const native = parseBridgeVersion(bridge?.getAppVersion?.());
    if (native) return native;
  } catch {
    // bridge missing / threw: fall back to the baked values
  }
  return BAKED;
}
