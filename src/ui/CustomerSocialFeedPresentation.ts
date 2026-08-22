import { GAME_TEXT } from '../game/content/GameText';
import type { GeneralCustomerDisplay } from '../game/domain/CustomerOperations';
import type { PublicDemandEventDisplay } from '../game/domain/DemandEvents';
import type { GameDateTime } from '../game/domain/GameTime';
import type { ModelPerformanceDisplay } from '../game/domain/ModelGraph';

export const CUSTOMER_SOCIAL_LAUNCHER_MARGIN = 20;
export const CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT = 30;
export const CUSTOMER_SOCIAL_FEED_SCROLL_STEP = 132;

const CUSTOMER_SOCIAL_LAYOUT = {
  launcherWidth: 240,
  launcherHeight: 48,
  launcherIconInset: 28,
  launcherChevronInset: 24,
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
  readonly displayName: string;
  readonly handle: string;
  readonly body: string;
  readonly relativeTime: string;
  readonly appearanceProfileId: string;
}

const CUSTOMER_SOCIAL_REVIEW_AUTHORS = {
  answer: {
    displayName: '서윤아',
    handle: '@yuna_notes',
    appearanceProfileId: 'researcher-seo-yuna',
  },
  conversation: {
    displayName: '이도윤',
    handle: '@doyun_builds',
    appearanceProfileId: 'researcher-lee-doyun',
  },
  service: {
    displayName: '오민서',
    handle: '@minseo_here',
    appearanceProfileId: 'researcher-oh-minseo',
  },
} as const;

const CUSTOMER_SOCIAL_REVIEW_THRESHOLDS = {
  quality: { positive: 6, negative: 2 },
  hallucinationRate: { positive: -2, negative: 1 },
  generationSpeed: { positive: 2, negative: 0 },
  contextWindow: { positive: 3, negative: 1 },
  trust: { positive: 70, negative: 40 },
  severeUnprocessedRatio: 0.2,
  congestedServerUsageRatio: 0.8,
} as const;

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
    readonly iconOffsetX: number;
    readonly chevronOffsetX: number;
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
    x: launcherRight - CUSTOMER_SOCIAL_LAYOUT.launcherWidth / 2,
    y: launcherBottom - CUSTOMER_SOCIAL_LAYOUT.launcherHeight / 2,
    width: CUSTOMER_SOCIAL_LAYOUT.launcherWidth,
    height: CUSTOMER_SOCIAL_LAYOUT.launcherHeight,
    iconOffsetX: -CUSTOMER_SOCIAL_LAYOUT.launcherWidth / 2 + CUSTOMER_SOCIAL_LAYOUT.launcherIconInset,
    chevronOffsetX: CUSTOMER_SOCIAL_LAYOUT.launcherWidth / 2 - CUSTOMER_SOCIAL_LAYOUT.launcherChevronInset,
  };
  const panel = {
    x: launcherRight - CUSTOMER_SOCIAL_LAYOUT.panelWidth,
    y: launcherBottom
      - CUSTOMER_SOCIAL_LAYOUT.launcherHeight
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
  const currentCustomerReviews = createCurrentCustomerReviews(input);
  const maximumEventPosts = CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT - currentCustomerReviews.length;
  const eventHistory = [...input.publicDemandEvents].reverse().slice(0, maximumEventPosts).map((event) => ({
    id: event.occurrenceId,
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

function createCurrentCustomerReviews(input: CustomerSocialFeedInput): readonly CustomerSocialFeedPost[] {
  const performance = input.serviceModelPerformance;
  if (performance === null || !Number.isFinite(input.customers.customerCount) || input.customers.customerCount <= 0) {
    return [];
  }
  const postedAt = GAME_TEXT.customerSocial.reviewPostedAt(
    input.dateTime.month,
    input.dateTime.day,
    input.dateTime.hour,
  );

  return [
    {
      id: 'customer-review-answer',
      ...CUSTOMER_SOCIAL_REVIEW_AUTHORS.answer,
      relativeTime: postedAt,
      body: createAnswerReview(performance),
    },
    {
      id: 'customer-review-conversation',
      ...CUSTOMER_SOCIAL_REVIEW_AUTHORS.conversation,
      relativeTime: postedAt,
      body: createConversationReview(performance),
    },
    {
      id: 'customer-review-service',
      ...CUSTOMER_SOCIAL_REVIEW_AUTHORS.service,
      relativeTime: postedAt,
      body: createServiceReview(input),
    },
  ];
}

function createAnswerReview(performance: ModelPerformanceDisplay): string {
  const quality = performance.quality;
  const hallucination = performance.hallucinationRate;
  if (quality >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.quality.positive
    && hallucination <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.hallucinationRate.positive) {
    return '질문 의도를 잘 알아듣고 답도 정확해서 요즘 자주 쓰고 있어요.';
  }
  if (quality <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.quality.negative
    && hallucination >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.hallucinationRate.negative) {
    return '질문과 엇나간 답에 사실과 다른 내용까지 섞여서 아쉬웠어요.';
  }
  if (hallucination >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.hallucinationRate.negative) {
    return '답변은 그럴듯한데 사실과 다른 내용이 섞일 때가 있어요.';
  }
  if (quality <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.quality.negative) {
    return '질문 의도를 놓칠 때가 있어 원하는 답을 받으려면 다시 물어봐야 해요.';
  }
  if (quality >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.quality.positive) {
    return '질문의 요점을 잘 짚어줘서 복잡한 내용도 정리하기 편했어요.';
  }
  if (hallucination <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.hallucinationRate.positive) {
    return '중요한 내용을 물어봐도 사실관계가 꽤 믿을 만했어요.';
  }
  return '답변은 대체로 괜찮았지만 중요한 내용은 한 번 더 확인해봤어요.';
}

function createConversationReview(performance: ModelPerformanceDisplay): string {
  const speed = performance.generationSpeed;
  const context = performance.contextWindow;
  if (speed >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.generationSpeed.positive
    && context >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.contextWindow.positive) {
    return '답변이 금방 오고 긴 대화에서도 앞에서 나눈 이야기를 잘 이어가네요.';
  }
  if (speed <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.generationSpeed.negative
    && context <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.contextWindow.negative) {
    return '답이 늦게 오고 대화가 길어지면 앞에서 한 말을 자주 놓쳐요.';
  }
  if (speed <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.generationSpeed.negative) {
    return '답변을 받기까지 기다리는 시간이 조금 길어요.';
  }
  if (context <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.contextWindow.negative) {
    return '대화가 길어지면 앞에서 말한 내용을 놓칠 때가 있어요.';
  }
  if (speed >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.generationSpeed.positive) {
    return '질문을 보내면 답변이 금방 와서 흐름이 끊기지 않아 좋아요.';
  }
  if (context >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.contextWindow.positive) {
    return '여러 번 이어서 물어봐도 앞에서 나눈 이야기를 잘 기억하네요.';
  }
  return '몇 번 이어서 물어봐도 무난하게 대화를 이어갈 수 있었어요.';
}

function createServiceReview(input: CustomerSocialFeedInput): string {
  const demand = positiveFinite(input.customers.demandRequestsPerDay);
  const unprocessed = positiveFinite(input.customers.unprocessedRequestsPerDay);
  const unprocessedRatio = demand === 0 ? 0 : unprocessed / demand;
  const serverDemand = positiveFinite(input.customerServerDemandPerDay);
  const serverCapacity = positiveFinite(input.availableServerCapacityPerDay);
  const serverUsageRatio = serverCapacity === 0
    ? (serverDemand === 0 ? 0 : Number.POSITIVE_INFINITY)
    : serverDemand / serverCapacity;

  if (input.customers.overloadStage !== 'normal'
    || unprocessedRatio >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.severeUnprocessedRatio) {
    return '요즘 요청이 몰리는지 답변을 못 받거나 한참 기다릴 때가 있어요.';
  }
  if (serverUsageRatio > CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.congestedServerUsageRatio) {
    return '요즘 이용자가 몰리는지 붐빌 때는 답변이 조금 늦어져요.';
  }
  if (input.customers.trust >= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.trust.positive) {
    return '언제 써도 안정적이라 중요한 작업에도 안심하고 이용하고 있어요.';
  }
  if (input.customers.trust <= CUSTOMER_SOCIAL_REVIEW_THRESHOLDS.trust.negative) {
    return '간단한 일에는 쓰지만 중요한 작업을 맡기기엔 아직 불안해요.';
  }
  return '대체로 잘 되지만 중요한 내용은 결과를 한 번 더 확인하고 있어요.';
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
