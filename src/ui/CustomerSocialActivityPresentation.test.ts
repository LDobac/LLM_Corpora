import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_SOCIAL_ACTIVITY_ANIMATION,
  createCustomerSocialActivityFeedback,
  createCustomerSocialActivitySnapshot,
  getCustomerSocialActivitySwayEndX,
} from './CustomerSocialActivityPresentation';

const launcher = { x: 1140, y: 676, width: 240, height: 48 };

describe('customer social activity presentation', () => {
  it('owns activity-entry scale and duration outside the coordinating scene', () => {
    expect(CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.entry).toEqual({
      startScale: 0.76,
      durationMs: 160,
      ease: 'Back.easeOut',
    });
  });

  it('does not animate the initial customer snapshot', () => {
    const current = createCustomerSocialActivitySnapshot({
      customerCount: 10,
      demandRequestsPerDay: 12,
      trust: 50,
    });

    expect(createCustomerSocialActivityFeedback(null, current, launcher)).toEqual([]);
  });

  it('creates signed customer, demand, and trust feedback from fixed bar slots', () => {
    const previous = createCustomerSocialActivitySnapshot({
      customerCount: 10,
      demandRequestsPerDay: 12,
      trust: 50,
    });
    const current = createCustomerSocialActivitySnapshot({
      customerCount: 12,
      demandRequestsPerDay: 10,
      trust: 50.2,
    });

    expect(createCustomerSocialActivityFeedback(previous, current, launcher)).toEqual([
      expect.objectContaining({ kind: 'customers', direction: 'increase', sign: '+', x: 1080 }),
      expect.objectContaining({ kind: 'demand', direction: 'decrease', sign: '−', x: 1140 }),
      expect.objectContaining({ kind: 'trust', direction: 'increase', sign: '+', x: 1200 }),
    ]);
  });

  it('rises exactly 20 pixels while fading out', () => {
    const previous = createCustomerSocialActivitySnapshot({ customerCount: 1, demandRequestsPerDay: 0, trust: 50 });
    const current = createCustomerSocialActivitySnapshot({ customerCount: 2, demandRequestsPerDay: 0, trust: 50 });
    const [feedback] = createCustomerSocialActivityFeedback(previous, current, launcher);

    expect(feedback.endY).toBe(feedback.startY - 20);
    expect(feedback.startAlpha).toBe(1);
    expect(feedback.endAlpha).toBe(0);
    expect(getCustomerSocialActivitySwayEndX(feedback.x, 0)).toBe(feedback.x - 3);
    expect(getCustomerSocialActivitySwayEndX(feedback.x, 0.999)).toBe(feedback.x + 3);
    expect(feedback.durationMs).toBe(CUSTOMER_SOCIAL_ACTIVITY_ANIMATION.durationMs);
  });

  it('ignores changes smaller than the values shown by the customer UI', () => {
    const previous = createCustomerSocialActivitySnapshot({
      customerCount: 10.2,
      demandRequestsPerDay: 12.04,
      trust: 50.04,
    });
    const current = createCustomerSocialActivitySnapshot({
      customerCount: 10.9,
      demandRequestsPerDay: 12.049,
      trust: 50.049,
    });

    expect(createCustomerSocialActivityFeedback(previous, current, launcher)).toEqual([]);
  });
});
