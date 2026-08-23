import { describe, expect, it } from 'vitest';
import { createCustomerSocialReviewCatalog, type CustomerSocialReviewCatalog } from './CustomerSocialReviews';

const validCatalog: CustomerSocialReviewCatalog = {
  reviews: {
    answer: {
      id: 'review-answer',
      author: { displayName: '답변 고객', handle: '@answer', appearanceProfileId: 'appearance-answer' },
    },
    conversation: {
      id: 'review-conversation',
      author: { displayName: '대화 고객', handle: '@conversation', appearanceProfileId: 'appearance-conversation' },
    },
    service: {
      id: 'review-service',
      author: { displayName: '서비스 고객', handle: '@service', appearanceProfileId: 'appearance-service' },
    },
  },
  thresholds: {
    quality: { positive: 6, negative: 2 },
    hallucinationRate: { positive: -2, negative: 1 },
    generationSpeed: { positive: 2, negative: 0 },
    contextWindow: { positive: 3, negative: 1 },
    trust: { positive: 70, negative: 40 },
    severeUnprocessedRatio: 0.2,
    congestedServerUsageRatio: 0.8,
  },
  copy: {
    answer: {
      highQualityAccurate: 'answer-high-accurate',
      lowQualityHallucinating: 'answer-low-hallucinating',
      hallucinationConcern: 'answer-hallucination',
      lowQuality: 'answer-low',
      highQuality: 'answer-high',
      accurate: 'answer-accurate',
      neutral: 'answer-neutral',
    },
    conversation: {
      fastLongContext: 'conversation-fast-long',
      slowShortContext: 'conversation-slow-short',
      slow: 'conversation-slow',
      shortContext: 'conversation-short',
      fast: 'conversation-fast',
      longContext: 'conversation-long',
      neutral: 'conversation-neutral',
    },
    service: {
      overloaded: 'service-overloaded',
      congested: 'service-congested',
      trusted: 'service-trusted',
      untrusted: 'service-untrusted',
      neutral: 'service-neutral',
    },
  },
};

describe('customer social review catalog', () => {
  it('accepts and deeply freezes validated authors, thresholds, and player-facing copy', () => {
    const catalog = createCustomerSocialReviewCatalog(validCatalog);

    expect(catalog).toEqual(validCatalog);
    expect(Object.isFrozen(catalog)).toBe(true);
    expect(Object.isFrozen(catalog.reviews.answer.author)).toBe(true);
    expect(Object.isFrozen(catalog.thresholds.quality)).toBe(true);
    expect(Object.isFrozen(catalog.copy.service)).toBe(true);
  });

  it('rejects duplicate post ids, malformed authors, invalid threshold order, and missing copy', () => {
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      reviews: {
        ...validCatalog.reviews,
        conversation: { ...validCatalog.reviews.conversation, id: validCatalog.reviews.answer.id },
      },
    })).toThrow('Duplicate customer social review id');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      reviews: {
        ...validCatalog.reviews,
        answer: { ...validCatalog.reviews.answer, author: { ...validCatalog.reviews.answer.author, handle: 'answer' } },
      },
    })).toThrow('Invalid customer social review author');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      thresholds: { ...validCatalog.thresholds, quality: { positive: 1, negative: 2 } },
    })).toThrow('Invalid customer social review thresholds');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      copy: { ...validCatalog.copy, service: { ...validCatalog.copy.service, neutral: '' } },
    })).toThrow('Invalid customer social review copy');
  });
});
