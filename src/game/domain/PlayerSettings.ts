/** Settings shared by every save slot for the current player. */
export interface PlayerSettings {
  readonly tutorialCompleted: boolean;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  tutorialCompleted: false,
};
