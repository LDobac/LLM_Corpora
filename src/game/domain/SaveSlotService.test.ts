import { describe, expect, it } from 'vitest';
import { createInitialGameState } from './GameState';
import { createCashState } from './Cash';
import { createNewGameInSlot, deleteGameFromSlot, listSaveSlots, loadGameFromSlot } from './SaveSlotService';
import { createFixedDomainDependencies } from '../testing/builders';
import { InMemorySaveRepository } from '../testing/InMemorySaveRepository';
import { DEFAULT_PLAYER_SETTINGS } from './PlayerSettings';

const dependencies = createFixedDomainDependencies({ now: 1000 });

describe('save slots', () => {
  it('creates and restores three independent games', async () => {
    const repository = new InMemorySaveRepository();

    await createNewGameInSlot(repository, 'slot-1', dependencies);
    await createNewGameInSlot(repository, 'slot-2', dependencies);
    await createNewGameInSlot(repository, 'slot-3', dependencies);
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(900) }, 1100);
    await repository.saveSlot(
      'slot-2',
      { ...createInitialGameState(), cash: createCashState(1200), tutorial: { status: 'skipped' } },
      1200,
    );
    await repository.saveSlot(
      'slot-3',
      { ...createInitialGameState(), cash: createCashState(400), status: 'bankrupt' },
      1300,
    );

    expect(await listSaveSlots(repository)).toEqual([
      { id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 1100 },
      { id: 'slot-2', status: 'active', currentDay: 1, lastSavedAt: 1200 },
      { id: 'slot-3', status: 'bankrupt', currentDay: 1, lastSavedAt: 1300 },
    ]);
    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual({
      ok: true,
      state: expect.objectContaining({ cash: { current: 900, history: [] } }),
      lastSavedAt: 1100,
    });
    expect(await loadGameFromSlot(repository, 'slot-2')).toEqual({
      ok: true,
      state: expect.objectContaining({
        cash: { current: 1200, history: [] },
        tutorial: { status: 'skipped' },
      }),
      lastSavedAt: 1200,
    });
    expect(await repository.loadSlot('slot-3')).toEqual({
      state: expect.objectContaining({ cash: { current: 400, history: [] }, status: 'bankrupt' }),
      lastSavedAt: 1300,
    });
  });

  it('rejects a fourth slot and a request to overwrite an occupied slot', async () => {
    const repository = new InMemorySaveRepository();

    await createNewGameInSlot(repository, 'slot-1', dependencies);

    await expect(
      createNewGameInSlot(repository, 'slot-4' as never, dependencies),
    ).rejects.toThrow('Unknown save slot');
    expect(await createNewGameInSlot(repository, 'slot-1', dependencies)).toEqual({
      ok: false,
      reason: 'slot-occupied',
    });
  });

  it('deletes exactly one occupied slot and reports an already empty slot without touching the others', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(900) }, 1000);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), status: 'completed', endReason: 'singularity' }, 1100);
    await repository.saveSlot('slot-3', { ...createInitialGameState(), status: 'bankrupt', endReason: 'bankruptcy' }, 1200);

    expect(await deleteGameFromSlot(repository, 'slot-2')).toEqual({ ok: true });
    expect(await deleteGameFromSlot(repository, 'slot-2')).toEqual({ ok: false, reason: 'slot-empty' });
    expect(await listSaveSlots(repository)).toEqual([
      { id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 1000 },
      { id: 'slot-2', status: 'empty' },
      { id: 'slot-3', status: 'bankrupt', currentDay: 1, lastSavedAt: 1200 },
    ]);
  });

  it('does not load a bankrupt game', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot(
      'slot-1',
      { ...createInitialGameState(), status: 'bankrupt' },
      1000,
    );

    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual({
      ok: false,
      reason: 'game-over',
    });
  });

  it('reloads a pending bankruptcy so the player can make the recovery decision', async () => {
    const pending = {
      ...createInitialGameState(),
      status: 'bankruptcy-pending' as const,
      economy: {
        ...createInitialGameState().economy,
        bankruptcy: {
          reason: 'monthly-upkeep' as const,
          date: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const },
          amountDue: 2_500,
        },
      },
    };
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', pending, 1000);

    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual({
      ok: true,
      state: pending,
      lastSavedAt: 1000,
    });
  });

  it('reloads an ending only for its presentation flow but never resumes completed or bankrupt slots', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), status: 'ending', endReason: 'singularity' }, 1000);
    await repository.saveSlot('slot-2', { ...createInitialGameState(), status: 'completed', endReason: 'singularity' }, 1100);
    await repository.saveSlot('slot-3', { ...createInitialGameState(), status: 'bankrupt', endReason: 'bankruptcy' }, 1200);

    expect(await listSaveSlots(repository)).toEqual([
      { id: 'slot-1', status: 'ending', currentDay: 1, lastSavedAt: 1000 },
      { id: 'slot-2', status: 'completed', currentDay: 1, lastSavedAt: 1100 },
      { id: 'slot-3', status: 'bankrupt', currentDay: 1, lastSavedAt: 1200 },
    ]);
    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual({
      ok: true,
      state: expect.objectContaining({ status: 'ending', endReason: 'singularity' }),
      lastSavedAt: 1000,
    });
    expect(await loadGameFromSlot(repository, 'slot-2')).toEqual({ ok: false, reason: 'game-over' });
    expect(await loadGameFromSlot(repository, 'slot-3')).toEqual({ ok: false, reason: 'game-over' });
  });

  it('reports the current one-based game day for occupied slots', async () => {
    const repository = new InMemorySaveRepository();
    await repository.saveSlot('slot-1', createInitialGameState(), 1000);
    await repository.saveSlot('slot-2', {
      ...createInitialGameState(),
      time: { ...createInitialGameState().time, elapsedGameHours: 47 },
    }, 1100);
    await repository.saveSlot('slot-3', {
      ...createInitialGameState(),
      time: { ...createInitialGameState().time, elapsedGameHours: 48 },
    }, 1200);

    expect(await listSaveSlots(repository)).toEqual([
      { id: 'slot-1', status: 'active', currentDay: 1, lastSavedAt: 1000 },
      { id: 'slot-2', status: 'active', currentDay: 2, lastSavedAt: 1100 },
      { id: 'slot-3', status: 'active', currentDay: 3, lastSavedAt: 1200 },
    ]);
  });

  it('uses the injected random source for new-slot recruitment candidates', async () => {
    const repository = new InMemorySaveRepository();
    const result = await createNewGameInSlot(
      repository,
      'slot-1',
      createFixedDomainDependencies({ now: 1000, randomValues: [0.999] }),
    );

    expect(result).toEqual(expect.objectContaining({
      ok: true,
      state: expect.objectContaining({ workforce: expect.objectContaining({ recruitment: expect.objectContaining({ candidates: expect.arrayContaining([expect.objectContaining({ rank: 5 })]) }) }) }),
    }));
  });
});

describe('player-wide tutorial settings', () => {
  it('assigns the tutorial only to the first created game and consumes the player-wide flag immediately', async () => {
    const repository = new InMemorySaveRepository();

    const first = await createNewGameInSlot(repository, 'slot-1', dependencies);
    const second = await createNewGameInSlot(repository, 'slot-2', dependencies);

    expect(first).toEqual({ ok: true, state: expect.objectContaining({ tutorial: { status: 'pending' } }) });
    expect(second).toEqual({ ok: true, state: expect.objectContaining({ tutorial: { status: 'not-shown' } }) });
    expect(await repository.loadPlayerSettings()).toEqual({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true });
    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual(expect.objectContaining({
      ok: true,
      state: expect.objectContaining({ tutorial: { status: 'pending' } }),
    }));
  });

  it('preserves concurrent player-wide audio volume changes when consuming the first-game tutorial flag', async () => {
    class VolumeChangeDuringSlotSaveRepository extends InMemorySaveRepository {
      override async saveSlot(
        slotId: 'slot-1' | 'slot-2' | 'slot-3',
        data: Parameters<InMemorySaveRepository['saveSlot']>[1],
        lastSavedAt: number,
      ): Promise<void> {
        await super.saveSlot(slotId, data, lastSavedAt);
        await this.savePlayerSettings({
          ...await this.loadPlayerSettings(),
          masterVolume: 0.37,
          bgmVolume: 0.47,
          sfxVolume: 0.57,
        });
      }
    }
    const repository = new VolumeChangeDuringSlotSaveRepository();

    await createNewGameInSlot(repository, 'slot-1', dependencies);

    await expect(repository.loadPlayerSettings()).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      tutorialCompleted: true,
      masterVolume: 0.37,
      bgmVolume: 0.47,
      sfxVolume: 0.57,
    });
  });

  it('keeps tutorial completion outside the save slot and suppresses a new tutorial', async () => {
    const repository = new InMemorySaveRepository();
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true });

    const result = await createNewGameInSlot(repository, 'slot-1', dependencies);

    expect(result).toEqual({
      ok: true,
      state: expect.objectContaining({
        tutorial: { status: 'not-shown' },
      }),
    });
    expect(await repository.loadPlayerSettings()).toEqual({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true });
    expect(await repository.loadSlot('slot-1')).not.toHaveProperty('playerSettings');
  });

  it('preserves a skipped tutorial in its game independently of the consumed global setting', async () => {
    const repository = new InMemorySaveRepository();
    await repository.savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true });
    await repository.saveSlot(
      'slot-1',
      { ...createInitialGameState(), tutorial: { status: 'skipped' } },
      1000,
    );

    expect(await loadGameFromSlot(repository, 'slot-1')).toEqual({
      ok: true,
      state: expect.objectContaining({ tutorial: { status: 'skipped' } }),
      lastSavedAt: 1000,
    });
    expect(await repository.loadPlayerSettings()).toEqual({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true });
  });
});
