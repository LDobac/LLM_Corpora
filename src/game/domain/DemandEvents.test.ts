import { describe, expect, it } from 'vitest';
import {
  advanceDemandEvents,
  BASE_DEMAND_MULTIPLIER,
  createDemandEventCatalog,
  createDemandEventState,
  getCurrentDemandMultiplier,
} from './DemandEvents';

const catalog = createDemandEventCatalog({
  initialPublicEventDelayGameHours: 2,
  publicEventCooldownGameHours: 3,
  historyLimit: 10,
  dailyDemandBands: [
    { id: 'dawn', startHourInclusive: 0, endHourExclusive: 6, demandMultiplier: 0.6 },
    { id: 'work-hours', startHourInclusive: 9, endHourExclusive: 18, demandMultiplier: 1.35 },
  ],
  publicEvents: [
    {
      id: 'surge',
      label: '수요 폭증',
      durationGameHours: 2,
      demandMultiplier: 2,
      socialPost: {
        displayName: '트렌드 데스크',
        handle: '@trend_desk',
        body: '요청이 크게 늘고 있습니다.',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    },
    {
      id: 'drop',
      label: '수요 감소',
      durationGameHours: 1,
      demandMultiplier: 0.5,
      socialPost: {
        displayName: '시장 관측소',
        handle: '@market_watch',
        body: '요청이 줄고 있습니다.',
        appearanceProfileId: 'researcher-lee-doyun',
      },
    },
  ],
});

const at = (day: number, hour: number) => ({
  year: 2026,
  month: 1,
  day,
  weekday: day === 3 ? 'saturday' as const : 'sunday' as const,
  hour,
});

describe('demand events', () => {
  it('applies hidden dawn and work-hour demand bands at their exact boundaries', () => {
    const state = createDemandEventState(catalog);

    expect(getCurrentDemandMultiplier(state, catalog, 0)).toBe(0.6);
    expect(getCurrentDemandMultiplier(state, catalog, 5)).toBe(0.6);
    expect(getCurrentDemandMultiplier(state, catalog, 6)).toBe(BASE_DEMAND_MULTIPLIER);
    expect(getCurrentDemandMultiplier(state, catalog, 9)).toBe(1.35);
    expect(getCurrentDemandMultiplier(state, catalog, 17)).toBe(1.35);
    expect(getCurrentDemandMultiplier(state, catalog, 18)).toBe(BASE_DEMAND_MULTIPLIER);
  });

  it('starts a public event and its multiplier on the same service-hour tick', () => {
    const initial = createDemandEventState(catalog);
    const first = advanceDemandEvents(initial, catalog, {
      serviceActive: true,
      elapsedGameHours: 1,
      dateTime: at(3, 1),
    });
    const started = advanceDemandEvents(first.state, catalog, {
      serviceActive: true,
      elapsedGameHours: 1,
      dateTime: at(3, 2),
    });

    expect(first.events).toEqual([]);
    expect(started.events).toEqual([expect.objectContaining({
      type: 'public-demand-event-started',
      occurrence: expect.objectContaining({ definitionId: 'surge', startedAt: at(3, 2) }),
    })]);
    expect(started.state.activePublicEvent).toMatchObject({
      definitionId: 'surge',
      remainingGameHours: 2,
    });
    expect(started.state.history).toHaveLength(1);
    expect(getCurrentDemandMultiplier(started.state, catalog, 2)).toBe(1.2);
  });

  it('expires an event after its configured hours and waits the cooldown before the next definition', () => {
    let state = createDemandEventState(catalog);
    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 1) }).state;
    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 2) }).state;
    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 3) }).state;
    expect(state.activePublicEvent?.remainingGameHours).toBe(1);

    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 4) }).state;
    expect(state.activePublicEvent).toBeNull();
    expect(state.remainingGameHoursUntilNextPublicEvent).toBe(3);

    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 5) }).state;
    state = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 6) }).state;
    const next = advanceDemandEvents(state, catalog, { serviceActive: true, elapsedGameHours: 1, dateTime: at(3, 7) });

    expect(next.state.activePublicEvent?.definitionId).toBe('drop');
    expect(next.events).toHaveLength(1);
  });

  it('does not count down public events before a service model exists', () => {
    const initial = createDemandEventState(catalog);
    const result = advanceDemandEvents(initial, catalog, {
      serviceActive: false,
      elapsedGameHours: 1,
      dateTime: at(3, 1),
    });

    expect(result).toEqual({ state: initial, events: [] });
  });

  it('calculates the public event end time across calendar boundaries without system Date', () => {
    const oneHourCatalog = createDemandEventCatalog({
      ...catalog,
      initialPublicEventDelayGameHours: 1,
      publicEvents: [{ ...catalog.publicEvents[0]!, durationGameHours: 2 }],
    });
    const started = advanceDemandEvents(createDemandEventState(oneHourCatalog), oneHourCatalog, {
      serviceActive: true,
      elapsedGameHours: 1,
      dateTime: { year: 2026, month: 1, day: 31, weekday: 'saturday', hour: 23 },
    });

    expect(started.state.history[0]?.endsAt).toEqual({
      year: 2026,
      month: 2,
      day: 1,
      weekday: 'sunday',
      hour: 1,
    });
  });

  it('produces the same schedule when multiple game hours arrive in one simulation tick', () => {
    const batched = advanceDemandEvents(createDemandEventState(catalog), catalog, {
      serviceActive: true,
      elapsedGameHours: 2,
      dateTime: at(3, 2),
    });
    const first = advanceDemandEvents(createDemandEventState(catalog), catalog, {
      serviceActive: true,
      elapsedGameHours: 1,
      dateTime: at(3, 1),
    });
    const sequential = advanceDemandEvents(first.state, catalog, {
      serviceActive: true,
      elapsedGameHours: 1,
      dateTime: at(3, 2),
    });

    expect(batched).toEqual(sequential);
  });

  it('rejects overlapping daily bands and invalid public demand multipliers', () => {
    expect(() => createDemandEventCatalog({
      ...catalog,
      dailyDemandBands: [
        { id: 'first', startHourInclusive: 0, endHourExclusive: 6, demandMultiplier: 0.5 },
        { id: 'overlap', startHourInclusive: 5, endHourExclusive: 8, demandMultiplier: 0.8 },
      ],
    })).toThrow('overlap');
    expect(() => createDemandEventCatalog({
      ...catalog,
      publicEvents: [{ ...catalog.publicEvents[0]!, demandMultiplier: 1 }],
    })).toThrow('surge');
  });
});
