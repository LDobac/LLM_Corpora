import { GAME_TEXT } from '../game/content/GameText';
import type { GeneralCustomerDisplay } from '../game/domain/CustomerOperations';
import type { CustomerSocialReviewCatalog } from '../game/domain/CustomerSocialReviews';
import type { PublicDemandEventDisplay } from '../game/domain/DemandEvents';
import type { GameDateTime } from '../game/domain/GameTime';
import type { ModelPerformanceDisplay } from '../game/domain/ModelGraph';

export const CUSTOMER_SOCIAL_LAUNCHER_MARGIN = 20;
export const CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT = 30;
export const CUSTOMER_SOCIAL_FEED_SCROLL_STEP = 132;

const CUSTOMER_SOCIAL_LAYOUT = {
  launcherSize: 56,
  panelWidth: 360,
  panelHeight: 430,
  panelGap: 12,
  panelRadius: 18,
  viewportInset: 12,
  cardHeight: 122,
  cardGap: 10,
  identityInset: 14,
  identityHeight: 42,
  thumbnailSize: 42,
  scrollbarWidth: 4,
  scrollbarInset: 2,
  minimumScrollbarThumbHeight: 36,
} as const;

export type CustomerSocialFeedState = 'closed' | 'open';
export type CustomerSocialFeedAction = 'toggle' | 'close';

export interface CustomerSocialFeedPost {
  readonly id: string;
  readonly kind: 'customer-review' | 'public-demand-event';
  readonly displayName: string;
  readonly handle: string;
  readonly body: string;
  readonly relativeTime: string;
  readonly appearanceProfileId: string;
}

export interface CustomerSocialFeedInput {
  readonly publicDemandEvents: readonly PublicDemandEventDisplay[];
  readonly dateTime: GameDateTime;
  readonly serviceModelPerformance: ModelPerformanceDisplay | null;
  readonly customers: GeneralCustomerDisplay;
  readonly customerServerDemandPerDay: number;
  readonly availableServerCapacityPerDay: number;
}

export interface CustomerSocialRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CustomerSocialCardPresentation extends CustomerSocialRectangle {
  readonly post: CustomerSocialFeedPost;
  readonly tone: 'default' | 'event';
  readonly identityRow: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly centerY: number;
    readonly thumbnailCenterX: number;
    readonly thumbnailCenterY: number;
    readonly thumbnailSize: number;
    readonly textX: number;
    readonly textY: number;
    readonly handleAndTimeY: number;
  };
  readonly bodyY: number;
}

export interface CustomerSocialFeedPresentation {
  readonly launcher: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly panel: CustomerSocialRectangle & { readonly radius: number };
  readonly viewport: CustomerSocialRectangle;
  readonly cards: readonly CustomerSocialCardPresentation[];
  readonly scroll: {
    readonly clip: CustomerSocialRectangle;
    readonly offset: number;
    readonly maxOffset: number;
    readonly contentHeight: number;
    readonly track: CustomerSocialRectangle | null;
    readonly thumb: CustomerSocialRectangle | null;
  };
}

export function createCustomerSocialControlsVisibility(input: {
  readonly workspaceOpen: boolean;
  readonly tutorialGuidanceActive: boolean;
  readonly developmentCheatsEnabled: boolean;
}): { readonly customerSocialFeed: boolean; readonly developerCheats: boolean } {
  return {
    customerSocialFeed: !input.tutorialGuidanceActive,
    developerCheats: input.developmentCheatsEnabled && !input.tutorialGuidanceActive,
  };
}

export function createCustomerSocialFeedPresentation(
  canvasWidth: number,
  canvasHeight: number,
  history: readonly CustomerSocialFeedPost[] = [],
  requestedScrollOffset = 0,
): CustomerSocialFeedPresentation {
  const launcherRight = canvasWidth - CUSTOMER_SOCIAL_LAUNCHER_MARGIN;
  const launcherBottom = canvasHeight - CUSTOMER_SOCIAL_LAUNCHER_MARGIN;
  const launcher = {
    x: launcherRight - CUSTOMER_SOCIAL_LAYOUT.launcherSize / 2,
    y: launcherBottom - CUSTOMER_SOCIAL_LAYOUT.launcherSize / 2,
    width: CUSTOMER_SOCIAL_LAYOUT.launcherSize,
    height: CUSTOMER_SOCIAL_LAYOUT.launcherSize,
  };
  const panel = {
    x: launcherRight - CUSTOMER_SOCIAL_LAYOUT.panelWidth,
    y: launcherBottom
      - CUSTOMER_SOCIAL_LAYOUT.launcherSize
      - CUSTOMER_SOCIAL_LAYOUT.panelGap
      - CUSTOMER_SOCIAL_LAYOUT.panelHeight,
    width: CUSTOMER_SOCIAL_LAYOUT.panelWidth,
    height: CUSTOMER_SOCIAL_LAYOUT.panelHeight,
    radius: CUSTOMER_SOCIAL_LAYOUT.panelRadius,
  };
  const viewport = {
    x: panel.x + CUSTOMER_SOCIAL_LAYOUT.viewportInset,
    y: panel.y + CUSTOMER_SOCIAL_LAYOUT.viewportInset,
    width: panel.width - CUSTOMER_SOCIAL_LAYOUT.viewportInset * 2,
    height: panel.height - CUSTOMER_SOCIAL_LAYOUT.viewportInset * 2,
  };
  const cards = capCustomerSocialFeedHistory(history).map((post, index) => {
    const x = viewport.x;
    const y = viewport.y + index * (CUSTOMER_SOCIAL_LAYOUT.cardHeight + CUSTOMER_SOCIAL_LAYOUT.cardGap);
    const identityX = x + CUSTOMER_SOCIAL_LAYOUT.identityInset;
    const identityY = y + CUSTOMER_SOCIAL_LAYOUT.identityInset;
    const identityCenterY = identityY + CUSTOMER_SOCIAL_LAYOUT.identityHeight / 2;
    return {
      post,
      tone: post.kind === 'public-demand-event' ? 'event' as const : 'default' as const,
      x,
      y,
      width: viewport.width,
      height: CUSTOMER_SOCIAL_LAYOUT.cardHeight,
      identityRow: {
        x: identityX,
        y: identityY,
        width: viewport.width - CUSTOMER_SOCIAL_LAYOUT.identityInset * 2,
        height: CUSTOMER_SOCIAL_LAYOUT.identityHeight,
        centerY: identityCenterY,
        thumbnailCenterX: identityX + CUSTOMER_SOCIAL_LAYOUT.thumbnailSize / 2,
        thumbnailCenterY: identityCenterY,
        thumbnailSize: CUSTOMER_SOCIAL_LAYOUT.thumbnailSize,
        textX: identityX + CUSTOMER_SOCIAL_LAYOUT.thumbnailSize + 10,
        textY: identityY + 13,
        handleAndTimeY: identityY + 13,
      },
      bodyY: identityY + CUSTOMER_SOCIAL_LAYOUT.identityHeight + 8,
    };
  });
  const contentHeight = cards.length === 0
    ? 0
    : cards[cards.length - 1]!.y + cards[cards.length - 1]!.height - viewport.y;
  const maxOffset = Math.max(0, contentHeight - viewport.height);
  const offset = clampScrollOffset(requestedScrollOffset, maxOffset);
  const track = maxOffset === 0 ? null : {
    x: viewport.x + viewport.width - CUSTOMER_SOCIAL_LAYOUT.scrollbarInset - CUSTOMER_SOCIAL_LAYOUT.scrollbarWidth,
    y: viewport.y,
    width: CUSTOMER_SOCIAL_LAYOUT.scrollbarWidth,
    height: viewport.height,
  };
  const thumbHeight = track === null ? 0 : Math.max(
    CUSTOMER_SOCIAL_LAYOUT.minimumScrollbarThumbHeight,
    track.height * (viewport.height / contentHeight),
  );
  const thumb = track === null ? null : {
    x: track.x,
    y: getCustomerSocialFeedScrollThumbY(offset, maxOffset, track.y, track.height, thumbHeight),
    width: track.width,
    height: thumbHeight,
  };

  return {
    launcher,
    panel,
    viewport,
    cards,
    scroll: { clip: viewport, offset, maxOffset, contentHeight, track, thumb },
  };
}

export function createCustomerSocialFeedHistory(
  input: CustomerSocialFeedInput,
  reviewCatalog: CustomerSocialReviewCatalog,
): readonly CustomerSocialFeedPost[] {
  const currentCustomerReviews = createCurrentCustomerReviews(input, reviewCatalog);
  const maximumEventPosts = CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT - currentCustomerReviews.length;
  const eventHistory = [...input.publicDemandEvents].reverse().slice(0, maximumEventPosts).map((event) => ({
    id: event.occurrenceId,
    kind: 'public-demand-event' as const,
    displayName: event.socialPost.displayName,
    handle: event.socialPost.handle,
    body: event.socialPost.body,
    relativeTime: GAME_TEXT.customerSocial.eventOccurredAt(
      event.startedAt.month,
      event.startedAt.day,
      event.startedAt.hour,
    ),
    appearanceProfileId: event.socialPost.appearanceProfileId,
  }));
  return [...eventHistory, ...currentCustomerReviews];
}

export function capCustomerSocialFeedHistory(
  history: readonly CustomerSocialFeedPost[],
): readonly CustomerSocialFeedPost[] {
  return history.slice(0, CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT);
}

function createCurrentCustomerReviews(
  input: CustomerSocialFeedInput,
  reviewCatalog: CustomerSocialReviewCatalog,
): readonly CustomerSocialFeedPost[] {
  const performance = input.serviceModelPerformance;
  if (performance === null || !Number.isFinite(input.customers.customerCount) || input.customers.customerCount <= 0) {
    return [];
  }
  const postedAt = GAME_TEXT.customerSocial.reviewPostedAt(
    input.dateTime.month,
    input.dateTime.day,
    input.dateTime.hour,
  );
  const answer = reviewCatalog.reviews.answer;
  const conversation = reviewCatalog.reviews.conversation;
  const service = reviewCatalog.reviews.service;

  return [
    {
      id: answer.id,
      kind: 'customer-review',
      ...answer.author,
      relativeTime: postedAt,
      body: createAnswerReview(performance, reviewCatalog),
    },
    {
      id: conversation.id,
      kind: 'customer-review',
      ...conversation.author,
      relativeTime: postedAt,
      body: createConversationReview(performance, reviewCatalog),
    },
    {
      id: service.id,
      kind: 'customer-review',
      ...service.author,
      relativeTime: postedAt,
      body: createServiceReview(input, reviewCatalog),
    },
  ];
}

function createAnswerReview(
  performance: ModelPerformanceDisplay,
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
  performance: ModelPerformanceDisplay,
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
  input: CustomerSocialFeedInput,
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

export function getCustomerSocialFeedScrollOffsetAfterWheel(
  currentOffset: number,
  wheelDeltaY: number,
  maxOffset: number,
): number {
  const boundedCurrent = clampScrollOffset(currentOffset, maxOffset);
  if (!Number.isFinite(wheelDeltaY) || wheelDeltaY === 0) return boundedCurrent;
  return clampScrollOffset(
    boundedCurrent + Math.sign(wheelDeltaY) * CUSTOMER_SOCIAL_FEED_SCROLL_STEP,
    maxOffset,
  );
}

export function getCustomerSocialFeedScrollThumbY(
  offset: number,
  maxOffset: number,
  trackY: number,
  trackHeight: number,
  thumbHeight: number,
): number {
  if (maxOffset <= 0) return trackY;
  return trackY + clampScrollOffset(offset, maxOffset) / maxOffset * Math.max(0, trackHeight - thumbHeight);
}

function clampScrollOffset(offset: number, maxOffset: number): number {
  const maximum = Number.isFinite(maxOffset) ? Math.max(0, maxOffset) : 0;
  if (offset === Number.POSITIVE_INFINITY) return maximum;
  if (!Number.isFinite(offset)) return 0;
  return Math.min(maximum, Math.max(0, offset));
}

export function getNextCustomerSocialFeedState(
  state: CustomerSocialFeedState,
  action: CustomerSocialFeedAction,
): CustomerSocialFeedState {
  if (action === 'close') return 'closed';
  return state === 'closed' ? 'open' : 'closed';
}

export function getCustomerSocialFeedPostReadKey(post: CustomerSocialFeedPost): string {
  return `${post.kind}:${post.id}:${post.body}`;
}

export function hasUnreadCustomerSocialFeedPosts(
  posts: readonly CustomerSocialFeedPost[],
  readPostKeys: ReadonlySet<string>,
): boolean {
  return posts.some((post) => !readPostKeys.has(getCustomerSocialFeedPostReadKey(post)));
}

export function shouldCloseCustomerSocialFeedFromEmptyPointer(
  state: CustomerSocialFeedState,
  point: { readonly x: number; readonly y: number },
  interactiveTargetCount: number,
  presentation: Pick<CustomerSocialFeedPresentation, 'panel' | 'launcher'>,
): boolean {
  if (state !== 'open' || interactiveTargetCount > 0) return false;
  const launcherBounds = {
    x: presentation.launcher.x - presentation.launcher.width / 2,
    y: presentation.launcher.y - presentation.launcher.height / 2,
    width: presentation.launcher.width,
    height: presentation.launcher.height,
  };
  return !isPointInsideCustomerSocialRectangle(point, presentation.panel)
    && !isPointInsideCustomerSocialRectangle(point, launcherBounds);
}

function isPointInsideCustomerSocialRectangle(
  point: { readonly x: number; readonly y: number },
  rectangle: CustomerSocialRectangle,
): boolean {
  return point.x >= rectangle.x
    && point.x <= rectangle.x + rectangle.width
    && point.y >= rectangle.y
    && point.y <= rectangle.y + rectangle.height;
}
