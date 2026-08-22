export type PromotionTutorialStep = 'customer-inflow' | 'daily-cost' | 'single-active';

export type PromotionTutorialState =
  | { readonly status: 'pending' }
  | { readonly status: 'active'; readonly step: PromotionTutorialStep }
  | { readonly status: 'completed' };

const PROMOTION_TUTORIAL_STEPS: readonly PromotionTutorialStep[] = [
  'customer-inflow',
  'daily-cost',
  'single-active',
];

export function createPromotionTutorialState(): PromotionTutorialState {
  return { status: 'pending' };
}

export function startPromotionTutorial(state: PromotionTutorialState): PromotionTutorialState {
  return state.status === 'pending'
    ? { status: 'active', step: PROMOTION_TUTORIAL_STEPS[0]! }
    : state;
}

export function advancePromotionTutorial(state: PromotionTutorialState): PromotionTutorialState {
  if (state.status !== 'active') return state;
  const nextStep = PROMOTION_TUTORIAL_STEPS[PROMOTION_TUTORIAL_STEPS.indexOf(state.step) + 1];
  return nextStep === undefined ? { status: 'completed' } : { status: 'active', step: nextStep };
}

export function completePromotionTutorial(state: PromotionTutorialState): PromotionTutorialState {
  return state.status === 'completed' ? state : { status: 'completed' };
}
