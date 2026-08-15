import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../domain/GameState';
import { InMemorySaveRepository } from '../testing/InMemorySaveRepository';
import { createSlotBoundOfficeGameRuntime } from './SlotBoundOfficeGameRuntime';

describe('slot-bound office runtime', () => {
  it('writes ending and completed snapshots only to the selected save slot', async () => {
    const repository = new InMemorySaveRepository();
    const activeOtherSlot = createInitialGameState();
    await repository.saveSlot('slot-2', activeOtherSlot, 50);
    const ending = { ...createInitialGameState(), status: 'ending' as const, endReason: 'singularity' as const };
    const timestamps = [100, 200];
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: ending,
      now: () => timestamps.shift() ?? 999,
      random: () => 0,
    });

    await runtime.persistEndState();
    expect(await repository.loadSlot('slot-1')).toEqual({ state: ending, lastSavedAt: 100 });

    await expect(runtime.completeEndingAndPersist()).resolves.toEqual({ accepted: true });
    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: { status: 'completed', endReason: 'singularity' },
      lastSavedAt: 200,
    });
    expect(await repository.loadSlot('slot-2')).toEqual({ state: activeOtherSlot, lastSavedAt: 50 });
  });
});
