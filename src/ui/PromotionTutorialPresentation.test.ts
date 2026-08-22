import { describe, expect, it } from 'vitest';
import {
  createPromotionTutorialPresentation,
  getPromotionTutorialCommandForTabEntry,
} from './PromotionTutorialPresentation';

describe('promotion tutorial presentation', () => {
  it('focuses the active summary before explaining the catalog and start actions', () => {
    expect(createPromotionTutorialPresentation({ status: 'active', step: 'customer-inflow' })).toMatchObject({
      targetKey: 'campaign:active',
      action: 'next',
    });
    expect(createPromotionTutorialPresentation({ status: 'active', step: 'daily-cost' })).toMatchObject({
      targetKey: 'campaign:catalog',
      action: 'next',
    });
    expect(createPromotionTutorialPresentation({ status: 'active', step: 'single-active' })).toMatchObject({
      targetKey: 'campaign:catalog',
      action: 'finish',
    });
  });

  it('does not render before the first entry or after completion', () => {
    expect(createPromotionTutorialPresentation({ status: 'pending' })).toBeNull();
    expect(createPromotionTutorialPresentation({ status: 'completed' })).toBeNull();
  });

  it('starts only when the promotion tab is entered for the first time', () => {
    expect(getPromotionTutorialCommandForTabEntry('overview', { status: 'pending' })).toBeNull();
    expect(getPromotionTutorialCommandForTabEntry('campaign', { status: 'pending' })).toEqual({
      type: 'promotion-tutorial/start',
    });
    expect(getPromotionTutorialCommandForTabEntry('campaign', { status: 'active', step: 'customer-inflow' })).toBeNull();
    expect(getPromotionTutorialCommandForTabEntry('campaign', { status: 'completed' })).toBeNull();
  });
});
