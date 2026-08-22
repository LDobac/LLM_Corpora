import { GAME_TEXT } from '../game/content/GameText';
import type { PromotionTutorialState, PromotionTutorialStep } from '../game/domain/PromotionTutorial';
import type { ManagementTab } from './OverlayUiPresentation';

export type PromotionTutorialTargetKey = 'campaign:active' | 'campaign:catalog';

export interface PromotionTutorialPresentation {
  readonly step: PromotionTutorialStep;
  readonly title: string;
  readonly instruction: string;
  readonly targetKey: PromotionTutorialTargetKey;
  readonly action: 'next' | 'finish';
}

export function createPromotionTutorialPresentation(
  state: PromotionTutorialState,
): PromotionTutorialPresentation | null {
  if (state.status !== 'active') return null;
  const copy = GAME_TEXT.promotionTutorial.steps[state.step];
  return {
    step: state.step,
    ...copy,
    targetKey: state.step === 'customer-inflow' ? 'campaign:active' : 'campaign:catalog',
    action: state.step === 'single-active' ? 'finish' : 'next',
  };
}

export function getPromotionTutorialCommandForTabEntry(
  tab: ManagementTab,
  state: PromotionTutorialState,
): { readonly type: 'promotion-tutorial/start' } | null {
  return tab === 'campaign' && state.status === 'pending'
    ? { type: 'promotion-tutorial/start' }
    : null;
}
