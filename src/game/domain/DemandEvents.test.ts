import { describe, expect, it } from 'vitest';
import {
  advanceDemandEvents,
  BASE_DEMAND_MULTIPLIER,
  createDemandEventCatalog,
  createDemandEventState,
  getCurrentDemandMultiplier,
  getPublicDemandEventHistoryDisplay,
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
      socialPostVariants: [
        {
          displayName: '트렌드 데스크',
          handle: '@trend_desk',
          body: '요청이 크게 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
        {
          displayName: 'AI 실무 레이더',
          handle: '@ai_work_radar',
          body: '새로운 관심사가 빠르게 번지고 있습니다.',
          appearanceProfileId: 'researcher-lee-doyun',
        },
        {
          displayName: '업무 혁신 브리핑',
          handle: '@workflow_brief',
          body: '관련 문의가 다시 급증하는 흐름입니다.',
          appearanceProfileId: 'operator-kim-minseo',
        },
      ],
    },
    {
      id: 'drop',
      label: '수요 감소',
      durationGameHours: 1,
      demandMultiplier: 0.5,
      socialPostVariants: [{
        displayName: '시장 관측소',
        handle: '@market_watch',
        body: '요청이 줄고 있습니다.',
        appearanceProfileId: 'researcher-lee-doyun',
      }],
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
      occurrence: expect.objectContaining({
        definitionId: 'surge',
        startedAt: at(3, 2),
        socialPost: {
          displayName: '트렌드 데스크',
          handle: '@trend_desk',
          body: '요청이 크게 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      }),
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

  it('rotates each definition through its own post variants and wraps deterministically', () => {
    const rapidCatalog = createDemandEventCatalog({
      ...catalog,
      initialPublicEventDelayGameHours: 1,
      publicEventCooldownGameHours: 1,
      publicEvents: catalog.publicEvents.map((definition) => ({
        ...definition,
        durationGameHours: 1,
      })),
    });
    const result = advanceDemandEvents(createDemandEventState(rapidCatalog), rapidCatalog, {
      serviceActive: true,
      elapsedGameHours: 13,
      dateTime: at(3, 13),
    });

    const surgePosts = result.state.history
      .filter((occurrence) => occurrence.definitionId === 'surge')
      .map((occurrence) => occurrence.socialPost);
    expect(surgePosts.map((post) => post.body)).toEqual([
      '요청이 크게 늘고 있습니다.',
      '새로운 관심사가 빠르게 번지고 있습니다.',
      '관련 문의가 다시 급증하는 흐름입니다.',
      '요청이 크게 늘고 있습니다.',
    ]);
    expect(surgePosts.map((post) => post.displayName)).toEqual([
      '트렌드 데스크',
      'AI 실무 레이더',
      '업무 혁신 브리핑',
      '트렌드 데스크',
    ]);
    expect(result.events.map((event) => event.occurrence)).toEqual(result.state.history);
  });

  it('keeps the emitted post snapshot while resolving current definition metadata for display', () => {
    const started = advanceDemandEvents(createDemandEventState(catalog), catalog, {
      serviceActive: true,
      elapsedGameHours: 2,
      dateTime: at(3, 2),
    });
    const editedCatalog = createDemandEventCatalog({
      ...catalog,
      publicEvents: catalog.publicEvents.map((definition) => definition.id === 'surge'
        ? {
            ...definition,
            label: '편집된 수요 폭증',
            demandMultiplier: 3,
            socialPostVariants: [{
              displayName: '편집된 계정',
              handle: '@edited_account',
              body: '나중에 편집된 본문',
              appearanceProfileId: 'operator-kim-minseo',
            }],
          }
        : definition),
    });

    expect(getPublicDemandEventHistoryDisplay(started.state, editedCatalog)).toEqual([
      expect.objectContaining({
        label: '편집된 수요 폭증',
        demandMultiplier: 3,
        socialPost: {
          displayName: '트렌드 데스크',
          handle: '@trend_desk',
          body: '요청이 크게 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      }),
    ]);
  });

  it('keeps batched and sequential schedules equal across post-variant rotations', () => {
    const rapidCatalog = createDemandEventCatalog({
      ...catalog,
      initialPublicEventDelayGameHours: 1,
      publicEventCooldownGameHours: 1,
      publicEvents: catalog.publicEvents.map((definition) => ({ ...definition, durationGameHours: 1 })),
    });
    const batched = advanceDemandEvents(createDemandEventState(rapidCatalog), rapidCatalog, {
      serviceActive: true,
      elapsedGameHours: 13,
      dateTime: at(3, 13),
    });
    let sequentialState = createDemandEventState(rapidCatalog);
    const sequentialEvents = [];
    for (let hour = 1; hour <= 13; hour += 1) {
      const result = advanceDemandEvents(sequentialState, rapidCatalog, {
        serviceActive: true,
        elapsedGameHours: 1,
        dateTime: at(3, hour),
      });
      sequentialState = result.state;
      sequentialEvents.push(...result.events);
    }

    expect(batched).toEqual({ state: sequentialState, events: sequentialEvents });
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

  it('rejects empty pools, invalid post fields, duplicate bodies, and fully duplicate posts', () => {
    const validPost = catalog.publicEvents[0]!.socialPostVariants[0]!;
    const invalidPools = [
      [],
      [{ ...validPost, displayName: '   ' }],
      [{ ...validPost, handle: 'trend_desk' }],
      [{ ...validPost, body: '   ' }],
      [{ ...validPost, appearanceProfileId: '   ' }],
      [validPost, { ...validPost, displayName: '다른 작성자' }],
      [validPost, { ...validPost }],
    ];

    for (const socialPostVariants of invalidPools) {
      expect(() => createDemandEventCatalog({
        ...catalog,
        publicEvents: [{ ...catalog.publicEvents[0]!, socialPostVariants }],
      })).toThrow("Invalid public demand event 'surge'.");
    }
  });

  it('rejects malformed social-post variant pools with the catalog validation error', () => {
    for (const socialPostVariants of [undefined, [42], [null]] as const) {
      expect(() => createDemandEventCatalog({
        ...catalog,
        publicEvents: [{
          ...catalog.publicEvents[0]!,
          socialPostVariants: socialPostVariants as never,
        }],
      })).toThrow("Invalid public demand event 'surge'.");
    }
  });

  it('deeply copies and freezes a valid social-post variant pool while allowing one variant', () => {
    const post = {
      displayName: '단일 계정',
      handle: '@single_account',
      body: '단일 문구',
      appearanceProfileId: 'researcher-seo-yuna',
    };
    const socialPostVariants = [post];
    const copiedCatalog = createDemandEventCatalog({
      ...catalog,
      publicEvents: [{ ...catalog.publicEvents[0]!, socialPostVariants }],
    });
    post.body = '외부에서 변조된 문구';
    socialPostVariants.push({ ...post });

    expect(copiedCatalog.publicEvents[0]!.socialPostVariants).toEqual([{
      displayName: '단일 계정',
      handle: '@single_account',
      body: '단일 문구',
      appearanceProfileId: 'researcher-seo-yuna',
    }]);
    expect(Object.isFrozen(copiedCatalog.publicEvents[0]!.socialPostVariants)).toBe(true);
    expect(Object.isFrozen(copiedCatalog.publicEvents[0]!.socialPostVariants[0])).toBe(true);
  });
});
