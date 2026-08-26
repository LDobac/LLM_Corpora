import { createFinanceTabTutorialsState, type FinanceTabTutorialsState } from './FinanceTabTutorial';
import { createPromotionTutorialState, type PromotionTutorialState } from './PromotionTutorial';

/** Settings shared by every save slot for the current player. */
export interface PlayerSettings {
  /** Player-wide master volume normalized to the inclusive range 0..1. */
  readonly soundVolume: number;
  readonly tutorialCompleted: boolean;
  readonly promotionTutorial: PromotionTutorialState;
  readonly financeTabTutorials: FinanceTabTutorialsState;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  soundVolume: 1,
  tutorialCompleted: false,
  promotionTutorial: createPromotionTutorialState(),
  financeTabTutorials: createFinanceTabTutorialsState(),
};

export function setPlayerSoundVolume(
  settings: PlayerSettings,
  soundVolume: number,
): PlayerSettings {
  if (!Number.isFinite(soundVolume) || soundVolume < 0 || soundVolume > 1) {
    throw new Error('Sound volume must be a finite number between 0 and 1.');
  }
  return soundVolume === settings.soundVolume ? settings : { ...settings, soundVolume };
}
