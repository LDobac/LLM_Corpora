export type GameStatus = 'active' | 'bankrupt';

/**
 * Canonical serializable game state. Subsequent domain slices add their own
 * state here rather than coupling Phaser objects or content definitions to it.
 */
export interface GameState {
  readonly status: GameStatus;
}

export function createInitialGameState(): GameState {
  return {
    status: 'active',
  };
}
