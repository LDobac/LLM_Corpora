import type { GeneralCustomerDisplay } from './CustomerOperations';
import type { GameDateTime } from './GameTime';
import type { ModelBlockStats } from './ModelGraph';

export type CustomerSocialReviewKind = 'answer' | 'conversation' | 'service';

export interface CustomerSocialReviewAuthorDefinition {
  readonly displayName: string;
  readonly handle: string;
  readonly appearanceProfileId: string;
}

export interface CustomerSocialReviewDefinition {
  readonly id: string;
  readonly author: CustomerSocialReviewAuthorDefinition;
}

export interface CustomerSocialReviewThresholdPair {
  readonly positive: number;
  readonly negative: number;
}

export interface CustomerSocialReviewCatalog {
  readonly historyLimit: number;
  readonly reviews: Readonly<Record<CustomerSocialReviewKind, CustomerSocialReviewDefinition>>;
  readonly thresholds: {
    readonly quality: CustomerSocialReviewThresholdPair;
    readonly hallucinationRate: CustomerSocialReviewThresholdPair;
    readonly generationSpeed: CustomerSocialReviewThresholdPair;
    readonly contextWindow: CustomerSocialReviewThresholdPair;
    readonly trust: CustomerSocialReviewThresholdPair;
    readonly severeUnprocessedRatio: number;
    readonly congestedServerUsageRatio: number;
  };
  readonly copy: {
    readonly answer: {
      readonly highQualityAccurate: string;
      readonly lowQualityHallucinating: string;
      readonly hallucinationConcern: string;
      readonly lowQuality: string;
      readonly highQuality: string;
      readonly accurate: string;
      readonly neutral: string;
    };
    readonly conversation: {
      readonly fastLongContext: string;
      readonly slowShortContext: string;
      readonly slow: string;
      readonly shortContext: string;
      readonly fast: string;
      readonly longContext: string;
      readonly neutral: string;
    };
    readonly service: {
      readonly overloaded: string;
      readonly congested: string;
      readonly trusted: string;
      readonly untrusted: string;
      readonly neutral: string;
    };
  };
}

export interface CustomerSocialReviewSocialPost {
  readonly displayName: string;
  readonly handle: string;
  readonly body: string;
  readonly appearanceProfileId: string;
}

export interface CustomerSocialReviewOccurrence {
  readonly occurrenceId: string;
  readonly sequence: number;
  readonly definitionId: string;
  readonly kind: CustomerSocialReviewKind;
  readonly postedAt: GameDateTime;
  readonly socialPost: CustomerSocialReviewSocialPost;
}

export interface CustomerSocialReviewState {
  readonly nextOccurrenceSequence: number;
  /** Oldest-to-newest persisted occurrence history. */
  readonly history: readonly CustomerSocialReviewOccurrence[];
}

export interface CustomerSocialReviewGenerationInput {
  readonly postedAt: GameDateTime;
  readonly serviceModelPerformance: ModelBlockStats | null;
  readonly customers: Pick<GeneralCustomerDisplay,
    | 'customerCount'
    | 'demandRequestsPerDay'
    | 'unprocessedRequestsPerDay'
    | 'trust'
    | 'overloadStage'>;
  readonly customerServerDemandPerDay: number;
  readonly availableServerCapacityPerDay: number;
}

const CUSTOMER_SOCIAL_REVIEW_KINDS: readonly CustomerSocialReviewKind[] = [
  'answer',
  'conversation',
  'service',
];

/** Validates and freezes all tunable customer-review authors, thresholds, and copy. */
export function createCustomerSocialReviewCatalog(
  input: CustomerSocialReviewCatalog,
): CustomerSocialReviewCatalog {
  if (!Number.isInteger(input.historyLimit) || input.historyLimit <= 0) {
    throw new Error('Invalid customer social review history limit.');
  }
  validateReviews(input.reviews);
  validateThresholds(input.thresholds);
  validateCopy(input.copy);

  return Object.freeze({
    historyLimit: input.historyLimit,
    reviews: Object.freeze({
      answer: freezeReview(input.reviews.answer),
      conversation: freezeReview(input.reviews.conversation),
      service: freezeReview(input.reviews.service),
    }),
    thresholds: Object.freeze({
      ...input.thresholds,
      quality: Object.freeze({ ...input.thresholds.quality }),
      hallucinationRate: Object.freeze({ ...input.thresholds.hallucinationRate }),
      generationSpeed: Object.freeze({ ...input.thresholds.generationSpeed }),
      contextWindow: Object.freeze({ ...input.thresholds.contextWindow }),
      trust: Object.freeze({ ...input.thresholds.trust }),
    }),
    copy: Object.freeze({
      answer: Object.freeze({ ...input.copy.answer }),
      conversation: Object.freeze({ ...input.copy.conversation }),
      service: Object.freeze({ ...input.copy.service }),
    }),
  });
}

export function createCustomerSocialReviewState(): CustomerSocialReviewState {
  return { nextOccurrenceSequence: 0, history: [] };
}

/** Appends one answer/conversation/service occurrence batch for an eligible customer tick. */
export function advanceCustomerSocialReviews(
  state: CustomerSocialReviewState,
  catalog: CustomerSocialReviewCatalog,
  input: CustomerSocialReviewGenerationInput,
): CustomerSocialReviewState {
  const performance = input.serviceModelPerformance;
  if (performance === null
    || !Number.isFinite(input.customers.customerCount)
    || input.customers.customerCount <= 0) {
    return state;
  }

  const bodies: Readonly<Record<CustomerSocialReviewKind, string>> = {
    answer: createAnswerReview(performance, catalog),
    conversation: createConversationReview(performance, catalog),
    service: createServiceReview(input, catalog),
  };
  const occurrences = CUSTOMER_SOCIAL_REVIEW_KINDS.map((kind, batchIndex) => {
    const sequence = state.nextOccurrenceSequence + batchIndex;
    const definition = catalog.reviews[kind];
    return {
      occurrenceId: `customer-social-review-${sequence + 1}`,
      sequence,
      definitionId: definition.id,
      kind,
      postedAt: { ...input.postedAt },
      socialPost: {
        ...definition.author,
        body: bodies[kind],
      },
    } satisfies CustomerSocialReviewOccurrence;
  });

  return {
    nextOccurrenceSequence: state.nextOccurrenceSequence + occurrences.length,
    history: [...state.history, ...occurrences].slice(-catalog.historyLimit),
  };
}

function createAnswerReview(
  performance: ModelBlockStats,
  catalog: CustomerSocialReviewCatalog,
): string {
  const quality = performance.quality;
  const hallucination = performance.hallucinationRate;
  if (quality >= catalog.thresholds.quality.positive
    && hallucination <= catalog.thresholds.hallucinationRate.positive) {
    return catalog.copy.answer.highQualityAccurate;
  }
  if (quality <= catalog.thresholds.quality.negative
    && hallucination >= catalog.thresholds.hallucinationRate.negative) {
    return catalog.copy.answer.lowQualityHallucinating;
  }
  if (hallucination >= catalog.thresholds.hallucinationRate.negative) {
    return catalog.copy.answer.hallucinationConcern;
  }
  if (quality <= catalog.thresholds.quality.negative) {
    return catalog.copy.answer.lowQuality;
  }
  if (quality >= catalog.thresholds.quality.positive) {
    return catalog.copy.answer.highQuality;
  }
  if (hallucination <= catalog.thresholds.hallucinationRate.positive) {
    return catalog.copy.answer.accurate;
  }
  return catalog.copy.answer.neutral;
}

function createConversationReview(
  performance: ModelBlockStats,
  catalog: CustomerSocialReviewCatalog,
): string {
  const speed = performance.generationSpeed;
  const context = performance.contextWindow;
  if (speed >= catalog.thresholds.generationSpeed.positive
    && context >= catalog.thresholds.contextWindow.positive) {
    return catalog.copy.conversation.fastLongContext;
  }
  if (speed <= catalog.thresholds.generationSpeed.negative
    && context <= catalog.thresholds.contextWindow.negative) {
    return catalog.copy.conversation.slowShortContext;
  }
  if (speed <= catalog.thresholds.generationSpeed.negative) {
    return catalog.copy.conversation.slow;
  }
  if (context <= catalog.thresholds.contextWindow.negative) {
    return catalog.copy.conversation.shortContext;
  }
  if (speed >= catalog.thresholds.generationSpeed.positive) {
    return catalog.copy.conversation.fast;
  }
  if (context >= catalog.thresholds.contextWindow.positive) {
    return catalog.copy.conversation.longContext;
  }
  return catalog.copy.conversation.neutral;
}

function createServiceReview(
  input: CustomerSocialReviewGenerationInput,
  catalog: CustomerSocialReviewCatalog,
): string {
  const demand = positiveFinite(input.customers.demandRequestsPerDay);
  const unprocessed = positiveFinite(input.customers.unprocessedRequestsPerDay);
  const unprocessedRatio = demand === 0 ? 0 : unprocessed / demand;
  const serverDemand = positiveFinite(input.customerServerDemandPerDay);
  const serverCapacity = positiveFinite(input.availableServerCapacityPerDay);
  const serverUsageRatio = serverCapacity === 0
    ? (serverDemand === 0 ? 0 : Number.POSITIVE_INFINITY)
    : serverDemand / serverCapacity;

  if (input.customers.overloadStage !== 'normal'
    || unprocessedRatio >= catalog.thresholds.severeUnprocessedRatio) {
    return catalog.copy.service.overloaded;
  }
  if (serverUsageRatio > catalog.thresholds.congestedServerUsageRatio) {
    return catalog.copy.service.congested;
  }
  if (input.customers.trust >= catalog.thresholds.trust.positive) {
    return catalog.copy.service.trusted;
  }
  if (input.customers.trust <= catalog.thresholds.trust.negative) {
    return catalog.copy.service.untrusted;
  }
  return catalog.copy.service.neutral;
}

function positiveFinite(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function validateReviews(
  reviews: CustomerSocialReviewCatalog['reviews'],
): void {
  const ids = new Set<string>();
  for (const kind of CUSTOMER_SOCIAL_REVIEW_KINDS) {
    const review = reviews[kind];
    if (!isNonEmptyText(review.id)) throw new Error(`Invalid customer social review '${kind}'.`);
    if (ids.has(review.id)) throw new Error(`Duplicate customer social review id '${review.id}'.`);
    ids.add(review.id);
    if (!isNonEmptyText(review.author.displayName)
      || !isNonEmptyText(review.author.handle)
      || !review.author.handle.startsWith('@')
      || !isNonEmptyText(review.author.appearanceProfileId)) {
      throw new Error(`Invalid customer social review author '${kind}'.`);
    }
  }
}

function validateThresholds(
  thresholds: CustomerSocialReviewCatalog['thresholds'],
): void {
  const finiteValues = [
    thresholds.quality.positive,
    thresholds.quality.negative,
    thresholds.hallucinationRate.positive,
    thresholds.hallucinationRate.negative,
    thresholds.generationSpeed.positive,
    thresholds.generationSpeed.negative,
    thresholds.contextWindow.positive,
    thresholds.contextWindow.negative,
    thresholds.trust.positive,
    thresholds.trust.negative,
    thresholds.severeUnprocessedRatio,
    thresholds.congestedServerUsageRatio,
  ];
  if (finiteValues.some((value) => !Number.isFinite(value))
    || thresholds.quality.positive <= thresholds.quality.negative
    || thresholds.hallucinationRate.positive >= thresholds.hallucinationRate.negative
    || thresholds.generationSpeed.positive <= thresholds.generationSpeed.negative
    || thresholds.contextWindow.positive <= thresholds.contextWindow.negative
    || thresholds.trust.positive <= thresholds.trust.negative
    || thresholds.severeUnprocessedRatio < 0
    || thresholds.severeUnprocessedRatio > 1
    || thresholds.congestedServerUsageRatio < 0
    || thresholds.congestedServerUsageRatio > 1) {
    throw new Error('Invalid customer social review thresholds.');
  }
}

function validateCopy(copy: CustomerSocialReviewCatalog['copy']): void {
  const values = [
    ...Object.values(copy.answer),
    ...Object.values(copy.conversation),
    ...Object.values(copy.service),
  ];
  if (values.some((value) => !isNonEmptyText(value))) {
    throw new Error('Invalid customer social review copy.');
  }
}

function freezeReview(review: CustomerSocialReviewDefinition): CustomerSocialReviewDefinition {
  return Object.freeze({
    ...review,
    author: Object.freeze({ ...review.author }),
  });
}

function isNonEmptyText(value: string): boolean {
  return value.trim().length > 0;
}
