import { createFinanceTabTutorialsState, type FinanceTabTutorialsState } from './FinanceTabTutorial';
import { createPromotionTutorialState, type PromotionTutorialState } from './PromotionTutorial';

/** Settings shared by every save slot for the current player. */
export interface PlayerSettings {
  readonly tutorialCompleted: boolean;
  readonly promotionTutorial: PromotionTutorialState;
  readonly financeTabTutorials: FinanceTabTutorialsState;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  tutorialCompleted: false,
  promotionTutorial: createPromotionTutorialState(),
  financeTabTutorials: createFinanceTabTutorialsState(),
};
