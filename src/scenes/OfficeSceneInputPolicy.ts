import type { GameStatus } from '../game/domain/GameState';

/** World interaction resumes only for a playable company after the entry fade. */
export function shouldEnableOfficeInputAfterEntry(status: GameStatus): boolean {
  return status === 'active';
}
