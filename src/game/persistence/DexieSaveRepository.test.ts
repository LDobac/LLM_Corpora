import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { createInitialGameState } from '../domain/GameState';
import { createCashState } from '../domain/Cash';
import { DexieSaveRepository, SAVE_DATABASE_NAME } from './DexieSaveRepository';

afterEach(async () => {
  await Dexie.delete(SAVE_DATABASE_NAME);
});

describe('DexieSaveRepository', () => {
  it('persists slots independently from player-wide settings', async () => {
    const repository = new DexieSaveRepository();
    await repository.saveSlot('slot-1', { ...createInitialGameState(), cash: createCashState(700) }, 1000);
    await repository.saveSlot('slot-2', createInitialGameState(), 2000);
    await repository.savePlayerSettings({ tutorialCompleted: true });

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: { cash: { current: 700 } },
      lastSavedAt: 1000,
    });
    expect(await repository.loadSlot('slot-2')).toMatchObject({
      state: { cash: { current: 1500 } },
      lastSavedAt: 2000,
    });
    expect(await repository.loadPlayerSettings()).toEqual({ tutorialCompleted: true });
  });

  it('round-trips independently placed equipment for every facility', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      facilities: {
        facilities: [
          {
            id: 'home',
            definitionId: 'home',
            placedItems: [
              { itemId: 'rack-home', definitionId: 'server-rack', origin: { x: 0, y: 0 } },
            ],
          },
          {
            id: 'office-1',
            definitionId: 'office',
            placedItems: [
              { itemId: 'rack-office', definitionId: 'server-rack', origin: { x: 1, y: 1 } },
            ],
          },
        ],
        inventory: [{ id: 'rack-inventory', definitionId: 'server-rack' }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({
      state: {
        facilities: state.facilities,
      },
    });
  });

  it('round-trips installed server identifiers independently from facility projections', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      servers: {
        installedServers: [{ serverItemId: 'server-1', definitionId: 'beginner-server', rackItemId: 'rack-home' }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { servers: state.servers } });
  });

  it('round-trips individual researcher pay and seat assignment', async () => {
    const repository = new DexieSaveRepository();
    const state = {
      ...createInitialGameState(),
      workforce: {
        ...createInitialGameState().workforce,
        researchers: [{ id: 'researcher-1', rank: 2 as const, researchPower: 2, monthlySalary: 500, assignment: { seatItemId: 'seat-1' } }],
      },
    };

    await repository.saveSlot('slot-1', state, 1000);

    expect(await repository.loadSlot('slot-1')).toMatchObject({ state: { workforce: state.workforce } });
  });
});
