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

const CUSTOMER_SOCIAL_REVIEW_KINDS: readonly CustomerSocialReviewKind[] = [
  'answer',
  'conversation',
  'service',
];

/** Validates and freezes all tunable customer-review authors, thresholds, and copy. */
export function createCustomerSocialReviewCatalog(
  input: CustomerSocialReviewCatalog,
): CustomerSocialReviewCatalog {
  validateReviews(input.reviews);
  validateThresholds(input.thresholds);
  validateCopy(input.copy);

  return Object.freeze({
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
