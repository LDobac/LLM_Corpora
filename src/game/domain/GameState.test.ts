import { describe, expect, it } from 'vitest';
import { createInitialGameState } from './GameState';

describe('createInitialGameState', () => {
  it('creates a serializable company with the approved starting resources', () => {
    const state = createInitialGameState();

    expect(state).toEqual({
      status: 'active',
      cash: { current: 1500, history: [] },
      facilities: {
        facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
        inventory: [],
      },
      servers: { installedServers: [] },
      people: [{ id: 'founder', role: 'founder' }],
      equipment: [
        {
          id: 'personal-pc',
          type: 'personal-pc',
          facilityId: 'home',
          sellable: false,
        },
      ],
      tutorial: {
        status: 'active',
        step: 'check-starting-state',
      },
      time: {
        speed: 0,
        elapsedGameHours: 0,
        elapsedGameHourProgressNanoseconds: 0,
      },
    });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});
