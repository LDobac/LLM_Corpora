import type { GameState } from './GameState';

/**
 * The serializable domain state persisted by a save repository. Slots and
 * player-wide settings are introduced in the following implementation phase.
 */
export type SaveData = GameState;
