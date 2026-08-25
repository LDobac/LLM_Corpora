import { describe, expect, it } from 'vitest';
import {
  advanceCustomerSocialReviews,
  createCustomerSocialReviewCatalog,
  createCustomerSocialReviewState,
  type CustomerSocialReviewCatalog,
  type CustomerSocialReviewGenerationInput,
} from './CustomerSocialReviews';

const validCatalog: CustomerSocialReviewCatalog = {
  historyLimit: 6,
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
  it('accepts and deeply freezes a positive history limit, authors, thresholds, and player-facing copy', () => {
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
      historyLimit: 0,
    })).toThrow('Invalid customer social review history limit');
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

const reviewInput: CustomerSocialReviewGenerationInput = {
  postedAt: { year: 2026, month: 1, day: 3, weekday: 'saturday', hour: 1 },
  serviceModelPerformance: {
    quality: 6,
    hallucinationRate: -2,
    generationSpeed: 2,
    contextWindow: 3,
  },
  customers: {
    customerCount: 10,
    demandRequestsPerDay: 10,
    unprocessedRequestsPerDay: 0,
    trust: 75,
    overloadStage: 'normal',
  },
  customerServerDemandPerDay: 8,
  availableServerCapacityPerDay: 20,
};

describe('customer social review history', () => {
  it('starts as an empty serializable occurrence stream', () => {
    const state = createCustomerSocialReviewState();

    expect(state).toEqual({ nextOccurrenceSequence: 0, history: [] });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('appends answer, conversation, and service occurrences with immutable time, author, and copy snapshots', () => {
    const result = advanceCustomerSocialReviews(
      createCustomerSocialReviewState(),
      validCatalog,
      reviewInput,
    );

    expect(result.nextOccurrenceSequence).toBe(3);
    expect(result.history).toEqual([
      {
        occurrenceId: 'customer-social-review-1',
        sequence: 0,
        definitionId: 'review-answer',
        kind: 'answer',
        postedAt: reviewInput.postedAt,
        socialPost: {
          ...validCatalog.reviews.answer.author,
          body: validCatalog.copy.answer.highQualityAccurate,
        },
      },
      {
        occurrenceId: 'customer-social-review-2',
        sequence: 1,
        definitionId: 'review-conversation',
        kind: 'conversation',
        postedAt: reviewInput.postedAt,
        socialPost: {
          ...validCatalog.reviews.conversation.author,
          body: validCatalog.copy.conversation.fastLongContext,
        },
      },
      {
        occurrenceId: 'customer-social-review-3',
        sequence: 2,
        definitionId: 'review-service',
        kind: 'service',
        postedAt: reviewInput.postedAt,
        socialPost: {
          ...validCatalog.reviews.service.author,
          body: validCatalog.copy.service.trusted,
        },
      },
    ]);
    expect(result.history[0]?.postedAt).not.toBe(reviewInput.postedAt);
    expect(result.history[0]?.socialPost).not.toBe(validCatalog.reviews.answer.author);

    const changedCatalog = createCustomerSocialReviewCatalog({
      ...validCatalog,
      reviews: {
        ...validCatalog.reviews,
        answer: {
          ...validCatalog.reviews.answer,
          author: { ...validCatalog.reviews.answer.author, displayName: '변경된 작성자' },
        },
      },
      copy: {
        ...validCatalog.copy,
        answer: { ...validCatalog.copy.answer, highQualityAccurate: '변경된 문구' },
      },
    });
    expect(changedCatalog.reviews.answer.author.displayName).toBe('변경된 작성자');
    expect(result.history[0]?.socialPost).toEqual({
      ...validCatalog.reviews.answer.author,
      body: validCatalog.copy.answer.highQualityAccurate,
    });
  });

  it('caps oldest occurrences while keeping sequences and ids monotonic', () => {
    let state = createCustomerSocialReviewState();
    state = advanceCustomerSocialReviews(state, validCatalog, reviewInput);
    state = advanceCustomerSocialReviews(state, validCatalog, {
      ...reviewInput,
      postedAt: { ...reviewInput.postedAt, hour: 2 },
    });
    state = advanceCustomerSocialReviews(state, validCatalog, {
      ...reviewInput,
      postedAt: { ...reviewInput.postedAt, hour: 3 },
    });

    expect(state.nextOccurrenceSequence).toBe(9);
    expect(state.history.map(({ occurrenceId, sequence }) => ({ occurrenceId, sequence }))).toEqual([
      { occurrenceId: 'customer-social-review-4', sequence: 3 },
      { occurrenceId: 'customer-social-review-5', sequence: 4 },
      { occurrenceId: 'customer-social-review-6', sequence: 5 },
      { occurrenceId: 'customer-social-review-7', sequence: 6 },
      { occurrenceId: 'customer-social-review-8', sequence: 7 },
      { occurrenceId: 'customer-social-review-9', sequence: 8 },
    ]);
  });

  it('does not publish without a service model or a positive customer count', () => {
    const initial = createCustomerSocialReviewState();

    expect(advanceCustomerSocialReviews(initial, validCatalog, {
      ...reviewInput,
      serviceModelPerformance: null,
    })).toBe(initial);
    expect(advanceCustomerSocialReviews(initial, validCatalog, {
      ...reviewInput,
      customers: { ...reviewInput.customers, customerCount: 0 },
    })).toBe(initial);
  });
});
