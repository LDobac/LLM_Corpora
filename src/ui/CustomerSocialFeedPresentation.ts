export const CUSTOMER_SOCIAL_LAUNCHER_MARGIN = 20;
export const CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT = 30;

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
} as const;

export type CustomerSocialFeedState = 'closed' | 'open';
export type CustomerSocialFeedAction = 'toggle' | 'close';

export interface CustomerSocialFeedTemplate {
  readonly id: string;
  readonly displayName: string;
  readonly handle: string;
  readonly body: string;
  readonly relativeTime: string;
  readonly appearanceProfileId: string;
}

export const CUSTOMER_SOCIAL_FEED_TEMPLATES: readonly CustomerSocialFeedTemplate[] = [
  {
    id: 'faster-context-response',
    displayName: '서윤아',
    handle: '@yuna_notes',
    relativeTime: '2분 전',
    body: '이번 업데이트 후 답변이 훨씬 빨라졌어요. 긴 질문도 흐름을 잘 이어가네요.',
    appearanceProfileId: 'researcher-seo-yuna',
  },
  {
    id: 'source-link-suggestion',
    displayName: '이도윤',
    handle: '@doyun_builds',
    relativeTime: '12분 전',
    body: '문서 요약은 마음에 들어요. 답변 근거를 바로 확인할 수 있으면 더 좋겠어요.',
    appearanceProfileId: 'researcher-lee-doyun',
  },
  {
    id: 'factual-error-report',
    displayName: '오민서',
    handle: '@minseo_here',
    relativeTime: '18분 전',
    body: '방금 답변에 사실과 다른 내용이 섞였어요. 중요한 내용이라 다시 확인했습니다.',
    appearanceProfileId: 'researcher-oh-minseo',
  },
] as const;

export interface CustomerSocialRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CustomerSocialCardPresentation extends CustomerSocialRectangle {
  readonly template: CustomerSocialFeedTemplate;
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
    readonly size: number;
  };
  readonly panel: CustomerSocialRectangle & { readonly radius: number };
  readonly viewport: CustomerSocialRectangle;
  readonly cards: readonly CustomerSocialCardPresentation[];
}

export function createCustomerSocialFeedPresentation(
  canvasWidth: number,
  canvasHeight: number,
  history: readonly CustomerSocialFeedTemplate[] = CUSTOMER_SOCIAL_FEED_TEMPLATES,
): CustomerSocialFeedPresentation {
  const launcherRight = canvasWidth - CUSTOMER_SOCIAL_LAUNCHER_MARGIN;
  const launcherBottom = canvasHeight - CUSTOMER_SOCIAL_LAUNCHER_MARGIN;
  const launcher = {
    x: launcherRight - CUSTOMER_SOCIAL_LAYOUT.launcherSize / 2,
    y: launcherBottom - CUSTOMER_SOCIAL_LAYOUT.launcherSize / 2,
    size: CUSTOMER_SOCIAL_LAYOUT.launcherSize,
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
  const cards = capCustomerSocialFeedHistory(history).map((template, index) => {
    const x = viewport.x;
    const y = viewport.y + index * (CUSTOMER_SOCIAL_LAYOUT.cardHeight + CUSTOMER_SOCIAL_LAYOUT.cardGap);
    const identityX = x + CUSTOMER_SOCIAL_LAYOUT.identityInset;
    const identityY = y + CUSTOMER_SOCIAL_LAYOUT.identityInset;
    const identityCenterY = identityY + CUSTOMER_SOCIAL_LAYOUT.identityHeight / 2;
    return {
      template,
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

  return { launcher, panel, viewport, cards };
}

export function capCustomerSocialFeedHistory(
  history: readonly CustomerSocialFeedTemplate[],
): readonly CustomerSocialFeedTemplate[] {
  return history.slice(0, CUSTOMER_SOCIAL_FEED_HISTORY_LIMIT);
}

export function getNextCustomerSocialFeedState(
  state: CustomerSocialFeedState,
  action: CustomerSocialFeedAction,
): CustomerSocialFeedState {
  if (action === 'close') return 'closed';
  return state === 'closed' ? 'open' : 'closed';
}
