/** QA2-4: the export file is named for the player's local date, not UTC. */
import { afterEach, describe, expect, it, vi } from 'vitest';

const exportSaveJson = vi.fn(async (_name: string, _json: string) => true);
vi.mock('../platformBridge', async (orig) => {
  const real = await orig<typeof import('../platformBridge')>();
  return { ...real, getPlatformBridge: () => ({ ...real.getPlatformBridge(), exportSaveJson }) };
});

import { useGameStore } from '../store';

declare const process: { env: Record<string, string | undefined> };

describe('QA2-4 export filename date', () => {
  const tz = process.env.TZ;
  afterEach(() => {
    vi.useRealTimers();
    process.env.TZ = tz;
  });

  it('8 pm EST on New Year\'s Eve is named 2026-12-31, not 2027-01-01', async () => {
    process.env.TZ = 'America/New_York';
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-01T01:00:00Z')); // 20:00 EST 12-31
    await useGameStore.getState().resetNewGame({ eraseStored: false, persist: false });
    useGameStore.setState({ initialized: true, titleScreenOpen: false });
    expect(await useGameStore.getState().exportSave()).toBe(true);
    const name = exportSaveJson.mock.calls.at(-1)![0];
    expect(name).toMatch(/_2026-12-31\.json$/);
    const json = JSON.parse(exportSaveJson.mock.calls.at(-1)![1]);
    expect(json.schemaVersion).toBeGreaterThan(0);
  });
});
