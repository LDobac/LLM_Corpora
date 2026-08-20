import type { GeneralCustomerDisplay } from '../game/domain/CustomerOperations';

export type CustomerStatusInteractionTarget = 'base' | 'details';
export type CustomerStatusDetailGroup = 'traffic' | 'stability';
export type CustomerServerUsageTone = 'safe' | 'warning' | 'danger';

export const CUSTOMER_SERVER_USAGE_THRESHOLDS = {
  warning: 0.6,
  danger: 0.8,
} as const;

export const CUSTOMER_SERVER_USAGE_GRADIENTS = {
  safe: { start: 0x2f8f62, end: 0x60c783 },
  warning: { start: 0xe8c547, end: 0xf2a93b },
  danger: { start: 0xe56b5d, end: 0xbd3545 },
} as const;

export const CUSTOMER_SERVER_USAGE_GRADIENT_SEGMENTS = 24;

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
  readonly serverDemandPerDay: number;
  readonly availableServerCapacityPerDay: number;
  readonly interaction: CustomerStatusInteractionState;
}

export interface CustomerStatusPresentation {
  readonly customer: {
    readonly id: 'customers';
    readonly label: '고객';
    readonly value: string;
  };
  readonly serverUsage: {
    readonly ratio: number;
    readonly fillRatio: number;
    readonly tone: CustomerServerUsageTone;
    readonly gradientStart: number;
    readonly gradientEnd: number;
    readonly gradientColors: readonly number[];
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

  return {
    customer: {
      id: 'customers',
      label: '고객',
      value: `${formatNumber(displayedCustomerCount, 1)}명`,
    },
    serverUsage: createCustomerServerUsagePresentation(
      input.serverDemandPerDay,
      input.availableServerCapacityPerDay,
    ),
    details: {
      visible: isCustomerStatusDetailsVisible(input.interaction),
      title: '고객 현황',
      rows: createDetailRows(input.display),
    },
  };
}

function createCustomerServerUsagePresentation(
  serverDemandPerDay: number,
  availableServerCapacityPerDay: number,
): CustomerStatusPresentation['serverUsage'] {
  const demand = Number.isFinite(serverDemandPerDay) ? Math.max(0, serverDemandPerDay) : 0;
  const capacity = Number.isFinite(availableServerCapacityPerDay) ? Math.max(0, availableServerCapacityPerDay) : 0;
  const ratio = capacity === 0 ? (demand === 0 ? 0 : Number.POSITIVE_INFINITY) : demand / capacity;
  const fillRatio = Math.min(1, ratio);
  const tone: CustomerServerUsageTone = ratio < CUSTOMER_SERVER_USAGE_THRESHOLDS.warning
    ? 'safe'
    : ratio <= CUSTOMER_SERVER_USAGE_THRESHOLDS.danger ? 'warning' : 'danger';
  const gradient = CUSTOMER_SERVER_USAGE_GRADIENTS[tone];
  return {
    ratio,
    fillRatio,
    tone,
    gradientStart: gradient.start,
    gradientEnd: gradient.end,
    gradientColors: Array.from(
      { length: CUSTOMER_SERVER_USAGE_GRADIENT_SEGMENTS },
      (_, index) => interpolateColor(
        gradient.start,
        gradient.end,
        index / (CUSTOMER_SERVER_USAGE_GRADIENT_SEGMENTS - 1),
      ),
    ),
  };
}

function createDetailRows(display: GeneralCustomerDisplay): readonly CustomerStatusDetailRowPresentation[] {
  return [
    { id: 'demand', group: 'traffic', label: '요청 수요', value: `${formatNumber(display.demandRequestsPerDay, 1)}/일` },
    { id: 'processed', group: 'traffic', label: '처리 요청', value: `${formatNumber(display.processedRequestsPerDay, 1)}/일` },
    { id: 'unprocessed', group: 'traffic', label: '미처리 요청', value: `${formatNumber(display.unprocessedRequestsPerDay, 1)}/일` },
    { id: 'revenue', group: 'traffic', label: '일 매출', value: `${formatNumber(display.revenuePerDay, 1)} C/일` },
    { id: 'trust', group: 'stability', label: '신뢰도', value: formatNumber(display.trust, 1) },
    { id: 'overload-stage', group: 'stability', label: '과부하 단계', value: display.overloadStage === 'normal' ? '정상' : '과부하' },
    { id: 'overload-hours', group: 'stability', label: '과부하 누적', value: `${formatNumber(display.overloadConsecutiveGameHours, 1)}시간` },
  ];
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

function roundForDisplay(value: number, maximumFractionDigits: number): number {
  const factor = 10 ** maximumFractionDigits;
  return Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor;
}

function formatNumber(value: number, maximumFractionDigits: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits });
}

function interpolateColor(start: number, end: number, ratio: number): number {
  const red = interpolateChannel(start >> 16, end >> 16, ratio);
  const green = interpolateChannel(start >> 8, end >> 8, ratio);
  const blue = interpolateChannel(start, end, ratio);
  return (red << 16) | (green << 8) | blue;
}

function interpolateChannel(start: number, end: number, ratio: number): number {
  return Math.round((start & 0xff) + ((end & 0xff) - (start & 0xff)) * ratio);
}
