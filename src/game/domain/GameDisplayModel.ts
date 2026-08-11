import type { GameState, GameStatus } from './GameState';

/** The UI receives this projection and never the mutable domain state. */
export interface GameDisplayModel {
  readonly status: GameStatus;
}

export function toGameDisplayModel(state: GameState): GameDisplayModel {
  return { status: state.status };
}
