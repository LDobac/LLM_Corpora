import { INITIAL_STARTING_CASH } from '../content/InitialGameContent';
import { DEFAULT_PLAYER_SETTINGS, type PlayerSettings } from './PlayerSettings';

export type GameStatus = 'active' | 'bankrupt';

export interface FacilityState {
  readonly id: 'home';
  readonly type: 'home';
}

export interface PersonState {
  readonly id: 'founder';
  readonly role: 'founder';
}

export interface EquipmentState {
  readonly id: 'personal-pc';
  readonly type: 'personal-pc';
  readonly facilityId: 'home';
  readonly sellable: false;
}

export type TutorialStep =
  | 'check-starting-state'
  | 'start-basic-research'
  | 'advance-time'
  | 'unlock-starting-blocks'
  | 'place-model-blocks'
  | 'apply-model'
  | 'check-first-revenue';

export type TutorialState =
  | { readonly status: 'active'; readonly step: TutorialStep }
  | { readonly status: 'skipped' | 'completed' | 'not-shown' };

/**
 * Canonical serializable game state. Subsequent domain slices add their own
 * state here rather than coupling Phaser objects or content definitions to it.
 */
export interface GameState {
  readonly status: GameStatus;
  readonly cash: number;
  readonly facilities: readonly FacilityState[];
  readonly people: readonly PersonState[];
  readonly equipment: readonly EquipmentState[];
  readonly tutorial: TutorialState;
}

export function createInitialGameState(
  playerSettings: PlayerSettings = DEFAULT_PLAYER_SETTINGS,
): GameState {
  return {
    status: 'active',
    cash: INITIAL_STARTING_CASH,
    facilities: [{ id: 'home', type: 'home' }],
    people: [{ id: 'founder', role: 'founder' }],
    equipment: [
      {
        id: 'personal-pc',
        type: 'personal-pc',
        facilityId: 'home',
        sellable: false,
      },
    ],
    tutorial: playerSettings.tutorialCompleted
      ? { status: 'not-shown' }
      : { status: 'active', step: 'check-starting-state' },
  };
}
