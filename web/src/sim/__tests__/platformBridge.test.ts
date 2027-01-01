import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlatformBridge, isSaveImportTooLarge, MAX_SAVE_IMPORT_BYTES } from '../platformBridge';

describe('Android save picker callbacks', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('resolves export as failed when the native picker never responds', async () => {
    vi.useFakeTimers();
    const native = {
      getPlatform: () => 'android',
      exportSaveJson: vi.fn(),
    };
    vi.stubGlobal('window', { AndroidBridge: native });

    const pending = getPlatformBridge().exportSaveJson('backup.json', '{}');
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    await expect(pending).resolves.toBe(false);
    expect(window.__onAndroidSaveExported).toBeUndefined();
  });

  it('resolves import as cancelled when the native picker never responds', async () => {
    vi.useFakeTimers();
    const native = {
      getPlatform: () => 'android',
      requestImportSaveJson: vi.fn(),
    };
    vi.stubGlobal('window', { AndroidBridge: native });

    const pending = getPlatformBridge().requestImportSaveJson();
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    await expect(pending).resolves.toBeNull();
    expect(window.__onAndroidSaveImported).toBeUndefined();
  });

  it('cleans up an export timeout after a native success callback', async () => {
    vi.useFakeTimers();
    const native = {
      getPlatform: () => 'android',
      exportSaveJson: vi.fn(),
    };
    vi.stubGlobal('window', { AndroidBridge: native });

    const pending = getPlatformBridge().exportSaveJson('backup.json', '{}');
    window.__onAndroidSaveExported?.(true);

    await expect(pending).resolves.toBe(true);
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(window.__onAndroidSaveExported).toBeUndefined();
  });

  it('routes Android vibration through the dedicated haptics interface', () => {
    const native = { getPlatform: () => 'android' };
    const vibrate = vi.fn();
    vi.stubGlobal('window', { AndroidBridge: native, AndroidHaptics: { vibrate } });

    getPlatformBridge().vibrate(42);

    expect(vibrate).toHaveBeenCalledWith(42);
  });

  it('caps imported save size before parsing', () => {
    expect(isSaveImportTooLarge(0)).toBe(false);
    expect(isSaveImportTooLarge(MAX_SAVE_IMPORT_BYTES)).toBe(false);
    expect(isSaveImportTooLarge(MAX_SAVE_IMPORT_BYTES + 1)).toBe(true);
    expect(isSaveImportTooLarge(Number.NaN)).toBe(true);
  });
});
