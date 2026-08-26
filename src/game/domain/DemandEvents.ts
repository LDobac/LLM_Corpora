import { addGameHours, GAME_HOURS_PER_DAY, type GameDateTime } from './GameTime';

export const BASE_DEMAND_MULTIPLIER = 1;

export interface DailyDemandBandDefinition {
  readonly id: string;
  readonly startHourInclusive: number;
  readonly endHourExclusive: number;
  readonly demandMultiplier: number;
}

export interface PublicDemandEventSocialPost {
  readonly displayName: string;
  readonly handle: string;
  readonly body: string;
  readonly appearanceProfileId: string;
}

export interface PublicDemandEventDefinition {
  readonly id: string;
  readonly label: string;
  readonly durationGameHours: number;
  readonly demandMultiplier: number;
  readonly socialPostVariants: readonly PublicDemandEventSocialPost[];
}

export interface DemandEventCatalog {
  readonly initialPublicEventDelayGameHours: number;
  readonly publicEventCooldownGameHours: number;
  readonly historyLimit: number;
  readonly dailyDemandBands: readonly DailyDemandBandDefinition[];
  readonly publicEvents: readonly PublicDemandEventDefinition[];
  readonly publicEventsById: Readonly<Record<string, PublicDemandEventDefinition>>;
}

export interface PublicDemandEventOccurrence {
  readonly occurrenceId: string;
  readonly definitionId: string;
  readonly startedAt: GameDateTime;
  readonly endsAt: GameDateTime;
  readonly socialPost: PublicDemandEventSocialPost;
}

export interface ActivePublicDemandEventState {
  readonly occurrenceId: string;
  readonly definitionId: string;
  readonly remainingGameHours: number;
}

export interface DemandEventState {
  readonly activePublicEvent: ActivePublicDemandEventState | null;
  readonly remainingGameHoursUntilNextPublicEvent: number;
  readonly nextPublicEventSequence: number;
  readonly history: readonly PublicDemandEventOccurrence[];
}

export interface PublicDemandEventDisplay extends PublicDemandEventOccurrence {
  readonly label: string;
  readonly demandMultiplier: number;
  readonly socialPost: PublicDemandEventSocialPost;
}

export type DemandEventDomainEvent = {
  readonly type: 'public-demand-event-started';
  readonly occurrence: PublicDemandEventOccurrence;
};

export function createDemandEventCatalog(input: Omit<DemandEventCatalog, 'publicEventsById'>): DemandEventCatalog {
  if (!isPositiveInteger(input.initialPublicEventDelayGameHours)
    || !isPositiveInteger(input.publicEventCooldownGameHours)
    || !isPositiveInteger(input.historyLimit)) {
    throw new Error('Invalid public demand event schedule.');
  }

  const dailyBandIds = new Set<string>();
  const sortedBands = [...input.dailyDemandBands].sort((left, right) => left.startHourInclusive - right.startHourInclusive);
  let previousEndHour = 0;
  sortedBands.forEach((band, index) => {
    if (band.id.trim() === ''
      || dailyBandIds.has(band.id)
      || !Number.isInteger(band.startHourInclusive)
      || !Number.isInteger(band.endHourExclusive)
      || band.startHourInclusive < 0
      || band.endHourExclusive > GAME_HOURS_PER_DAY
      || band.startHourInclusive >= band.endHourExclusive
      || !isPositiveFinite(band.demandMultiplier)) {
      throw new Error(`Invalid daily demand band '${band.id}'.`);
    }
    if (index > 0 && band.startHourInclusive < previousEndHour) {
      throw new Error(`Daily demand band '${band.id}' overlaps another band.`);
    }
    dailyBandIds.add(band.id);
    previousEndHour = band.endHourExclusive;
  });

  if (input.publicEvents.length === 0) throw new Error('At least one public demand event is required.');
  const publicEventsById: Record<string, PublicDemandEventDefinition> = {};
  const publicEvents = input.publicEvents.map((event) => {
    const posts = event.socialPostVariants;
    const hasValidPosts = Array.isArray(posts)
      && posts.length > 0
      && posts.every(isValidPublicDemandEventSocialPost);
    const hasUniqueBodies = hasValidPosts
      && new Set(posts.map((post) => post.body.trim())).size === posts.length;
    const hasUniquePosts = hasValidPosts
      && new Set(posts.map(getSocialPostIdentity)).size === posts.length;
    if (event.id.trim() === ''
      || publicEventsById[event.id] !== undefined
      || event.label.trim() === ''
      || !isPositiveInteger(event.durationGameHours)
      || !isPositiveFinite(event.demandMultiplier)
      || event.demandMultiplier === BASE_DEMAND_MULTIPLIER
      || !hasValidPosts
      || !hasUniqueBodies
      || !hasUniquePosts) {
      throw new Error(`Invalid public demand event '${event.id}'.`);
    }
    const frozen = Object.freeze({
      ...event,
      socialPostVariants: Object.freeze(posts.map((post) => Object.freeze({ ...post }))),
    });
    publicEventsById[event.id] = frozen;
    return frozen;
  });

  return Object.freeze({
    initialPublicEventDelayGameHours: input.initialPublicEventDelayGameHours,
    publicEventCooldownGameHours: input.publicEventCooldownGameHours,
    historyLimit: input.historyLimit,
    dailyDemandBands: Object.freeze(sortedBands.map((band) => Object.freeze({ ...band }))),
    publicEvents: Object.freeze(publicEvents),
    publicEventsById: Object.freeze(publicEventsById),
  });
}

export function createDemandEventState(catalog: DemandEventCatalog): DemandEventState {
  return {
    activePublicEvent: null,
    remainingGameHoursUntilNextPublicEvent: catalog.initialPublicEventDelayGameHours,
    nextPublicEventSequence: 0,
    history: [],
  };
}

export function advanceDemandEvents(
  state: DemandEventState,
  catalog: DemandEventCatalog,
  input: {
    readonly serviceActive: boolean;
    readonly elapsedGameHours: number;
    /** Date-time at the end of the elapsed simulation interval. */
    readonly dateTime: GameDateTime;
  },
): { readonly state: DemandEventState; readonly events: readonly DemandEventDomainEvent[] } {
  if (!isPositiveInteger(input.elapsedGameHours)) {
    throw new Error('Invalid elapsed game hours for demand events.');
  }
  if (!input.serviceActive) return { state, events: [] };

  let nextState = state;
  const events: DemandEventDomainEvent[] = [];
  const firstElapsedDateTime = addGameHours(input.dateTime, 1 - input.elapsedGameHours);
  for (let elapsedHour = 0; elapsedHour < input.elapsedGameHours; elapsedHour += 1) {
    const result = advanceDemandEventsForHour(
      nextState,
      catalog,
      addGameHours(firstElapsedDateTime, elapsedHour),
    );
    nextState = result.state;
    events.push(...result.events);
  }
  return { state: nextState, events };
}

function advanceDemandEventsForHour(
  state: DemandEventState,
  catalog: DemandEventCatalog,
  dateTime: GameDateTime,
): { readonly state: DemandEventState; readonly events: readonly DemandEventDomainEvent[] } {
  if (state.activePublicEvent !== null) {
    const remainingGameHours = state.activePublicEvent.remainingGameHours - 1;
    if (remainingGameHours > 0) {
      return {
        state: { ...state, activePublicEvent: { ...state.activePublicEvent, remainingGameHours } },
        events: [],
      };
    }
    return {
      state: {
        ...state,
        activePublicEvent: null,
        remainingGameHoursUntilNextPublicEvent: catalog.publicEventCooldownGameHours,
      },
      events: [],
    };
  }

  if (state.remainingGameHoursUntilNextPublicEvent > 1) {
    return {
      state: {
        ...state,
        remainingGameHoursUntilNextPublicEvent: state.remainingGameHoursUntilNextPublicEvent - 1,
      },
      events: [],
    };
  }

  const definition = catalog.publicEvents[state.nextPublicEventSequence % catalog.publicEvents.length]!;
  const definitionRecurrenceSequence = Math.floor(state.nextPublicEventSequence / catalog.publicEvents.length);
  const selectedSocialPost = definition.socialPostVariants[
    definitionRecurrenceSequence % definition.socialPostVariants.length
  ]!;
  const socialPost = Object.freeze({ ...selectedSocialPost });
  const occurrence: PublicDemandEventOccurrence = {
    occurrenceId: `public-demand-event-${state.nextPublicEventSequence + 1}`,
    definitionId: definition.id,
    startedAt: { ...dateTime },
    endsAt: addGameHours(dateTime, definition.durationGameHours),
    socialPost,
  };
  const history = [...state.history, occurrence].slice(-catalog.historyLimit);
  return {
    state: {
      activePublicEvent: {
        occurrenceId: occurrence.occurrenceId,
        definitionId: occurrence.definitionId,
        remainingGameHours: definition.durationGameHours,
      },
      remainingGameHoursUntilNextPublicEvent: 0,
      nextPublicEventSequence: state.nextPublicEventSequence + 1,
      history,
    },
    events: [{ type: 'public-demand-event-started', occurrence }],
  };
}

export function getCurrentDemandMultiplier(
  state: DemandEventState,
  catalog: DemandEventCatalog,
  hour: number,
): number {
  if (!Number.isInteger(hour) || hour < 0 || hour >= GAME_HOURS_PER_DAY) throw new Error('Invalid game hour for demand events.');
  const dailyMultiplier = catalog.dailyDemandBands.find((band) => (
    hour >= band.startHourInclusive && hour < band.endHourExclusive
  ))?.demandMultiplier ?? BASE_DEMAND_MULTIPLIER;
  if (state.activePublicEvent === null) return dailyMultiplier;
  return dailyMultiplier * getPublicEventDefinition(catalog, state.activePublicEvent.definitionId).demandMultiplier;
}

export function getPublicDemandEventHistoryDisplay(
  state: DemandEventState,
  catalog: DemandEventCatalog,
): readonly PublicDemandEventDisplay[] {
  return state.history.map((occurrence) => {
    const definition = getPublicEventDefinition(catalog, occurrence.definitionId);
    return {
      ...occurrence,
      label: definition.label,
      demandMultiplier: definition.demandMultiplier,
      socialPost: occurrence.socialPost,
    };
  });
}

function getPublicEventDefinition(catalog: DemandEventCatalog, definitionId: string): PublicDemandEventDefinition {
  const definition = catalog.publicEventsById[definitionId];
  if (definition === undefined) throw new Error(`Unknown public demand event '${definitionId}'.`);
  return definition;
}

function isValidPublicDemandEventSocialPost(value: unknown): value is PublicDemandEventSocialPost {
  if (typeof value !== 'object' || value === null) return false;
  const post = value as Partial<PublicDemandEventSocialPost>;
  return isNonBlankString(post.displayName)
    && isNonBlankString(post.handle)
    && post.handle.trim().startsWith('@')
    && post.handle.trim().length > 1
    && isNonBlankString(post.body)
    && isNonBlankString(post.appearanceProfileId);
}

function getSocialPostIdentity(post: PublicDemandEventSocialPost): string {
  return JSON.stringify([
    post.displayName.trim(),
    post.handle.trim(),
    post.body.trim(),
    post.appearanceProfileId.trim(),
  ]);
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
