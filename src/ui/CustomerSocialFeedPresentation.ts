import { GAME_TEXT } from '../game/content/GameText';
import type { CustomerSocialReviewOccurrence } from '../game/domain/CustomerSocialReviews';
import type { PublicDemandEventDisplay } from '../game/domain/DemandEvents';
import { getGameDateTimeOrdinalHours, type GameDateTime } from '../game/domain/GameTime';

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
  readonly customerReviews: readonly CustomerSocialReviewOccurrence[];
  readonly publicDemandEvents: readonly PublicDemandEventDisplay[];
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
): readonly CustomerSocialFeedPost[] {
  const sortablePosts: SortableCustomerSocialFeedPost[] = [
    ...input.customerReviews.map(createSortableCustomerReview),
    ...input.publicDemandEvents.map(createSortablePublicDemandEvent),
  ];
  sortablePosts.sort(compareCustomerSocialFeedPosts);
  return capCustomerSocialFeedHistory(sortablePosts.map(({ post }) => post));
}

export function capCustomerSocialFeedHistory(
  history: readonly CustomerSocialFeedPost[],
): readonly CustomerSocialFeedPost[] {
  return history.slice(0, CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT);
}

interface SortableCustomerSocialFeedPost {
  readonly post: CustomerSocialFeedPost;
  readonly occurredAt: GameDateTime;
  readonly source: 'customer-review' | 'public-demand-event';
  readonly reviewKind: CustomerSocialReviewOccurrence['kind'] | null;
  readonly sequence: number;
}

const CUSTOMER_REVIEW_KIND_ORDER: Readonly<Record<CustomerSocialReviewOccurrence['kind'], number>> = {
  answer: 0,
  conversation: 1,
  service: 2,
};

function createSortableCustomerReview(
  occurrence: CustomerSocialReviewOccurrence,
): SortableCustomerSocialFeedPost {
  return {
    occurredAt: occurrence.postedAt,
    source: 'customer-review',
    reviewKind: occurrence.kind,
    sequence: occurrence.sequence,
    post: {
      id: occurrence.occurrenceId,
      kind: 'customer-review',
      ...occurrence.socialPost,
      relativeTime: GAME_TEXT.customerSocial.reviewPostedAt(
        occurrence.postedAt.month,
        occurrence.postedAt.day,
        occurrence.postedAt.hour,
      ),
    },
  };
}

function createSortablePublicDemandEvent(
  occurrence: PublicDemandEventDisplay,
): SortableCustomerSocialFeedPost {
  return {
    occurredAt: occurrence.startedAt,
    source: 'public-demand-event',
    reviewKind: null,
    sequence: -1,
    post: {
      id: occurrence.occurrenceId,
      kind: 'public-demand-event',
      ...occurrence.socialPost,
      relativeTime: GAME_TEXT.customerSocial.eventOccurredAt(
        occurrence.startedAt.month,
        occurrence.startedAt.day,
        occurrence.startedAt.hour,
      ),
    },
  };
}

function compareCustomerSocialFeedPosts(
  left: SortableCustomerSocialFeedPost,
  right: SortableCustomerSocialFeedPost,
): number {
  const timeDifference = getGameDateTimeOrdinalHours(right.occurredAt)
    - getGameDateTimeOrdinalHours(left.occurredAt);
  if (timeDifference !== 0) return timeDifference;

  if (left.source !== right.source) {
    return left.source === 'public-demand-event' ? -1 : 1;
  }
  if (left.reviewKind !== null && right.reviewKind !== null) {
    const kindDifference = CUSTOMER_REVIEW_KIND_ORDER[left.reviewKind]
      - CUSTOMER_REVIEW_KIND_ORDER[right.reviewKind];
    if (kindDifference !== 0) return kindDifference;
    const sequenceDifference = right.sequence - left.sequence;
    if (sequenceDifference !== 0) return sequenceDifference;
  }
  return right.post.id.localeCompare(left.post.id);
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
  return `${post.kind}:${post.id}`;
}

export function getReconciledCustomerSocialFeedReadKeys(
  posts: readonly CustomerSocialFeedPost[],
  readPostKeys: ReadonlySet<string>,
  markVisiblePostsRead: boolean,
): ReadonlySet<string> {
  const currentPostKeys = posts.map(getCustomerSocialFeedPostReadKey);
  if (markVisiblePostsRead) return new Set(currentPostKeys);
  const currentPostKeySet = new Set(currentPostKeys);
  return new Set([...readPostKeys].filter((key) => currentPostKeySet.has(key)));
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
