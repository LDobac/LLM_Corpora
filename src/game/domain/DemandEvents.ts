import { isLeapYear, type GameDateTime, type Weekday } from './GameTime';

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
  readonly socialPost: PublicDemandEventSocialPost;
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
      || band.endHourExclusive > 24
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
    const post = event.socialPost;
    if (event.id.trim() === ''
      || publicEventsById[event.id] !== undefined
      || event.label.trim() === ''
      || !isPositiveInteger(event.durationGameHours)
      || !isPositiveFinite(event.demandMultiplier)
      || event.demandMultiplier === 1
      || post.displayName.trim() === ''
      || !post.handle.startsWith('@')
      || post.body.trim() === ''
      || post.appearanceProfileId.trim() === '') {
      throw new Error(`Invalid public demand event '${event.id}'.`);
    }
    const frozen = Object.freeze({ ...event, socialPost: Object.freeze({ ...post }) });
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

export function advanceDemandEventsOneHour(
  state: DemandEventState,
  catalog: DemandEventCatalog,
  input: { readonly serviceActive: boolean; readonly dateTime: GameDateTime },
): { readonly state: DemandEventState; readonly events: readonly DemandEventDomainEvent[] } {
  if (!input.serviceActive) return { state, events: [] };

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
  const occurrence: PublicDemandEventOccurrence = {
    occurrenceId: `public-demand-event-${state.nextPublicEventSequence + 1}`,
    definitionId: definition.id,
    startedAt: { ...input.dateTime },
    endsAt: addGameHours(input.dateTime, definition.durationGameHours),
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
  if (!Number.isInteger(hour) || hour < 0 || hour >= 24) throw new Error('Invalid game hour for demand events.');
  const dailyMultiplier = catalog.dailyDemandBands.find((band) => (
    hour >= band.startHourInclusive && hour < band.endHourExclusive
  ))?.demandMultiplier ?? 1;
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
      socialPost: definition.socialPost,
    };
  });
}

function getPublicEventDefinition(catalog: DemandEventCatalog, definitionId: string): PublicDemandEventDefinition {
  const definition = catalog.publicEventsById[definitionId];
  if (definition === undefined) throw new Error(`Unknown public demand event '${definitionId}'.`);
  return definition;
}

function addGameHours(dateTime: GameDateTime, gameHours: number): GameDateTime {
  if (!isPositiveInteger(gameHours)) throw new Error('Invalid public demand event duration.');
  let { year, month, day, weekday } = dateTime;
  const totalHours = dateTime.hour + gameHours;
  const daysToAdd = Math.floor(totalHours / 24);
  const weekdays: readonly Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  let weekdayIndex = weekdays.indexOf(weekday);
  if (weekdayIndex === -1) throw new Error('Invalid public demand event date.');

  for (let index = 0; index < daysToAdd; index += 1) {
    day += 1;
    if (day > daysInMonth(year, month)) {
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
    weekdayIndex = (weekdayIndex + 1) % weekdays.length;
    weekday = weekdays[weekdayIndex]!;
  }
  return { year, month, day, weekday, hour: totalHours % 24 };
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
