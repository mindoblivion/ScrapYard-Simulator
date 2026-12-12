import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlatformBridge } from '../platformBridge';

describe('browser save import picker', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('resolves null when the user cancels the file picker', async () => {
    let cancel: (() => void) | undefined;
    const input = {
      files: null,
      click: vi.fn(),
      addEventListener: vi.fn((event: string, callback: () => void) => {
        if (event === 'cancel') cancel = callback;
      }),
    };
    vi.stubGlobal('document', {
      createElement: vi.fn(() => input),
    });

    const pending = getPlatformBridge().requestImportSaveJson();
    expect(input.click).toHaveBeenCalledOnce();
    cancel?.();

    await expect(pending).resolves.toBeNull();
  });

  it('resolves null when opening the file picker throws', async () => {
    const input = {
      files: null,
      click: vi.fn(() => {
        throw new Error('picker unavailable');
      }),
      addEventListener: vi.fn(),
    };
    vi.stubGlobal('document', {
      createElement: vi.fn(() => input),
    });

    await expect(getPlatformBridge().requestImportSaveJson()).resolves.toBeNull();
  });
});
