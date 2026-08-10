import { describe, expect, it } from 'vitest';
import { createInitialGameState } from './GameState';

describe('createInitialGameState', () => {
  it('creates an empty save state without compatibility metadata', () => {
    expect(createInitialGameState()).toEqual({
      money: 0,
      placedItems: [],
    });
  });
});
