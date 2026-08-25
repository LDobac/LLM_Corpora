import { describe, expect, it } from 'vitest';
import manifestRaw from '../../public/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.manifest.json?raw';
import {
  parseCharacterThumbnailPackage,
  resolveCharacterThumbnail,
} from '../game/assets/CharacterThumbnailPackage';
import type { CustomerSocialReviewOccurrence } from '../game/domain/CustomerSocialReviews';
import type { PublicDemandEventDisplay } from '../game/domain/DemandEvents';
import {
  CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT,
  CUSTOMER_SOCIAL_LAUNCHER_MARGIN,
  capCustomerSocialFeedHistory,
  createCustomerSocialControlsVisibility,
  createCustomerSocialFeedHistory,
  createCustomerSocialFeedPresentation,
  getCustomerSocialFeedPostReadKey,
  getCustomerSocialFeedScrollOffsetAfterWheel,
  getReconciledCustomerSocialFeedReadKeys,
  getNextCustomerSocialFeedState,
  hasUnreadCustomerSocialFeedPosts,
  shouldCloseCustomerSocialFeedFromEmptyPointer,
} from './CustomerSocialFeedPresentation';

const POSTED_AT = {
  year: 2026,
  month: 1,
  day: 4,
  weekday: 'sunday' as const,
  hour: 9,
};

function createReview(
  overrides: Partial<CustomerSocialReviewOccurrence> = {},
): CustomerSocialReviewOccurrence {
  const kind = overrides.kind ?? 'answer';
  const sequence = overrides.sequence ?? 0;
  return {
    occurrenceId: `customer-review-${sequence + 1}`,
    sequence,
    definitionId: `customer-review-${kind}`,
    kind,
    postedAt: POSTED_AT,
    socialPost: {
      displayName: '서윤아',
      handle: '@yuna_notes',
      body: '서비스를 사용한 실제 후기입니다.',
      appearanceProfileId: 'researcher-seo-yuna',
    },
    ...overrides,
  };
}

function createPublicEvent(
  overrides: Partial<PublicDemandEventDisplay> = {},
): PublicDemandEventDisplay {
  return {
    occurrenceId: 'public-demand-event-1',
    definitionId: 'viral-work-trend',
    label: 'AI 업무 활용 열풍',
    startedAt: POSTED_AT,
    endsAt: { ...POSTED_AT, day: 6, weekday: 'tuesday' },
    demandMultiplier: 2,
    socialPost: {
      displayName: '트렌드 데스크',
      handle: '@trend_desk',
      body: 'API 요청이 빠르게 늘고 있습니다.',
      appearanceProfileId: 'researcher-seo-yuna',
    },
    ...overrides,
  };
}

describe('customer social feed presentation', () => {
  it('uses a circular SNS launcher at the bottom-right boundary', () => {
    const presentation = createCustomerSocialFeedPresentation(1280, 720);

    expect(presentation.launcher.width).toBe(56);
    expect(presentation.launcher.height).toBe(presentation.launcher.width);
    expect(presentation.launcher.x + presentation.launcher.width / 2).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.launcher.y + presentation.launcher.height / 2).toBe(720 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.x + presentation.panel.width).toBe(1280 - CUSTOMER_SOCIAL_LAUNCHER_MARGIN);
    expect(presentation.panel.y + presentation.panel.height)
      .toBeLessThan(presentation.launcher.y - presentation.launcher.height / 2);
  });

  it('keeps SNS and developer cheat controls visible above an open workspace', () => {
    expect(createCustomerSocialControlsVisibility({
      workspaceOpen: true,
      tutorialGuidanceActive: false,
      developmentCheatsEnabled: true,
    })).toEqual({ customerSocialFeed: true, developerCheats: true });
  });

  it('projects accumulated review occurrences without regenerating their identity, body, or time', () => {
    const thumbnails = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const reviews = [
      createReview({
        occurrenceId: 'customer-review-1',
        sequence: 0,
        postedAt: { ...POSTED_AT, hour: 8 },
        socialPost: {
          displayName: '첫 고객',
          handle: '@first_customer',
          body: '먼저 남긴 후기입니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      }),
      createReview({
        occurrenceId: 'customer-review-2',
        sequence: 1,
        kind: 'conversation',
        postedAt: { ...POSTED_AT, hour: 9 },
        socialPost: {
          displayName: '다음 고객',
          handle: '@next_customer',
          body: '나중에 남긴 후기입니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        },
      }),
    ];

    const history = createCustomerSocialFeedHistory({ customerReviews: reviews, publicDemandEvents: [] });

    expect(history).toEqual([
      {
        id: 'customer-review-2',
        kind: 'customer-review',
        displayName: '다음 고객',
        handle: '@next_customer',
        body: '나중에 남긴 후기입니다.',
        relativeTime: '1월 4일 09:00',
        appearanceProfileId: 'researcher-seo-yuna',
      },
      {
        id: 'customer-review-1',
        kind: 'customer-review',
        displayName: '첫 고객',
        handle: '@first_customer',
        body: '먼저 남긴 후기입니다.',
        relativeTime: '1월 4일 08:00',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    ]);
    history.forEach((post) => {
      expect(resolveCharacterThumbnail(thumbnails, post.appearanceProfileId).textureKey)
        .toContain(post.appearanceProfileId);
    });
  });

  it('merges reviews and public events by their immutable occurrence time newest-first', () => {
    const history = createCustomerSocialFeedHistory({
      customerReviews: [
        createReview({ occurrenceId: 'review-08', sequence: 0, postedAt: { ...POSTED_AT, hour: 8 } }),
        createReview({ occurrenceId: 'review-10', sequence: 1, postedAt: { ...POSTED_AT, hour: 10 } }),
      ],
      publicDemandEvents: [
        createPublicEvent({ occurrenceId: 'event-09', startedAt: { ...POSTED_AT, hour: 9 } }),
      ],
    });

    expect(history.map((post) => post.id)).toEqual(['review-10', 'event-09', 'review-08']);
    expect(history.map((post) => post.relativeTime)).toEqual([
      '1월 4일 10:00',
      '1월 4일 09:00',
      '1월 4일 08:00',
    ]);
  });

  it('orders equal-time public events first and reviews by kind then descending sequence', () => {
    const history = createCustomerSocialFeedHistory({
      customerReviews: [
        createReview({ occurrenceId: 'service-8', sequence: 8, kind: 'service' }),
        createReview({ occurrenceId: 'answer-0', sequence: 0, kind: 'answer' }),
        createReview({ occurrenceId: 'conversation-7', sequence: 7, kind: 'conversation' }),
        createReview({ occurrenceId: 'answer-6', sequence: 6, kind: 'answer' }),
      ],
      publicDemandEvents: [createPublicEvent({ occurrenceId: 'event-at-same-time' })],
    });

    expect(history.map((post) => post.id)).toEqual([
      'event-at-same-time',
      'answer-6',
      'answer-0',
      'conversation-7',
      'service-8',
    ]);
  });

  it('keeps distinct accumulated occurrences even when their review body repeats', () => {
    const repeatedBody = '같은 상태에서 반복해서 남긴 후기입니다.';
    const baseSocialPost = createReview().socialPost;
    const history = createCustomerSocialFeedHistory({
      customerReviews: [
        createReview({
          occurrenceId: 'review-1',
          sequence: 0,
          socialPost: { ...baseSocialPost, body: repeatedBody },
        }),
        createReview({
          occurrenceId: 'review-2',
          sequence: 1,
          socialPost: { ...baseSocialPost, body: repeatedBody },
        }),
      ],
      publicDemandEvents: [],
    });
    const readKeys = new Set([getCustomerSocialFeedPostReadKey(history[0]!)]);

    expect(history.map((post) => post.id)).toEqual(['review-2', 'review-1']);
    expect(history.map((post) => post.body)).toEqual([repeatedBody, repeatedBody]);
    expect(hasUnreadCustomerSocialFeedPosts(history, readKeys)).toBe(true);
  });

  it('caps the merged feed to the newest thirty occurrences without reserving review slots', () => {
    const reviews = Array.from({ length: 20 }, (_, index) => createReview({
      occurrenceId: `review-${index}`,
      sequence: index,
      postedAt: { ...POSTED_AT, day: 3, weekday: 'saturday', hour: index },
    }));
    const publicDemandEvents = Array.from({ length: 20 }, (_, index) => createPublicEvent({
      occurrenceId: `event-${index}`,
      startedAt: { ...POSTED_AT, day: 4, hour: index },
    }));

    const history = createCustomerSocialFeedHistory({ customerReviews: reviews, publicDemandEvents });

    expect(history).toHaveLength(CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT);
    expect(history.slice(0, 20).every((post) => post.kind === 'public-demand-event')).toBe(true);
    expect(history.slice(20).map((post) => post.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `review-${19 - index}`),
    );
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

  it('uses occurrence identity for unread posts while ignoring time-only display changes', () => {
    const post = {
      id: 'review-1',
      kind: 'customer-review' as const,
      displayName: '테스트 고객',
      handle: '@customer',
      body: '반복될 수 있는 후기입니다.',
      relativeTime: '1월 4일 09:00',
      appearanceProfileId: 'researcher-seo-yuna',
    };
    const readKeys = new Set([getCustomerSocialFeedPostReadKey(post)]);

    expect(hasUnreadCustomerSocialFeedPosts([post], readKeys)).toBe(false);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, relativeTime: '1월 4일 10:00' }], readKeys)).toBe(false);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, body: '표시 문구만 바뀐 같은 occurrence' }], readKeys)).toBe(false);
    expect(hasUnreadCustomerSocialFeedPosts([{ ...post, id: 'review-2' }], readKeys)).toBe(true);
  });

  it('prunes expired read identities and marks only the current bounded feed when open', () => {
    const posts = ['review-2', 'review-3'].map((id) => ({
      id,
      kind: 'customer-review' as const,
      displayName: '테스트 고객',
      handle: '@customer',
      body: '서비스 사용 후기입니다.',
      relativeTime: '1월 4일 09:00',
      appearanceProfileId: 'researcher-seo-yuna',
    }));
    const retainedKey = getCustomerSocialFeedPostReadKey(posts[0]!);
    const expiredKey = getCustomerSocialFeedPostReadKey({ ...posts[0]!, id: 'review-1' });

    expect([...getReconciledCustomerSocialFeedReadKeys(posts, new Set([retainedKey, expiredKey]), false)])
      .toEqual([retainedKey]);
    expect([...getReconciledCustomerSocialFeedReadKeys(posts, new Set([expiredKey]), true)])
      .toEqual(posts.map(getCustomerSocialFeedPostReadKey));
  });

  it('removes the title header and keeps three identity rows inside the viewport', () => {
    const posts = Array.from({ length: 3 }, (_, index) => ({
      id: `review-${index}`,
      kind: 'customer-review' as const,
      displayName: '테스트 고객',
      handle: '@customer',
      body: '서비스 사용 후기입니다.',
      relativeTime: '1월 4일 09:00',
      appearanceProfileId: 'researcher-seo-yuna',
    }));
    const presentation = createCustomerSocialFeedPresentation(1280, 720, posts);
    const { viewport, cards } = presentation;

    expect(presentation).not.toHaveProperty('header');
    cards.forEach((card, index) => {
      expect(card.identityRow.thumbnailCenterY).toBe(card.identityRow.centerY);
      expect(card.identityRow.textY).toBe(card.identityRow.handleAndTimeY);
      expect(card.x).toBeGreaterThanOrEqual(viewport.x);
      expect(card.y).toBeGreaterThanOrEqual(viewport.y);
      expect(card.x + card.width).toBeLessThanOrEqual(viewport.x + viewport.width);
      expect(card.y + card.height).toBeLessThanOrEqual(viewport.y + viewport.height);
      if (index > 0) expect(card.y).toBeGreaterThan(cards[index - 1]!.y + cards[index - 1]!.height);
    });
  });

  it('clips a fourth card, scrolls within bounds, and reopens at the top', () => {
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
    const reopened = createCustomerSocialFeedPresentation(1280, 720, posts);

    expect(top.scroll.clip).toEqual(top.viewport);
    expect(top.scroll.offset).toBe(0);
    expect(top.scroll.maxOffset).toBeGreaterThan(0);
    expect(top.scroll.thumb).not.toBeNull();
    expect(top.cards[3]!.y + top.cards[3]!.height).toBeGreaterThan(top.viewport.y + top.viewport.height);
    expect(bottom.scroll.offset).toBe(bottom.scroll.maxOffset);
    expect(reopened.scroll.offset).toBe(0);
    expect(getCustomerSocialFeedScrollOffsetAfterWheel(0, 100, top.scroll.maxOffset))
      .toBe(top.scroll.maxOffset);
    expect(getCustomerSocialFeedScrollOffsetAfterWheel(top.scroll.maxOffset, -100, top.scroll.maxOffset))
      .toBe(0);
  });

  it('keeps only the first thirty already newest-first presentation entries', () => {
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
