import type { GameStatus } from '../game/domain/GameState';

/** Starts on the durable ending state, including when an ending save is reloaded. */
export function shouldStartEndingPresentation(previousStatus: GameStatus | null, nextStatus: GameStatus): boolean {
  return nextStatus === 'ending' && previousStatus !== 'ending';
}
