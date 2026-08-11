import { describe, expect, it } from 'vitest';
import { createInitialGameState } from './GameState';

describe('createInitialGameState', () => {
  it('creates a serializable active domain state without Phaser objects', () => {
    const state = createInitialGameState();

    expect(state).toEqual({ status: 'active' });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});
