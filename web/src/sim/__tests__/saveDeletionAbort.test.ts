import { afterEach, describe, expect, it } from 'vitest';
import { clearSaveSlot } from '../saveSystem';

describe('IndexedDB save deletion', () => {
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    delete (globalThis as { indexedDB?: unknown }).indexedDB;
  });

  it('reports failure and closes the database when the delete transaction aborts', async () => {
    let databaseClosed = false;
    const localValues = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (key: string) => localValues.get(key) ?? null,
      setItem: (key: string, value: string) => localValues.set(key, value),
      removeItem: (key: string) => localValues.delete(key),
    };

    const openRequest: Record<string, unknown> = {};
    const db = {
      objectStoreNames: { contains: () => true },
      close: () => { databaseClosed = true; },
      transaction: () => {
        const tx: Record<string, unknown> = {
          objectStore: () => ({ delete: () => undefined }),
        };
        queueMicrotask(() => (tx.onabort as (() => void) | undefined)?.());
        return tx;
      },
    };
    (globalThis as { indexedDB?: unknown }).indexedDB = {
      open: () => {
        openRequest.result = db;
        queueMicrotask(() => {
          (openRequest.onsuccess as (() => void) | undefined)?.();
        });
        return openRequest;
      },
    } as unknown as IDBFactory;

    await expect(clearSaveSlot(1)).resolves.toBe(false);
    expect(databaseClosed).toBe(true);
  });
});
