import type { GeneralCustomerDisplay } from './CustomerOperations';
import type { GameDateTime, Weekday } from './GameTime';
import type { ModelBlockStats } from './ModelGraph';

export type CustomerSocialReviewKind = 'answer' | 'conversation' | 'service';

export interface CustomerSocialReviewPersonaDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly handle: string;
  readonly appearanceProfileId: string;
}

export interface CustomerSocialReviewDefinition {
  readonly id: string;
}

export interface CustomerSocialReviewThresholdPair {
  readonly positive: number;
  readonly negative: number;
}

export interface CustomerSocialReviewCatalog {
  readonly historyLimit: number;
  readonly reviews: Readonly<Record<CustomerSocialReviewKind, CustomerSocialReviewDefinition>>;
  readonly personas: readonly CustomerSocialReviewPersonaDefinition[];
  readonly postingHoursByWeekday: Readonly<Record<Weekday, readonly number[]>>;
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
      readonly highQualityAccurate: readonly string[];
      readonly lowQualityHallucinating: readonly string[];
      readonly hallucinationConcern: readonly string[];
      readonly lowQuality: readonly string[];
      readonly highQuality: readonly string[];
      readonly accurate: readonly string[];
      readonly neutral: readonly string[];
    };
    readonly conversation: {
      readonly fastLongContext: readonly string[];
      readonly slowShortContext: readonly string[];
      readonly slow: readonly string[];
      readonly shortContext: readonly string[];
      readonly fast: readonly string[];
      readonly longContext: readonly string[];
      readonly neutral: readonly string[];
    };
    readonly service: {
      readonly overloaded: readonly string[];
      readonly congested: readonly string[];
      readonly trusted: readonly string[];
      readonly untrusted: readonly string[];
      readonly neutral: readonly string[];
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

const CUSTOMER_SOCIAL_REVIEW_WEEKDAYS: readonly Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const MINIMUM_CUSTOMER_SOCIAL_REVIEW_PERSONAS = 3;
const MINIMUM_POSTING_HOURS_PER_WEEKDAY = 1;
const MAXIMUM_POSTING_HOURS_PER_WEEKDAY = 2;
const HOURS_PER_DAY = 24;

/** Validates and freezes all tunable customer-review personas, schedules, thresholds, and copy. */
export function createCustomerSocialReviewCatalog(
  input: CustomerSocialReviewCatalog,
): CustomerSocialReviewCatalog {
  if (!Number.isInteger(input.historyLimit) || input.historyLimit <= 0) {
    throw new Error('Invalid customer social review history limit.');
  }
  validateReviews(input.reviews);
  validatePersonas(input.personas);
  validatePostingHours(input.postingHoursByWeekday);
  validateThresholds(input.thresholds);
  validateCopy(input.copy);

  return Object.freeze({
    historyLimit: input.historyLimit,
    reviews: Object.freeze({
      answer: freezeReview(input.reviews.answer),
      conversation: freezeReview(input.reviews.conversation),
      service: freezeReview(input.reviews.service),
    }),
    personas: Object.freeze(input.personas.map((persona) => Object.freeze({ ...persona }))),
    postingHoursByWeekday: Object.freeze(Object.fromEntries(
      CUSTOMER_SOCIAL_REVIEW_WEEKDAYS.map((weekday) => [
        weekday,
        Object.freeze([...input.postingHoursByWeekday[weekday]]),
      ]),
    )) as Readonly<Record<Weekday, readonly number[]>>,
    thresholds: Object.freeze({
      ...input.thresholds,
      quality: Object.freeze({ ...input.thresholds.quality }),
      hallucinationRate: Object.freeze({ ...input.thresholds.hallucinationRate }),
      generationSpeed: Object.freeze({ ...input.thresholds.generationSpeed }),
      contextWindow: Object.freeze({ ...input.thresholds.contextWindow }),
      trust: Object.freeze({ ...input.thresholds.trust }),
    }),
    copy: Object.freeze({
      answer: freezeCopyGroup(input.copy.answer),
      conversation: freezeCopyGroup(input.copy.conversation),
      service: freezeCopyGroup(input.copy.service),
    }),
  });
}

export function createCustomerSocialReviewState(): CustomerSocialReviewState {
  return { nextOccurrenceSequence: 0, history: [] };
}

/** Appends one scheduled customer-review occurrence for an eligible customer tick. */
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

  const postingHours = catalog.postingHoursByWeekday[input.postedAt.weekday];
  if (!postingHours.includes(input.postedAt.hour)) return state;

  const sequence = state.nextOccurrenceSequence;
  const kind = CUSTOMER_SOCIAL_REVIEW_KINDS[sequence % CUSTOMER_SOCIAL_REVIEW_KINDS.length]!;
  const kindOccurrenceCount = Math.floor(sequence / CUSTOMER_SOCIAL_REVIEW_KINDS.length);
  const definition = catalog.reviews[kind];
  const persona = selectPersona(catalog.personas, sequence);
  const copyPool = kind === 'answer'
    ? createAnswerReview(performance, catalog)
    : kind === 'conversation'
      ? createConversationReview(performance, catalog)
      : createServiceReview(input, catalog);
  const occurrence = {
    occurrenceId: `customer-social-review-${sequence + 1}`,
    sequence,
    definitionId: definition.id,
    kind,
    postedAt: { ...input.postedAt },
    socialPost: {
      displayName: persona.displayName,
      handle: persona.handle,
      appearanceProfileId: persona.appearanceProfileId,
      body: selectCopyVariant(copyPool, kindOccurrenceCount),
    },
  } satisfies CustomerSocialReviewOccurrence;

  return {
    nextOccurrenceSequence: sequence + 1,
    history: [...state.history, occurrence].slice(-catalog.historyLimit),
  };
}

function createAnswerReview(
  performance: ModelBlockStats,
  catalog: CustomerSocialReviewCatalog,
): readonly string[] {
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
): readonly string[] {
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
): readonly string[] {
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

function selectCopyVariant(
  variants: readonly string[],
  kindOccurrenceCount: number,
): string {
  return variants[kindOccurrenceCount % variants.length] as string;
}

/**
 * Uses every persona once per cycle, then rotates the next cycle's starting
 * offset. This keeps exposure balanced without permanently pairing a persona
 * with one of the three review kinds.
 */
function selectPersona(
  personas: readonly CustomerSocialReviewPersonaDefinition[],
  sequence: number,
): CustomerSocialReviewPersonaDefinition {
  const cycle = Math.floor(sequence / personas.length);
  const positionInCycle = sequence % personas.length;
  const personaIndex = (positionInCycle + cycle) % personas.length;
  return personas[personaIndex]!;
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
  }
}

function validatePersonas(personas: readonly CustomerSocialReviewPersonaDefinition[]): void {
  if (!Array.isArray(personas) || personas.length < MINIMUM_CUSTOMER_SOCIAL_REVIEW_PERSONAS) {
    throw new Error('Expected at least three customer social review personas.');
  }

  const uniqueValues: Readonly<Record<'id' | 'displayName' | 'handle', Set<string>>> = {
    id: new Set<string>(),
    displayName: new Set<string>(),
    handle: new Set<string>(),
  };
  for (const persona of personas) {
    if (!isNonEmptyText(persona.id)
      || !isNonEmptyText(persona.displayName)
      || !isNonEmptyText(persona.handle)
      || !persona.handle.startsWith('@')
      || !isNonEmptyText(persona.appearanceProfileId)) {
      throw new Error('Invalid customer social review persona.');
    }
    for (const field of ['id', 'displayName', 'handle'] as const) {
      const normalizedValue = persona[field].trim();
      if (uniqueValues[field].has(normalizedValue)) {
        throw new Error(`Duplicate customer social review persona ${field} '${normalizedValue}'.`);
      }
      uniqueValues[field].add(normalizedValue);
    }
  }
}

function validatePostingHours(
  postingHoursByWeekday: Readonly<Record<Weekday, readonly number[]>>,
): void {
  for (const weekday of CUSTOMER_SOCIAL_REVIEW_WEEKDAYS) {
    const hours = postingHoursByWeekday[weekday];
    if (!Array.isArray(hours)
      || hours.length < MINIMUM_POSTING_HOURS_PER_WEEKDAY
      || hours.length > MAXIMUM_POSTING_HOURS_PER_WEEKDAY
      || hours.some((hour) => !Number.isInteger(hour) || hour < 0 || hour >= HOURS_PER_DAY)
      || new Set(hours).size !== hours.length) {
      throw new Error(`Invalid customer social review posting hours for '${weekday}'.`);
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
  const pools = [
    ...Object.values(copy.answer),
    ...Object.values(copy.conversation),
    ...Object.values(copy.service),
  ];
  if (pools.some((pool) => !Array.isArray(pool)
    || pool.length === 0
    || pool.some((value) => !isNonEmptyText(value))
    || new Set(pool.map((value) => value.trim())).size !== pool.length)) {
    throw new Error('Invalid customer social review copy.');
  }
}

function freezeCopyGroup<T extends object>(copy: T): T {
  return Object.freeze(Object.fromEntries(
    Object.entries(copy).map(([key, pool]) => [
      key,
      Object.freeze([...(pool as readonly string[])]),
    ]),
  )) as T;
}

function freezeReview(review: CustomerSocialReviewDefinition): CustomerSocialReviewDefinition {
  return Object.freeze({ ...review });
}

function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
