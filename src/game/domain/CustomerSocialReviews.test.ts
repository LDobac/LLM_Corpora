import { describe, expect, it } from 'vitest';
import {
  advanceCustomerSocialReviews,
  createCustomerSocialReviewCatalog,
  createCustomerSocialReviewState,
  type CustomerSocialReviewCatalog,
  type CustomerSocialReviewGenerationInput,
  type CustomerSocialReviewState,
} from './CustomerSocialReviews';

function variants(base: string): readonly string[] {
  return [`${base}-0`, `${base}-1`, `${base}-2`];
}

const validCatalog: CustomerSocialReviewCatalog = {
  historyLimit: 6,
  reviews: {
    answer: { id: 'review-answer' },
    conversation: { id: 'review-conversation' },
    service: { id: 'review-service' },
  },
  personas: [
    { id: 'persona-1', displayName: '민서', handle: '@minseo', appearanceProfileId: 'appearance-1' },
    { id: 'persona-2', displayName: '지훈', handle: '@jihoon', appearanceProfileId: 'appearance-2' },
    { id: 'persona-3', displayName: '하윤', handle: '@hayoon', appearanceProfileId: 'appearance-3' },
  ],
  postingHoursByWeekday: {
    sunday: [4],
    monday: [9, 18],
    tuesday: [11],
    wednesday: [8, 20],
    thursday: [14],
    friday: [10, 22],
    saturday: [1, 13],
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
      highQualityAccurate: variants('answer-high-accurate'),
      lowQualityHallucinating: variants('answer-low-hallucinating'),
      hallucinationConcern: variants('answer-hallucination'),
      lowQuality: variants('answer-low'),
      highQuality: variants('answer-high'),
      accurate: variants('answer-accurate'),
      neutral: variants('answer-neutral'),
    },
    conversation: {
      fastLongContext: variants('conversation-fast-long'),
      slowShortContext: variants('conversation-slow-short'),
      slow: variants('conversation-slow'),
      shortContext: variants('conversation-short'),
      fast: variants('conversation-fast'),
      longContext: variants('conversation-long'),
      neutral: variants('conversation-neutral'),
    },
    service: {
      overloaded: variants('service-overloaded'),
      congested: variants('service-congested'),
      trusted: variants('service-trusted'),
      untrusted: variants('service-untrusted'),
      neutral: variants('service-neutral'),
    },
  },
};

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

function publishRepeatedly(
  count: number,
  catalog: CustomerSocialReviewCatalog = validCatalog,
): CustomerSocialReviewState {
  let state = createCustomerSocialReviewState();
  for (let index = 0; index < count; index += 1) {
    state = advanceCustomerSocialReviews(state, catalog, reviewInput);
  }
  return state;
}

describe('customer social review catalog', () => {
  it('deeply copies and freezes stable review ids, personas, schedules, thresholds, and copy', () => {
    const mutablePersonas = validCatalog.personas.map((persona) => ({ ...persona }));
    const mutableSaturdayHours = [1, 13];
    const catalog = createCustomerSocialReviewCatalog({
      ...validCatalog,
      personas: mutablePersonas,
      postingHoursByWeekday: {
        ...validCatalog.postingHoursByWeekday,
        saturday: mutableSaturdayHours,
      },
    });

    mutablePersonas[0]!.displayName = '외부 변경';
    mutableSaturdayHours[0] = 7;

    expect(catalog.reviews.answer).toEqual({ id: 'review-answer' });
    expect(catalog.personas[0]?.displayName).toBe('민서');
    expect(catalog.postingHoursByWeekday.saturday).toEqual([1, 13]);
    expect(Object.isFrozen(catalog)).toBe(true);
    expect(Object.isFrozen(catalog.reviews.answer)).toBe(true);
    expect(Object.isFrozen(catalog.personas)).toBe(true);
    expect(Object.isFrozen(catalog.personas[0])).toBe(true);
    expect(Object.isFrozen(catalog.postingHoursByWeekday)).toBe(true);
    expect(Object.isFrozen(catalog.postingHoursByWeekday.saturday)).toBe(true);
    expect(Object.isFrozen(catalog.thresholds.quality)).toBe(true);
    expect(Object.isFrozen(catalog.copy.answer.highQualityAccurate)).toBe(true);
  });

  it('requires at least three valid personas with unique ids, names, and handles', () => {
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      personas: validCatalog.personas.slice(0, 2),
    })).toThrow('at least three customer social review personas');

    for (const [field, value] of [
      ['id', validCatalog.personas[0]!.id],
      ['displayName', validCatalog.personas[0]!.displayName],
      ['handle', validCatalog.personas[0]!.handle],
    ] as const) {
      expect(() => createCustomerSocialReviewCatalog({
        ...validCatalog,
        personas: validCatalog.personas.map((persona, index) => index === 1
          ? { ...persona, [field]: value }
          : persona),
      })).toThrow(`Duplicate customer social review persona ${field}`);
    }

    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      personas: validCatalog.personas.map((persona, index) => index === 0
        ? { ...persona, handle: 'minseo' }
        : persona),
    })).toThrow('Invalid customer social review persona');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      personas: validCatalog.personas.map((persona, index) => index === 0
        ? { ...persona, appearanceProfileId: '  ' }
        : persona),
    })).toThrow('Invalid customer social review persona');
  });

  it('requires all seven weekdays to contain one or two unique whole posting hours', () => {
    const { sunday: _sunday, ...missingSunday } = validCatalog.postingHoursByWeekday;
    const invalidHours = [[], [1, 2, 3], [1, 1], [-1], [24], [1.5]];

    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      postingHoursByWeekday: missingSunday as CustomerSocialReviewCatalog['postingHoursByWeekday'],
    })).toThrow('Invalid customer social review posting hours');
    for (const hours of invalidHours) {
      expect(() => createCustomerSocialReviewCatalog({
        ...validCatalog,
        postingHoursByWeekday: { ...validCatalog.postingHoursByWeekday, monday: hours },
      })).toThrow('Invalid customer social review posting hours');
    }
  });

  it('rejects malformed ids and thresholds but permits a one-item copy pool', () => {
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      reviews: {
        ...validCatalog.reviews,
        conversation: { id: validCatalog.reviews.answer.id },
      },
    })).toThrow('Duplicate customer social review id');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      thresholds: { ...validCatalog.thresholds, quality: { positive: 1, negative: 2 } },
    })).toThrow('Invalid customer social review thresholds');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      copy: { ...validCatalog.copy, service: { ...validCatalog.copy.service, neutral: [] } },
    })).toThrow('Invalid customer social review copy');
    expect(() => createCustomerSocialReviewCatalog({
      ...validCatalog,
      copy: { ...validCatalog.copy, service: { ...validCatalog.copy.service, neutral: ['same', ' same '] } },
    })).toThrow('Invalid customer social review copy');

    expect(createCustomerSocialReviewCatalog({
      ...validCatalog,
      copy: { ...validCatalog.copy, service: { ...validCatalog.copy.service, neutral: ['single'] } },
    }).copy.service.neutral).toEqual(['single']);
  });
});

describe('customer social review history', () => {
  it('starts as an empty serializable occurrence stream', () => {
    const state = createCustomerSocialReviewState();

    expect(state).toEqual({ nextOccurrenceSequence: 0, history: [] });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('publishes nothing outside the weekday slots and exactly one occurrence in a slot', () => {
    const initial = createCustomerSocialReviewState();

    expect(advanceCustomerSocialReviews(initial, validCatalog, {
      ...reviewInput,
      postedAt: { ...reviewInput.postedAt, hour: 2 },
    })).toBe(initial);

    const result = advanceCustomerSocialReviews(initial, validCatalog, reviewInput);
    expect(result.nextOccurrenceSequence).toBe(1);
    expect(result.history).toHaveLength(1);
    expect(result.history[0]).toEqual({
      occurrenceId: 'customer-social-review-1',
      sequence: 0,
      definitionId: 'review-answer',
      kind: 'answer',
      postedAt: reviewInput.postedAt,
      socialPost: {
        displayName: '민서',
        handle: '@minseo',
        appearanceProfileId: 'appearance-1',
        body: validCatalog.copy.answer.highQualityAccurate[0],
      },
    });
    expect(result.history[0]?.postedAt).not.toBe(reviewInput.postedAt);
    expect(result.history[0]?.socialPost).not.toBe(validCatalog.personas[0]);
  });

  it('uses the schedule belonging to the current weekday', () => {
    const initial = createCustomerSocialReviewState();
    const sundayInput = {
      ...reviewInput,
      postedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday', hour: 4 } as const,
    };

    expect(advanceCustomerSocialReviews(initial, validCatalog, sundayInput).history).toHaveLength(1);
    expect(advanceCustomerSocialReviews(initial, validCatalog, {
      ...sundayInput,
      postedAt: { ...sundayInput.postedAt, hour: 1 },
    })).toBe(initial);
  });

  it('rotates kinds and each kind copy independently while rotating persona permutation offsets', () => {
    const state = publishRepeatedly(10, { ...validCatalog, historyLimit: 20 });

    expect(state.history.map(({ kind }) => kind)).toEqual([
      'answer', 'conversation', 'service',
      'answer', 'conversation', 'service',
      'answer', 'conversation', 'service',
      'answer',
    ]);
    expect(state.history.filter(({ kind }) => kind === 'answer').map(({ socialPost }) => socialPost.body)).toEqual([
      'answer-high-accurate-0', 'answer-high-accurate-1', 'answer-high-accurate-2', 'answer-high-accurate-0',
    ]);
    expect(state.history.filter(({ kind }) => kind === 'conversation').map(({ socialPost }) => socialPost.body)).toEqual([
      'conversation-fast-long-0', 'conversation-fast-long-1', 'conversation-fast-long-2',
    ]);
    expect(state.history.filter(({ kind }) => kind === 'service').map(({ socialPost }) => socialPost.body)).toEqual([
      'service-trusted-0', 'service-trusted-1', 'service-trusted-2',
    ]);
    expect(state.history.map(({ socialPost }) => socialPost.handle)).toEqual([
      '@minseo', '@jihoon', '@hayoon',
      '@jihoon', '@hayoon', '@minseo',
      '@hayoon', '@minseo', '@jihoon',
      '@minseo',
    ]);

    const minseoPosts = state.history.filter(({ socialPost }) => socialPost.handle === '@minseo');
    expect(minseoPosts.map(({ kind }) => kind)).toEqual(['answer', 'service', 'conversation', 'answer']);
    expect(new Set(minseoPosts.map(({ socialPost }) => socialPost.body)).size).toBeGreaterThan(1);
  });

  it('preserves author and body snapshots after catalog definitions change', () => {
    const result = publishRepeatedly(1);
    const changedCatalog = createCustomerSocialReviewCatalog({
      ...validCatalog,
      personas: validCatalog.personas.map((persona, index) => index === 0
        ? { ...persona, displayName: '변경된 이름', handle: '@changed' }
        : persona),
      copy: {
        ...validCatalog.copy,
        answer: { ...validCatalog.copy.answer, highQualityAccurate: ['변경된 문구'] },
      },
    });

    expect(changedCatalog.personas[0]?.displayName).toBe('변경된 이름');
    expect(result.history[0]?.socialPost).toEqual({
      displayName: '민서',
      handle: '@minseo',
      appearanceProfileId: 'appearance-1',
      body: 'answer-high-accurate-0',
    });
  });

  it('caps oldest occurrences while keeping sequences and ids monotonic', () => {
    const state = publishRepeatedly(5, { ...validCatalog, historyLimit: 3 });

    expect(state.nextOccurrenceSequence).toBe(5);
    expect(state.history.map(({ occurrenceId, sequence }) => ({ occurrenceId, sequence }))).toEqual([
      { occurrenceId: 'customer-social-review-3', sequence: 2 },
      { occurrenceId: 'customer-social-review-4', sequence: 3 },
      { occurrenceId: 'customer-social-review-5', sequence: 4 },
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

  it('keeps answer, conversation, and service performance-state selection behavior', () => {
    const publishAtSequence = (
      nextOccurrenceSequence: number,
      input: CustomerSocialReviewGenerationInput,
    ) => advanceCustomerSocialReviews(
      { nextOccurrenceSequence, history: [] },
      validCatalog,
      input,
    ).history[0]?.socialPost.body;

    expect(publishAtSequence(0, reviewInput)).toBe('answer-high-accurate-0');
    expect(publishAtSequence(0, {
      ...reviewInput,
      serviceModelPerformance: { ...reviewInput.serviceModelPerformance!, quality: 1, hallucinationRate: 2 },
    })).toBe('answer-low-hallucinating-0');
    expect(publishAtSequence(1, reviewInput)).toBe('conversation-fast-long-0');
    expect(publishAtSequence(1, {
      ...reviewInput,
      serviceModelPerformance: { ...reviewInput.serviceModelPerformance!, generationSpeed: -1, contextWindow: 0 },
    })).toBe('conversation-slow-short-0');
    expect(publishAtSequence(2, reviewInput)).toBe('service-trusted-0');
    expect(publishAtSequence(2, {
      ...reviewInput,
      customers: { ...reviewInput.customers, overloadStage: 'severe-overload' },
    })).toBe('service-overloaded-0');
  });
});
