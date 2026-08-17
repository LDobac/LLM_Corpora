import type {
  DailyGeneralCustomerHistoryEntry,
  GeneralCustomerDisplay,
} from '../game/domain/CustomerOperations';
import type { GameDate } from '../game/domain/GameTime';

export type CustomerStatusTone = 'positive' | 'negative' | 'neutral';
export type CustomerStatusInteractionTarget = 'base' | 'details';
export type CustomerStatusDetailGroup = 'promotion' | 'traffic' | 'stability';

export interface CustomerStatusInteractionState {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
  /** Explicit disclosure state for keyboard focus and touch input. */
  readonly detailsExpanded: boolean;
}

export type CustomerStatusInteractionEvent =
  | { readonly type: 'hover-enter' | 'hover-leave'; readonly target: CustomerStatusInteractionTarget }
  | { readonly type: 'toggle-details' | 'dismiss-details' };

export interface CustomerStatusBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CustomerStatusPointerTargets {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
}

export type CustomerStatusDetailRowId =
  | 'base-promotion'
  | 'word-of-mouth-promotion'
  | 'campaign-promotion'
  | 'demand'
  | 'processed'
  | 'unprocessed'
  | 'revenue'
  | 'trust'
  | 'overload-stage'
  | 'overload-hours';

export interface CustomerStatusDetailRowPresentation {
  readonly id: CustomerStatusDetailRowId;
  readonly group: CustomerStatusDetailGroup;
  readonly label: string;
  readonly value: string;
}

export interface CustomerStatusPresentationInput {
  readonly display: GeneralCustomerDisplay;
  readonly history: readonly DailyGeneralCustomerHistoryEntry[];
  readonly currentDate: GameDate;
  readonly interaction: CustomerStatusInteractionState;
}

export interface CustomerStatusPresentation {
  readonly customer: {
    readonly id: 'customers';
    readonly label: '고객';
    readonly value: string;
    readonly delta: { readonly text: string; readonly tone: CustomerStatusTone };
  };
  readonly promotion: {
    readonly id: 'promotion';
    readonly label: '홍보';
    readonly value: string;
  };
  readonly details: {
    readonly visible: boolean;
    readonly title: '고객 현황';
    readonly rows: readonly CustomerStatusDetailRowPresentation[];
  };
}

export function createCustomerStatusInteractionState(): CustomerStatusInteractionState {
  return {
    baseHovered: false,
    detailsHovered: false,
    detailsExpanded: false,
  };
}

export function isCustomerStatusDetailsVisible(interaction: CustomerStatusInteractionState): boolean {
  return interaction.baseHovered || interaction.detailsHovered || interaction.detailsExpanded;
}

export function updateCustomerStatusInteractionState(
  state: CustomerStatusInteractionState,
  event: CustomerStatusInteractionEvent,
): CustomerStatusInteractionState {
  switch (event.type) {
    case 'hover-enter':
    case 'hover-leave': {
      const hovered = event.type === 'hover-enter';
      return event.target === 'base'
        ? { ...state, baseHovered: hovered }
        : { ...state, detailsHovered: hovered };
    }
    case 'toggle-details':
      return { ...state, detailsExpanded: !state.detailsExpanded };
    case 'dismiss-details':
      return createCustomerStatusInteractionState();
  }
}

export function getCustomerStatusPointerTargets(
  point: { readonly x: number; readonly y: number },
  bounds: {
    readonly base: CustomerStatusBounds;
    readonly details: CustomerStatusBounds;
  },
  detailsVisible: boolean,
): CustomerStatusPointerTargets {
  const baseHovered = isPointInsideBounds(point, bounds.base);
  if (!detailsVisible || baseHovered) return { baseHovered, detailsHovered: false };

  const bridge = getVerticalBridge(bounds.base, bounds.details);
  return {
    baseHovered,
    detailsHovered: isPointInsideBounds(point, bounds.details)
      || (bridge !== null && isPointInsideBounds(point, bridge)),
  };
}

export function createCustomerStatusPresentation(
  input: CustomerStatusPresentationInput,
): CustomerStatusPresentation {
  const displayedCustomerCount = roundForDisplay(input.display.customerCount, 1);
  const customerDelta = roundForDisplay(
    input.display.customerCount - getOpeningCustomerCount(input.history, input.currentDate),
    1,
  );
  const deltaTone: CustomerStatusTone = customerDelta > 0
    ? 'positive'
    : customerDelta < 0 ? 'negative' : 'neutral';
  const deltaText = customerDelta === 0
    ? '0명'
    : `${customerDelta > 0 ? '+' : ''}${formatNumber(customerDelta, 1)}명`;

  return {
    customer: {
      id: 'customers',
      label: '고객',
      value: `${formatNumber(displayedCustomerCount, 1)}명`,
      delta: { text: deltaText, tone: deltaTone },
    },
    promotion: {
      id: 'promotion',
      label: '홍보',
      value: formatNumber(input.display.promotion, 3),
    },
    details: {
      visible: isCustomerStatusDetailsVisible(input.interaction),
      title: '고객 현황',
      rows: createDetailRows(input.display),
    },
  };
}

function createDetailRows(display: GeneralCustomerDisplay): readonly CustomerStatusDetailRowPresentation[] {
  return [
    { id: 'base-promotion', group: 'promotion', label: '기본 홍보', value: formatNumber(display.basePromotion, 3) },
    { id: 'word-of-mouth-promotion', group: 'promotion', label: '입소문 홍보', value: formatNumber(display.wordOfMouthPromotion, 3) },
    { id: 'campaign-promotion', group: 'promotion', label: '캠페인 홍보', value: formatNumber(display.campaignPromotionBonus, 3) },
    { id: 'demand', group: 'traffic', label: '요청 수요', value: `${formatNumber(display.demandRequestsPerDay, 1)}/일` },
    { id: 'processed', group: 'traffic', label: '처리 요청', value: `${formatNumber(display.processedRequestsPerDay, 1)}/일` },
    { id: 'unprocessed', group: 'traffic', label: '미처리 요청', value: `${formatNumber(display.unprocessedRequestsPerDay, 1)}/일` },
    { id: 'revenue', group: 'traffic', label: '일 매출', value: `${formatNumber(display.revenuePerDay, 1)} C/일` },
    { id: 'trust', group: 'stability', label: '신뢰도', value: formatNumber(display.trust, 1) },
    { id: 'overload-stage', group: 'stability', label: '과부하 단계', value: display.overloadStage === 'normal' ? '정상' : '과부하' },
    { id: 'overload-hours', group: 'stability', label: '과부하 누적', value: `${formatNumber(display.overloadConsecutiveGameHours, 1)}시간` },
  ];
}

function getOpeningCustomerCount(
  history: readonly DailyGeneralCustomerHistoryEntry[],
  currentDate: GameDate,
): number {
  let latestPriorEntry: DailyGeneralCustomerHistoryEntry | undefined;
  for (const entry of history) {
    if (compareDate(entry.date, currentDate) >= 0) continue;
    if (latestPriorEntry === undefined || compareDate(entry.date, latestPriorEntry.date) > 0) {
      latestPriorEntry = entry;
    }
  }
  return latestPriorEntry?.customerCount ?? 0;
}

function getVerticalBridge(
  first: CustomerStatusBounds,
  second: CustomerStatusBounds,
): CustomerStatusBounds | null {
  const upper = first.y <= second.y ? first : second;
  const lower = upper === first ? second : first;
  const upperBottom = upper.y + upper.height;
  const bridgeTop = upperBottom;
  const bridgeHeight = lower.y - upperBottom;
  const bridgeLeft = Math.max(first.x, second.x);
  const bridgeRight = Math.min(first.x + first.width, second.x + second.width);
  if (bridgeHeight < 0 || bridgeRight < bridgeLeft) return null;
  return { x: bridgeLeft, y: bridgeTop, width: bridgeRight - bridgeLeft, height: bridgeHeight };
}

function isPointInsideBounds(
  point: { readonly x: number; readonly y: number },
  bounds: CustomerStatusBounds,
): boolean {
  return point.x >= bounds.x
    && point.x <= bounds.x + bounds.width
    && point.y >= bounds.y
    && point.y <= bounds.y + bounds.height;
}

function compareDate(left: GameDate, right: GameDate): number {
  return left.year - right.year || left.month - right.month || left.day - right.day;
}

function roundForDisplay(value: number, maximumFractionDigits: number): number {
  const factor = 10 ** maximumFractionDigits;
  return Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor;
}

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits });
}
