import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCashState } from '../domain/Cash';
import { createInitialGameState } from '../domain/GameState';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';
import type { SaveData } from '../domain/SaveData';
import type { SaveSlotId } from '../domain/SaveSlots';
import { InMemorySaveRepository } from '../testing/InMemorySaveRepository';
import { createSlotBoundOfficeGameRuntime } from './SlotBoundOfficeGameRuntime';

class RecordingSaveRepository extends InMemorySaveRepository {
  readonly writes: { readonly slotId: SaveSlotId; readonly state: SaveData; readonly savedAt: number }[] = [];

  override async saveSlot(slotId: SaveSlotId, state: SaveData, savedAt: number): Promise<void> {
    this.writes.push({ slotId, state, savedAt });
    await super.saveSlot(slotId, state, savedAt);
  }
}

describe('slot-bound office runtime', () => {
  afterEach(() => vi.useRealTimers());

  it('persists promotion tutorial progress in player settings instead of the save slot', async () => {
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      initialPlayerSettings: await repository.loadPlayerSettings(),
    });

    expect(runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/start' })).toEqual({ accepted: true });
    expect(runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/advance' })).toEqual({ accepted: true });
    await vi.waitFor(async () => {
      expect(await repository.loadPlayerSettings()).toEqual({
        ...DEFAULT_PLAYER_SETTINGS,
        promotionTutorial: { status: 'active', step: 'daily-cost' },
      });
    });

    expect(repository.writes).toHaveLength(0);
  });

  it('persists finance-tab tutorial progress in player settings instead of the save slot', async () => {
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      initialPlayerSettings: await repository.loadPlayerSettings(),
    });

    expect(runtime.dispatchFinanceTabTutorial({
      type: 'finance-tab-tutorial/start',
      tutorial: 'company-contracts',
    })).toEqual({ accepted: true });
    await vi.waitFor(async () => {
      expect(await repository.loadPlayerSettings()).toMatchObject({
        financeTabTutorials: {
          companyContracts: { status: 'active', step: 'requirements' },
          loans: { status: 'pending' },
        },
      });
    });

    expect(repository.writes).toHaveLength(0);
  });

  it('preserves the latest player-wide audio channel volumes while persisting tutorial progress', async () => {
    const repository = new RecordingSaveRepository();
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.25,
      bgmVolume: 0.35,
      sfxVolume: 0.45,
    });
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      initialPlayerSettings: await repository.loadPlayerSettings(),
    });
    await repository.savePlayerSettings({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.73,
      bgmVolume: 0.63,
      sfxVolume: 0.53,
    });

    expect(runtime.dispatchPromotionTutorial({ type: 'promotion-tutorial/start' })).toEqual({ accepted: true });
    await vi.waitFor(async () => {
      expect(await repository.loadPlayerSettings()).toEqual({
        ...DEFAULT_PLAYER_SETTINGS,
        masterVolume: 0.73,
        bgmVolume: 0.63,
        sfxVolume: 0.53,
        promotionTutorial: { status: 'active', step: 'customer-inflow' },
      });
    });
  });

  it('debounces meaningful commands into one save containing the latest state', async () => {
    vi.useFakeTimers();
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      now: () => 123,
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: true });
    await vi.advanceTimersByTimeAsync(750);
    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 2_000 })).toEqual({ accepted: true });
    await vi.advanceTimersByTimeAsync(999);
    expect(repository.writes).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]).toMatchObject({ slotId: 'slot-1', savedAt: 123 });
    expect((await repository.loadSlot('slot-1'))?.state.cash.current).toBe(4_100);
  });

  it('preserves a sub-block position placed in the negative model-canvas overscan', async () => {
    vi.useFakeTimers();
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/unlock-all-research' })).toEqual({ accepted: true });
    expect(runtime.dispatch({
      type: 'model/add-sub-block',
      nodeId: 'overscan-cache',
      blockId: 'kv-cache',
      position: { x: 100, y: 100 },
    })).toEqual({ accepted: true });
    expect(runtime.dispatch({
      type: 'model/move-sub-block',
      nodeId: 'overscan-cache',
      position: { x: -120, y: -80 },
    })).toEqual({ accepted: true });
    expect(runtime.getDisplayModel().model.editing.subBlocks)
      .toContainEqual(expect.objectContaining({ nodeId: 'overscan-cache', position: { x: -120, y: -80 } }));

    await vi.advanceTimersByTimeAsync(1_000);

    expect(repository.writes).toHaveLength(1);
    expect((await repository.loadSlot('slot-1'))?.state.modelGraph.editing.subBlocks)
      .toContainEqual(expect.objectContaining({ nodeId: 'overscan-cache', position: { x: -120, y: -80 } }));
  });

  it.each([
    { speed: 1 as const, pulses: 120, elapsedRealMilliseconds: 250 },
    { speed: 3 as const, pulses: 40, elapsedRealMilliseconds: 250 },
  ])('saves once per elapsed game day at $speed× regardless of pulse count', async ({ speed, pulses, elapsedRealMilliseconds }) => {
    const repository = new RecordingSaveRepository();
    const initialState = createInitialGameState();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-2',
      initialState: {
        ...initialState,
        time: { ...initialState.time, speed, lastRunningSpeed: speed },
      },
      now: () => 456,
      random: () => 0,
    });

    for (let pulse = 0; pulse < pulses; pulse += 1) {
      expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds })).toEqual({ accepted: true });
    }
    await Promise.resolve();

    expect(runtime.getDisplayModel().elapsedGameHours).toBe(24);
    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]).toMatchObject({ slotId: 'slot-2', savedAt: 456 });
  });

  it('discards debounced and not-yet-started queued saves when leaving for the main menu', async () => {
    vi.useFakeTimers();
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-3',
      initialState: createInitialGameState(),
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 });
    runtime.discardPendingAutoSave();
    await vi.advanceTimersByTimeAsync(2_000);

    expect(repository.writes).toHaveLength(0);

    runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000 });
    runtime.discardPendingAutoSave();
    await Promise.resolve();

    expect(repository.writes).toHaveLength(0);
  });

  it('fully resets all slots and tutorial completion without allowing a pending autosave to recreate the active slot', async () => {
    vi.useFakeTimers();
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 100);
    await repository.saveSlot('slot-2', createInitialGameState(), 200);
    await repository.saveSlot('slot-3', createInitialGameState(), 300);
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true, promotionTutorial: { status: 'completed' } });
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-2',
      initialState: createInitialGameState(),
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/add-cash', amount: 1_000 })).toEqual({ accepted: true });
    await expect(runtime.resetAllProgressForTutorialReplay()).resolves.toEqual({ accepted: true });
    await vi.advanceTimersByTimeAsync(2_000);

    await expect(Promise.all([
      repository.loadSlot('slot-1'),
      repository.loadSlot('slot-2'),
      repository.loadSlot('slot-3'),
    ])).resolves.toEqual([null, null, null]);
    await expect(repository.loadPlayerSettings()).resolves.toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('does not expose the destructive full reset through a production runtime', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 100);
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      developmentCheatsEnabled: false,
    });

    await expect(runtime.resetAllProgressForTutorialReplay())
      .resolves.toEqual({ accepted: false, reason: 'development-cheats-disabled' });
    await expect(repository.loadSlot('slot-1')).resolves.not.toBeNull();
  });

  it('autosaves a confirmed domain command after its state is committed', async () => {
    vi.useFakeTimers();
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      random: () => 0,
    });

    expect(runtime.dispatch({ type: 'research/start', researchId: 'tutorial-basic' }))
      .toEqual({ accepted: false, reason: 'confirmation-required' });
    expect(runtime.confirmPending()).toEqual({ accepted: true });
    await vi.advanceTimersByTimeAsync(1_000);

    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]?.state.research.activeResearch).toMatchObject({ researchId: 'tutorial-basic' });
  });

  it('persists a pending bankruptcy decision immediately without also writing the crossed-day autosave', async () => {
    const repository = new RecordingSaveRepository();
    const initialState = createInitialGameState();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-2',
      initialState: {
        ...initialState,
        cash: createCashState(0),
        economy: {
          ...initialState.economy,
          activeLoans: [{
            productId: 'small',
            principal: 100,
            interestAccrualStartDate: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
            earliestRepaymentDate: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
            nextInterestDate: { year: 2026, month: 2, day: 6, weekday: 'friday' },
            maturityDate: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
          }],
        },
      },
      now: () => 789,
      random: () => 0,
    });

    expect(runtime.dispatch({ type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000 }))
      .toEqual({ accepted: true });
    await Promise.resolve();

    expect(runtime.getDisplayModel()).toMatchObject({
      status: 'bankruptcy-pending',
      bankruptcyRecoveryLoanProductIds: ['medium', 'large'],
    });
    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]).toMatchObject({
      slotId: 'slot-2',
      savedAt: 789,
      state: {
        status: 'bankruptcy-pending',
        endReason: null,
        economy: { bankruptcy: { reason: 'loan-maturity', amountDue: 100.1 } },
      },
    });
  });

  it('writes the finalized bankruptcy only to the selected save slot', async () => {
    const repository = new InMemorySaveRepository();
    const otherSlot = createInitialGameState();
    await repository.saveSlot('slot-2', otherSlot, 50);
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      now: () => 900,
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/trigger-bankruptcy' })).toEqual({ accepted: true });
    await Promise.resolve();
    await expect(runtime.finalizeBankruptcyAndPersist()).resolves.toEqual({ accepted: true });

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: { status: 'bankrupt', endReason: 'bankruptcy' },
      lastSavedAt: 900,
    });
    expect(await repository.loadSlot('slot-2')).toEqual({ state: otherSlot, lastSavedAt: 50 });
  });

  it('persists ending entry immediately and reuses that durable write for presentation', async () => {
    const repository = new RecordingSaveRepository();
    const runtime = createSlotBoundOfficeGameRuntime({
      repository,
      slotId: 'slot-1',
      initialState: createInitialGameState(),
      random: () => 0,
      developmentCheatsEnabled: true,
    });

    expect(runtime.dispatch({ type: 'cheat/activate-ending' })).toEqual({ accepted: true });
    await Promise.resolve();
    expect(repository.writes).toHaveLength(1);
    await runtime.persistEndState();

    expect(repository.writes).toHaveLength(1);
    expect(repository.writes[0]?.state).toMatchObject({ status: 'ending', endReason: 'singularity' });
  });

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
