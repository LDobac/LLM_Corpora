import { describe, expect, it } from 'vitest';
import manifestRaw from '../../public/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.manifest.json?raw';
import {
  parseCharacterThumbnailPackage,
  resolveCharacterThumbnail,
} from '../game/assets/CharacterThumbnailPackage';
import { INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG } from '../game/content/InitialGameContent';
import { createCustomerSocialReviewCatalog } from '../game/domain/CustomerSocialReviews';
import {
  CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT,
  CUSTOMER_SOCIAL_LAUNCHER_MARGIN,
  capCustomerSocialFeedHistory,
  createCustomerSocialControlsVisibility,
  createCustomerSocialFeedHistory as createCustomerSocialFeedHistoryWithCatalog,
  createCustomerSocialFeedPresentation,
  getCustomerSocialFeedPostReadKey,
  getCustomerSocialFeedScrollOffsetAfterWheel,
  getNextCustomerSocialFeedState,
  hasUnreadCustomerSocialFeedPosts,
  shouldCloseCustomerSocialFeedFromEmptyPointer,
} from './CustomerSocialFeedPresentation';

const createCustomerSocialFeedHistory = (
  input: Parameters<typeof createCustomerSocialFeedHistoryWithCatalog>[0],
) => createCustomerSocialFeedHistoryWithCatalog(input, INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG);

const REVIEW_POSTED_AT = {
  year: 2026,
  month: 1,
  day: 4,
  weekday: 'sunday' as const,
  hour: 9,
};

describe('customer social feed presentation', () => {
  it('uses a circular SNS launcher at the bottom-right boundary', () => {
    const presentation = createCustomerSocialFeedPresentation(1280, 720);

    expect(presentation.launcher.width).toBe(56);
    expect(presentation.launcher.height).toBe(presentation.launcher.width);
    expect(presentation.launcher.x + presentation.launcher.width / 2).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.launcher.y + presentation.launcher.height / 2).toBe(720 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.x + presentation.panel.width).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.y + presentation.panel.height).toBeLessThan(presentation.launcher.y - presentation.launcher.height / 2);
  });

  it('keeps SNS and developer cheat controls visible above an open workspace', () => {
    expect(createCustomerSocialControlsVisibility({
      workspaceOpen: true,
      tutorialGuidanceActive: false,
      developmentCheatsEnabled: true,
    })).toEqual({ customerSocialFeed: true, developerCheats: true });
  });

  it('turns a healthy current game state into natural customer reviews without exposing numbers', () => {
    const thumbnails = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const history = createCustomerSocialFeedHistory({
      publicDemandEvents: [],
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: {
        quality: 8,
        hallucinationRate: -3,
        generationSpeed: 3,
        contextWindow: 5,
        serverBurden: 1.25,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 2,
        campaignPromotionBonus: 3,
        promotion: 6,
        customerCount: 1234.5,
        demandRequestsPerDay: 2469,
        processedRequestsPerDay: 2469,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 6000,
        trust: 80,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 50,
      availableServerCapacityPerDay: 100,
    });

    expect(history).toHaveLength(3);
    expect(history.map((post) => post.id)).toEqual([
      'customer-review-answer',
      'customer-review-conversation',
      'customer-review-service',
    ]);
    expect(history.map((post) => post.body)).toEqual([
      '질문 의도를 잘 알아듣고 답도 정확해서 요즘 자주 쓰고 있어요.',
      '답변이 금방 오고 긴 대화에서도 앞에서 나눈 이야기를 잘 이어가네요.',
      '언제 써도 안정적이라 중요한 작업에도 안심하고 이용하고 있어요.',
    ]);
    expect(history.map((post) => post.relativeTime)).toEqual([
      '1월 4일 09:00',
      '1월 4일 09:00',
      '1월 4일 09:00',
    ]);
    expect(new Set(history.map((post) => post.id)).size).toBe(3);
    expect(history.every((post) => (
      post.displayName.length > 0
      && post.handle.startsWith('@')
      && post.body.length > 0
      && post.relativeTime.length > 0
      && post.appearanceProfileId.startsWith('researcher-')
    ))).toBe(true);
    history.forEach((post) => {
      expect(post.body).not.toMatch(/\d/);
      expect(post.body).not.toContain('현재 서비스 모델');
      expect(post.body).not.toContain('신뢰도');
      expect(post.body).not.toContain('서버 사용률');
      expect(post).not.toHaveProperty('tone');
      expect(post).not.toHaveProperty('toneLabel');
      expect(post).not.toHaveProperty('avatar');
      expect(resolveCharacterThumbnail(thumbnails, post.appearanceProfileId).textureKey).toContain(
        post.appearanceProfileId,
      );
    });
  });

  it('projects review identities, thresholds, and copy only from the supplied content catalog', () => {
    const reviewCatalog = createCustomerSocialReviewCatalog({
      ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
      reviews: {
        ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.reviews,
        answer: {
          id: 'custom-answer',
          author: {
            displayName: '맞춤 고객',
            handle: '@custom',
            appearanceProfileId: 'researcher-seo-yuna',
          },
        },
      },
      thresholds: {
        ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.thresholds,
        quality: { positive: 100, negative: 99 },
      },
      copy: {
        ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.copy,
        answer: {
          ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.copy.answer,
          lowQuality: '카탈로그에서 바꾼 답변 후기',
        },
      },
    });
    const history = createCustomerSocialFeedHistoryWithCatalog({
      publicDemandEvents: [],
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: {
        quality: 8,
        hallucinationRate: 0,
        generationSpeed: 1,
        contextWindow: 2,
        serverBurden: 1,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0,
        campaignPromotionBonus: 0,
        promotion: 1,
        customerCount: 1,
        demandRequestsPerDay: 1,
        processedRequestsPerDay: 1,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 1,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 1,
      availableServerCapacityPerDay: 10,
    }, reviewCatalog);

    expect(history[0]).toMatchObject({
      id: 'custom-answer',
      displayName: '맞춤 고객',
      handle: '@custom',
      body: '카탈로그에서 바꾼 답변 후기',
    });
  });

  it('turns a degraded current game state into critical customer reviews without exposing numbers', () => {
    const history = createCustomerSocialFeedHistory({
      publicDemandEvents: [],
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: {
        quality: 1,
        hallucinationRate: 2,
        generationSpeed: -2,
        contextWindow: 0,
        serverBurden: 3,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 2,
        campaignPromotionBonus: 0,
        promotion: 3,
        customerCount: 200,
        demandRequestsPerDay: 1000,
        processedRequestsPerDay: 500,
        unprocessedRequestsPerDay: 500,
        revenuePerDay: 1500,
        trust: 30,
        overloadStage: 'response-delay',
        overloadStageLabel: '응답 지연',
        overloadConsecutiveGameHours: 25,
      },
      customerServerDemandPerDay: 125,
      availableServerCapacityPerDay: 100,
    });

    expect(history.map((post) => post.body)).toEqual([
      '질문과 엇나간 답에 사실과 다른 내용까지 섞여서 아쉬웠어요.',
      '답이 늦게 오고 대화가 길어지면 앞에서 한 말을 자주 놓쳐요.',
      '요즘 요청이 몰리는지 답변을 못 받거나 한참 기다릴 때가 있어요.',
    ]);
    history.forEach((post) => expect(post.body).not.toMatch(/\d/));
  });

  it('does not fabricate customer reviews before launch or before the first customer arrives', () => {
    const input = {
      publicDemandEvents: [],
      dateTime: REVIEW_POSTED_AT,
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0,
        campaignPromotionBonus: 0,
        promotion: 1,
        customerCount: 0,
        demandRequestsPerDay: 0,
        processedRequestsPerDay: 0,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 0,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 0,
      availableServerCapacityPerDay: 15,
    } as const;

    expect(createCustomerSocialFeedHistory({ ...input, serviceModelPerformance: null })).toEqual([]);
    expect(createCustomerSocialFeedHistory({
      ...input,
      serviceModelPerformance: {
        quality: 3,
        hallucinationRate: -1,
        generationSpeed: 1,
        contextWindow: 1,
        serverBurden: 1,
      },
    })).toEqual([]);
  });

  it('updates the visible review timestamp when game time advances even if its wording stays the same', () => {
    const input = {
      publicDemandEvents: [],
      serviceModelPerformance: {
        quality: 8,
        hallucinationRate: -3,
        generationSpeed: 3,
        contextWindow: 5,
        serverBurden: 1,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 1,
        campaignPromotionBonus: 0,
        promotion: 2,
        customerCount: 100,
        demandRequestsPerDay: 200,
        processedRequestsPerDay: 200,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 600,
        trust: 80,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 20,
      availableServerCapacityPerDay: 100,
    } as const;

    const before = createCustomerSocialFeedHistory({ ...input, dateTime: REVIEW_POSTED_AT });
    const after = createCustomerSocialFeedHistory({
      ...input,
      dateTime: { ...REVIEW_POSTED_AT, hour: 10 },
    });

    expect(after.map((post) => post.body)).toEqual(before.map((post) => post.body));
    expect(before.map((post) => post.relativeTime)).toEqual(Array(3).fill('1월 4일 09:00'));
    expect(after.map((post) => post.relativeTime)).toEqual(Array(3).fill('1월 4일 10:00'));
  });

  it('prepends newly occurred public demand events to the SNS history immediately', () => {
    const history = createCustomerSocialFeedHistory({
      publicDemandEvents: [{
        occurrenceId: 'public-demand-event-1',
        definitionId: 'viral-work-trend',
        label: 'AI 업무 활용 열풍',
        startedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday', hour: 9 },
        endsAt: { year: 2026, month: 1, day: 6, weekday: 'tuesday', hour: 9 },
        demandMultiplier: 2,
        socialPost: {
          displayName: '트렌드 데스크',
          handle: '@trend_desk',
          body: 'API 요청이 빠르게 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      }],
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: null,
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0,
        campaignPromotionBonus: 0,
        promotion: 1,
        customerCount: 0,
        demandRequestsPerDay: 0,
        processedRequestsPerDay: 0,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 0,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 0,
      availableServerCapacityPerDay: 15,
    });

    expect(history[0]).toEqual({
      id: 'public-demand-event-1',
      kind: 'public-demand-event',
      displayName: '트렌드 데스크',
      handle: '@trend_desk',
      body: 'API 요청이 빠르게 늘고 있습니다.',
      relativeTime: '1월 4일 09:00',
      appearanceProfileId: 'researcher-seo-yuna',
    });
    expect(history).toHaveLength(1);
  });

  it('marks public-event cards for blue emphasis without changing customer-review cards', () => {
    const posts = [
      {
        id: 'event-1',
        kind: 'public-demand-event' as const,
        displayName: '트렌드 데스크',
        handle: '@trend_desk',
        body: '요청이 빠르게 늘고 있습니다.',
        relativeTime: '1월 4일 09:00',
        appearanceProfileId: 'researcher-seo-yuna',
      },
      {
        id: 'review-1',
        kind: 'customer-review' as const,
        displayName: '서윤아',
        handle: '@yuna_notes',
        body: '서비스 후기입니다.',
        relativeTime: '1월 4일 09:00',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    ];

    const presentation = createCustomerSocialFeedPresentation(1280, 720, posts);

    expect(presentation.cards.map((card) => card.tone)).toEqual(['event', 'default']);
  });

  it('reports unread posts from stable identity and body while ignoring time-only refreshes', () => {
    const post = {
      id: 'event-1',
      kind: 'public-demand-event' as const,
      displayName: '트렌드 데스크',
      handle: '@trend_desk',
      body: '요청이 늘었습니다.',
      relativeTime: '1월 4일 09:00',
      appearanceProfileId: 'researcher-seo-yuna',
    };
    const readKeys = new Set([getCustomerSocialFeedPostReadKey(post)]);

    expect(hasUnreadCustomerSocialFeedPosts([post], readKeys)).toBe(false);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, relativeTime: '1월 4일 10:00' }], readKeys)).toBe(false);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, body: '요청이 더 크게 늘었습니다.' }], readKeys)).toBe(true);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, id: 'event-2' }], readKeys)).toBe(true);
  });

  it('keeps all three current customer reviews visible when event history reaches its display limit', () => {
    const history = createCustomerSocialFeedHistory({
      publicDemandEvents: Array.from({ length: 35 }, (_, index) => ({
        occurrenceId: `public-demand-event-${index}`,
        definitionId: 'viral-work-trend',
        label: 'AI 업무 활용 열풍',
        startedAt: { year: 2026, month: 1, day: 4, weekday: 'sunday' as const, hour: index },
        endsAt: { year: 2026, month: 1, day: 5, weekday: 'monday' as const, hour: index },
        demandMultiplier: 2,
        socialPost: {
          displayName: '트렌드 데스크',
          handle: '@trend_desk',
          body: 'API 요청이 빠르게 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      })),
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: {
        quality: 3,
        hallucinationRate: -1,
        generationSpeed: 1,
        contextWindow: 1,
        serverBurden: 1,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0,
        campaignPromotionBonus: 0,
        promotion: 1,
        customerCount: 10,
        demandRequestsPerDay: 20,
        processedRequestsPerDay: 20,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 0,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 10,
      availableServerCapacityPerDay: 15,
    });

    expect(history).toHaveLength(CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT);
    expect(history[0]?.id).toBe('public-demand-event-34');
    expect(history.slice(-3).map((post) => post.id)).toEqual([
      'customer-review-answer',
      'customer-review-conversation',
      'customer-review-service',
    ]);
  });

  it('removes the title header and keeps identity metadata in one row', () => {
    const statusPosts = createCustomerSocialFeedHistory({
      publicDemandEvents: [],
      dateTime: REVIEW_POSTED_AT,
      serviceModelPerformance: {
        quality: 3,
        hallucinationRate: -1,
        generationSpeed: 1,
        contextWindow: 1,
        serverBurden: 1,
      },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0,
        campaignPromotionBonus: 0,
        promotion: 1,
        customerCount: 10,
        demandRequestsPerDay: 20,
        processedRequestsPerDay: 20,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 0,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
      customerServerDemandPerDay: 10,
      availableServerCapacityPerDay: 15,
    });
    const presentation = createCustomerSocialFeedPresentation(1280, 720, statusPosts);
    const { viewport, cards } = presentation;

    expect(presentation).not.toHaveProperty('header');
    expect(cards.map((card) => card.post.id)).toEqual(statusPosts.map((post) => post.id));
    cards.forEach((card, index) => {
      expect(card.identityRow.thumbnailCenterY).toBe(card.identityRow.centerY);
      expect(card.identityRow.textY).toBe(card.identityRow.handleAndTimeY);
      expect(card.x).toBeGreaterThanOrEqual(viewport.x);
      expect(card.y).toBeGreaterThanOrEqual(viewport.y);
      expect(card.x + card.width).toBeLessThanOrEqual(viewport.x + viewport.width);
      expect(card.y + card.height).toBeLessThanOrEqual(viewport.y + viewport.height);
      if (index > 0) {
        const previous = cards[index - 1];
        expect(card.y).toBeGreaterThan(previous.y + previous.height);
      }
    });
  });

  it('clips a fourth card to the feed viewport and exposes bounded wheel scrolling', () => {
    const posts = Array.from({ length: 4 }, (_, index) => ({
      id: `post-${index}`,
      kind: 'customer-review' as const,
      displayName: '테스트 고객',
      handle: '@customer',
      body: '서비스 사용 후기입니다.',
      relativeTime: '방금',
      appearanceProfileId: 'researcher-seo-yuna',
    }));

    const top = createCustomerSocialFeedPresentation(1280, 720, posts);
    const bottom = createCustomerSocialFeedPresentation(1280, 720, posts, Number.POSITIVE_INFINITY);

    expect(top.scroll.clip).toEqual(top.viewport);
    expect(top.scroll.offset).toBe(0);
    expect(top.scroll.maxOffset).toBeGreaterThan(0);
    expect(top.scroll.thumb).not.toBeNull();
    expect(top.cards[3]!.y + top.cards[3]!.height).toBeGreaterThan(top.viewport.y + top.viewport.height);
    expect(bottom.scroll.offset).toBe(bottom.scroll.maxOffset);
    expect(getCustomerSocialFeedScrollOffsetAfterWheel(0, 100, top.scroll.maxOffset))
      .toBe(top.scroll.maxOffset);
    expect(getCustomerSocialFeedScrollOffsetAfterWheel(top.scroll.maxOffset, -100, top.scroll.maxOffset))
      .toBe(0);
  });

  it('keeps only the newest thirty SNS history entries', () => {
    const history = Array.from({ length: 35 }, (_, index) => ({
      id: `history-${index}`,
      kind: 'customer-review' as const,
      displayName: '테스트',
      handle: '@test',
      body: '테스트 게시물',
      relativeTime: '실시간',
      appearanceProfileId: 'researcher-seo-yuna',
    }));

    const capped = capCustomerSocialFeedHistory(history);

    expect(CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT).toBe(30);
    expect(capped).toHaveLength(30);
    expect(capped[0]?.id).toBe('history-0');
    expect(capped[29]?.id).toBe('history-29');
  });

  it('toggles from the launcher and closes from the launcher or Escape key', () => {
    expect(getNextCustomerSocialFeedState('closed', 'toggle')).toBe('open');
    expect(getNextCustomerSocialFeedState('open', 'toggle')).toBe('closed');
    expect(getNextCustomerSocialFeedState('open', 'close')).toBe('closed');
    expect(getNextCustomerSocialFeedState('closed', 'close')).toBe('closed');
  });

  it('closes only from an empty pointer outside the open SNS panel and launcher', () => {
    const presentation = createCustomerSocialFeedPresentation(1280, 720);
    const outside = { x: 500, y: 500 };
    const insidePanel = { x: presentation.panel.x + 10, y: presentation.panel.y + 10 };
    const insideLauncher = { x: presentation.launcher.x, y: presentation.launcher.y };

    expect(shouldCloseCustomerSocialFeedFromEmptyPointer('open', outside, 0, presentation)).toBe(true);
    expect(shouldCloseCustomerSocialFeedFromEmptyPointer('closed', outside, 0, presentation)).toBe(false);
    expect(shouldCloseCustomerSocialFeedFromEmptyPointer('open', insidePanel, 0, presentation)).toBe(false);
    expect(shouldCloseCustomerSocialFeedFromEmptyPointer('open', insideLauncher, 0, presentation)).toBe(false);
    expect(shouldCloseCustomerSocialFeedFromEmptyPointer('open', outside, 1, presentation)).toBe(false);
  });
});
