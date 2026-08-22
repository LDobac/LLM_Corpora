import { describe, expect, it } from 'vitest';
import {
  advancePromotionTutorial,
  completePromotionTutorial,
  createPromotionTutorialState,
  startPromotionTutorial,
} from './PromotionTutorial';

describe('promotion tutorial', () => {
  it('starts only on the first promotion-tab entry and advances through every explanation', () => {
    const pending = createPromotionTutorialState();

    const started = startPromotionTutorial(pending);
    expect(started).toEqual({ status: 'active', step: 'customer-inflow' });
    expect(startPromotionTutorial(started)).toBe(started);

    const cost = advancePromotionTutorial(started);
    expect(cost).toEqual({ status: 'active', step: 'daily-cost' });
    const limits = advancePromotionTutorial(cost);
    expect(limits).toEqual({ status: 'active', step: 'single-active' });
    expect(advancePromotionTutorial(limits)).toEqual({ status: 'completed' });
  });

  it('can be completed early and never starts again', () => {
    const completed = completePromotionTutorial(startPromotionTutorial(createPromotionTutorialState()));

    expect(completed).toEqual({ status: 'completed' });
    expect(startPromotionTutorial(completed)).toBe(completed);
  });
});
