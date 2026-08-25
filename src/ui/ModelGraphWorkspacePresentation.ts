import { GAME_TEXT } from '../game/content/GameText';
import type {
  ModelApplyDisabledReason,
  ModelBlockDefinition,
  ModelBlockStats,
  ModelPerformanceDisplay,
  ModelSlotDefinition,
} from '../game/domain/ModelGraph';
import { UI_THEME } from './UiTheme';
import {
  ACTION_ALERT_EDGE_GAP,
  ACTION_ALERT_SCREEN_MARGIN,
  ACTION_ALERT_SIZE,
  ACTION_ALERT_TIMING,
  getActionAlertLayout,
} from './ActionAlertPresentation';
import { getClippedLocalRectangle, type LocalRectangle, type ViewportRectangle } from './ViewportClipping';

export interface ModelGraphRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ModelGraphPoint {
  readonly x: number;
  readonly y: number;
}

export interface ModelGraphPan {
  readonly x: number;
  readonly y: number;
}

export interface ModelGraphMainNodeLayout extends ModelGraphRectangle {
  readonly slotId: string;
  readonly ports: readonly {
    readonly side: 'top' | 'bottom';
    readonly x: number;
    readonly y: number;
  }[];
}

export interface ModelGraphMainNodeTextLayout extends ModelGraphRectangle {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly lineSpacing: number;
  readonly maxLines: number;
}

export interface ModelGraphMainNodeContentLayout {
  readonly title: ModelGraphMainNodeTextLayout;
  readonly body: ModelGraphMainNodeTextLayout;
  readonly stats: readonly ModelGraphMainNodeTextLayout[];
}

export interface ModelGraphBlockCardContentLayout {
  readonly title: ModelGraphMainNodeTextLayout;
  readonly stats: readonly [ModelGraphMainNodeTextLayout, ModelGraphMainNodeTextLayout];
}

export interface ModelGraphLibraryScrollIndicator {
  readonly track: ModelGraphRectangle;
  readonly thumb: ModelGraphRectangle;
  readonly canScrollBackward: boolean;
  readonly canScrollForward: boolean;
}

export const MODEL_GRAPH_WORLD = { width: 1_120, height: 660 } as const;
export const MODEL_GRAPH_PAN_OVERSCAN = { x: 300, y: 180 } as const;
export const MODEL_GRAPH_PANEL_GAP = 14;
export const MODEL_GRAPH_GRID_SIZE = 24;
export const MODEL_GRAPH_CANVAS_RADIUS = 14;
export const MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH = 560;
export const MODEL_GRAPH_CANVAS_HINT_MIN_HEIGHT = 220;
export const MODEL_GRAPH_CANVAS_HINT_TEXT = '빈 공간 클릭: 구성 요소  ·  드래그: 캔버스 이동  ·  포트 드래그: 연결';
export const MODEL_GRAPH_CANVAS_HINT_HEIGHT = 12;
export const MODEL_GRAPH_CANVAS_HINT_BOTTOM_INSET = 6;
export const MODEL_GRAPH_STATUS_BAR_HEIGHT = 52;
export const MODEL_GRAPH_STATUS_BAR_GAP = 12;
export const MODEL_GRAPH_DRAG_THRESHOLD = 4;
export const MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN = 8;
export const MODEL_GRAPH_PORT_RADIUS = 9;
export const MODEL_GRAPH_PORT_COMPATIBLE_RADIUS = 13;
export const MODEL_GRAPH_PORT_COMPATIBLE_STROKE_WIDTH = 4;
export const MODEL_GRAPH_LIBRARY_TITLE = '구성 요소';
export const MODEL_GRAPH_LIBRARY_GUIDE_TEXT: null = null;
export const MODEL_GRAPH_LIBRARY_EMPTY_TEXT: null = null;
export const MODEL_GRAPH_MAIN_NODE_CONTENT = {
  horizontalInset: 10,
  titleTop: 8,
  titleHeight: 14,
  titleFontSize: 9,
  installedTitleTrailingInset: 22,
  bodyTop: 38,
  bodyBottomInset: 8,
  bodyToStatsGap: 5,
  bodyFontSize: 10,
  bodyLineHeight: 15,
  statsBottomInset: 7,
  statsFontSize: 9,
  statsLineHeight: 14,
} as const;
export const MODEL_APPLY_ALERT_HOLD_MS = ACTION_ALERT_TIMING.holdMs;
export const MODEL_APPLY_ALERT_FADE_MS = ACTION_ALERT_TIMING.fadeMs;
export const MODEL_APPLY_ALERT_SIZE = ACTION_ALERT_SIZE;
export const MODEL_APPLY_ALERT_SCREEN_MARGIN = ACTION_ALERT_SCREEN_MARGIN;
export const MODEL_APPLY_ALERT_TOP_GAP = ACTION_ALERT_EDGE_GAP;
export const MODEL_GRAPH_SUB_BLOCK_SIZE = { width: 180, height: 84 } as const;
export const MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS = {
  minimumX: -MODEL_GRAPH_PAN_OVERSCAN.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
  maximumX: MODEL_GRAPH_WORLD.width + MODEL_GRAPH_PAN_OVERSCAN.x - MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
  minimumY: -MODEL_GRAPH_PAN_OVERSCAN.y + MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
  maximumY: MODEL_GRAPH_WORLD.height + MODEL_GRAPH_PAN_OVERSCAN.y - MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
} as const;
export const MODEL_GRAPH_SUB_BLOCK_CONTENT = {
  horizontalInset: 11,
  titleTop: 7,
  titleHeight: 16,
  titleFontSize: 10,
  statsTop: 33,
  statsFontSize: 9,
  statsLineHeight: 14,
} as const;
export const MODEL_GRAPH_LIBRARY_HEIGHT = 120;
export const MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING = 10;
export const MODEL_GRAPH_LIBRARY_CONTENT_TOP = 42;
export const MODEL_GRAPH_LIBRARY_CONTENT_BOTTOM_PADDING = 10;
export const MODEL_GRAPH_LIBRARY_CARD_HEIGHT = 64;
export const MODEL_GRAPH_LIBRARY_CARD_WIDTH = 180;
export const MODEL_GRAPH_LIBRARY_CARD_GAP = 10;
export const MODEL_GRAPH_LIBRARY_WHEEL_STEP = MODEL_GRAPH_LIBRARY_CARD_WIDTH + MODEL_GRAPH_LIBRARY_CARD_GAP;
export const MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT = 4;
export const MODEL_GRAPH_LIBRARY_SCROLLBAR_HIT_HEIGHT = 12;
export const MODEL_GRAPH_LIBRARY_SCROLLBAR_BOTTOM_INSET = 4;
export const MODEL_GRAPH_LIBRARY_SCROLLBAR_MINIMUM_THUMB_WIDTH = 48;
export const MODEL_GRAPH_LIBRARY_CARD_CONTENT = {
  horizontalInset: 14,
  titleTop: 7,
  titleHeight: 16,
  titleFontSize: 10,
  statsTop: 28,
  statsFontSize: 9,
  statsLineHeight: 14,
} as const;
export const MODEL_STAT_TOOLTIP_SIZE = { width: 300, height: 96 } as const;
export const MODEL_STAT_TOOLTIP_GAP = 8;
export const MODEL_STAT_TOOLTIP_STYLE = {
  horizontalPadding: 16,
  cornerRadius: UI_THEME.radius.control,
  shadow: {
    offsetX: 2,
    offsetY: 4,
    color: UI_THEME.color.chrome950,
    alpha: 0.22,
  },
  surface: {
    fillColor: UI_THEME.color.surface100,
    fillAlpha: UI_THEME.alpha.workspace,
    borderColor: UI_THEME.color.surface300,
  },
  title: {
    top: 11,
    fontSize: 13,
    color: UI_THEME.text.strong,
  },
  direction: {
    top: 13,
    fontSize: 11,
    color: UI_THEME.text.primary,
  },
  description: {
    top: 39,
    fontSize: 13,
    lineSpacing: 3,
    color: UI_THEME.text.body,
  },
} as const;
export const MODEL_STAT_DELTA_MAXIMUM_FRACTION_DIGITS = 2;
export const MODEL_STATUS_BAR_LAYOUT = {
  leftInset: 12,
  rightInset: 10,
  applyButtonWidth: 170,
  applyButtonHeight: 34,
  applyButtonGap: 10,
} as const;

export type ModelStatKey = keyof ModelPerformanceDisplay;

export function createModelGraphWorkspaceLayout(
  bounds: ModelGraphRectangle,
  slots: readonly Pick<ModelSlotDefinition, 'id' | 'presentation'>[],
): {
  readonly canvas: ModelGraphRectangle;
  readonly library: ModelGraphRectangle;
  readonly statusBar: ModelGraphRectangle;
  readonly mainNodes: readonly ModelGraphMainNodeLayout[];
} {
  const panelWidth = Math.max(320, bounds.width);
  const canvasHeight = Math.max(
    196,
    bounds.height
      - MODEL_GRAPH_LIBRARY_HEIGHT
      - MODEL_GRAPH_PANEL_GAP
      - MODEL_GRAPH_STATUS_BAR_HEIGHT
      - MODEL_GRAPH_STATUS_BAR_GAP,
  );
  const libraryY = bounds.y + canvasHeight + MODEL_GRAPH_PANEL_GAP;
  return {
    canvas: { x: bounds.x, y: bounds.y, width: panelWidth, height: canvasHeight },
    library: {
      x: bounds.x,
      y: libraryY,
      width: panelWidth,
      height: MODEL_GRAPH_LIBRARY_HEIGHT,
    },
    statusBar: {
      x: bounds.x,
      y: libraryY + MODEL_GRAPH_LIBRARY_HEIGHT + MODEL_GRAPH_STATUS_BAR_GAP,
      width: bounds.width,
      height: MODEL_GRAPH_STATUS_BAR_HEIGHT,
    },
    mainNodes: [...slots]
      .sort((left, right) => left.presentation.displayOrder - right.presentation.displayOrder)
      .map((slot) => ({
        slotId: slot.id,
        ...slot.presentation.node,
        ports: [
          { side: 'top' as const, x: slot.presentation.node.x, y: slot.presentation.node.y - slot.presentation.node.height / 2 },
          { side: 'bottom' as const, x: slot.presentation.node.x, y: slot.presentation.node.y + slot.presentation.node.height / 2 },
        ],
      })),
  };
}

export function createModelGraphMainNodeContentLayout(
  node: ModelGraphMainNodeLayout,
  hasInstalledBlock: boolean,
): ModelGraphMainNodeContentLayout {
  const contentWidth = Math.max(0, node.width - MODEL_GRAPH_MAIN_NODE_CONTENT.horizontalInset * 2);
  const titleWidth = Math.max(
    0,
    contentWidth - (hasInstalledBlock ? MODEL_GRAPH_MAIN_NODE_CONTENT.installedTitleTrailingInset : 0),
  );
  const statsHeight = MODEL_GRAPH_MAIN_NODE_CONTENT.statsLineHeight * 2;
  const statsTop = node.height - MODEL_GRAPH_MAIN_NODE_CONTENT.statsBottomInset - statsHeight;
  const bodyBottom = hasInstalledBlock
    ? statsTop - MODEL_GRAPH_MAIN_NODE_CONTENT.bodyToStatsGap
    : node.height - MODEL_GRAPH_MAIN_NODE_CONTENT.bodyBottomInset;
  const bodyHeight = Math.max(0, bodyBottom - MODEL_GRAPH_MAIN_NODE_CONTENT.bodyTop);
  const title = createModelGraphMainNodeTextLayout(
    MODEL_GRAPH_MAIN_NODE_CONTENT.horizontalInset,
    MODEL_GRAPH_MAIN_NODE_CONTENT.titleTop,
    titleWidth,
    MODEL_GRAPH_MAIN_NODE_CONTENT.titleHeight,
    MODEL_GRAPH_MAIN_NODE_CONTENT.titleFontSize,
    MODEL_GRAPH_MAIN_NODE_CONTENT.titleHeight,
  );
  const body = createModelGraphMainNodeTextLayout(
    MODEL_GRAPH_MAIN_NODE_CONTENT.horizontalInset,
    MODEL_GRAPH_MAIN_NODE_CONTENT.bodyTop,
    contentWidth,
    bodyHeight,
    MODEL_GRAPH_MAIN_NODE_CONTENT.bodyFontSize,
    MODEL_GRAPH_MAIN_NODE_CONTENT.bodyLineHeight,
  );
  const stats = hasInstalledBlock
    ? [0, 1].map((row) => createModelGraphMainNodeTextLayout(
        MODEL_GRAPH_MAIN_NODE_CONTENT.horizontalInset,
        statsTop + row * MODEL_GRAPH_MAIN_NODE_CONTENT.statsLineHeight,
        contentWidth,
        MODEL_GRAPH_MAIN_NODE_CONTENT.statsLineHeight,
        MODEL_GRAPH_MAIN_NODE_CONTENT.statsFontSize,
        MODEL_GRAPH_MAIN_NODE_CONTENT.statsLineHeight,
      ))
    : [];

  return { title, body, stats };
}

export function createModelGraphMainNodeStatLines(stats: ModelBlockStats): readonly [string, string] {
  return [
    `품 ${formatModelGraphStat(stats.quality)} · 환 ${formatModelGraphStat(stats.hallucinationRate)}`,
    `속 ${formatModelGraphStat(stats.generationSpeed)} · 문 ${formatModelGraphStat(stats.contextWindow)}`,
  ];
}

export function createModelGraphLibraryCardContentLayout(): ModelGraphBlockCardContentLayout {
  return createModelGraphBlockCardContentLayout(MODEL_GRAPH_LIBRARY_CARD_WIDTH, MODEL_GRAPH_LIBRARY_CARD_CONTENT);
}

export function createModelGraphSubBlockContentLayout(): ModelGraphBlockCardContentLayout {
  return createModelGraphBlockCardContentLayout(MODEL_GRAPH_SUB_BLOCK_SIZE.width, MODEL_GRAPH_SUB_BLOCK_CONTENT);
}

export function createModelStatusBarLayout(statusBar: ModelGraphRectangle, metricCount: number) {
  if (!Number.isInteger(metricCount) || metricCount <= 0) throw new Error('Model status metric count must be positive.');
  const metricsLeft = statusBar.x + MODEL_STATUS_BAR_LAYOUT.leftInset;
  const applyRight = statusBar.x + statusBar.width - MODEL_STATUS_BAR_LAYOUT.rightInset;
  const applyLeft = applyRight - MODEL_STATUS_BAR_LAYOUT.applyButtonWidth;
  const metricsRight = applyLeft - MODEL_STATUS_BAR_LAYOUT.applyButtonGap;
  const metricWidth = (metricsRight - metricsLeft) / metricCount;
  return {
    metrics: Array.from({ length: metricCount }, (_, index) => {
      const left = metricsLeft + metricWidth * index;
      return {
        left,
        right: left + metricWidth,
        centerX: left + metricWidth / 2,
        width: metricWidth,
      } as const;
    }),
    applyButton: {
      left: applyLeft,
      right: applyRight,
      centerX: applyLeft + MODEL_STATUS_BAR_LAYOUT.applyButtonWidth / 2,
      centerY: statusBar.y + statusBar.height / 2,
      width: MODEL_STATUS_BAR_LAYOUT.applyButtonWidth,
      height: MODEL_STATUS_BAR_LAYOUT.applyButtonHeight,
    },
  } as const;
}

export function getModelGraphCanvasClip(canvas: ModelGraphRectangle, contentOffsetX: number) {
  return {
    left: canvas.x + contentOffsetX,
    right: canvas.x + contentOffsetX + canvas.width,
    top: canvas.y,
    bottom: canvas.y + canvas.height,
    radius: MODEL_GRAPH_CANVAS_RADIUS,
  } as const;
}

export function getModelGraphCanvasHint(canvasWidth: number, canvasHeight: number): string | null {
  return canvasWidth >= MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH && canvasHeight >= MODEL_GRAPH_CANVAS_HINT_MIN_HEIGHT
    ? MODEL_GRAPH_CANVAS_HINT_TEXT
    : null;
}

export function getModelGraphCanvasHintTop(canvas: Pick<ModelGraphRectangle, 'y' | 'height'>): number {
  return canvas.y + canvas.height - MODEL_GRAPH_CANVAS_HINT_BOTTOM_INSET - MODEL_GRAPH_CANVAS_HINT_HEIGHT;
}

export function getModelGraphLibraryClip(library: ModelGraphRectangle, contentOffsetX: number): ViewportRectangle {
  return {
    left: library.x + contentOffsetX + MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
    right: library.x + contentOffsetX + library.width - MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
    top: library.y + MODEL_GRAPH_LIBRARY_CONTENT_TOP,
    bottom: library.y + library.height - MODEL_GRAPH_LIBRARY_CONTENT_BOTTOM_PADDING,
  };
}

export function getModelGraphLibraryCardHitArea(
  center: ModelGraphPoint,
  width: number,
  clip: ViewportRectangle,
  contentOffsetX: number,
): LocalRectangle | null {
  return getClippedLocalRectangle({
    x: center.x + contentOffsetX,
    y: center.y,
    width,
    height: MODEL_GRAPH_LIBRARY_CARD_HEIGHT,
  }, clip);
}

export function getModelGraphLibraryCardCenter(
  library: ModelGraphRectangle,
  index: number,
  scroll: number,
): ModelGraphPoint {
  const contentHeight = Math.max(
    0,
    library.height - MODEL_GRAPH_LIBRARY_CONTENT_TOP - MODEL_GRAPH_LIBRARY_CONTENT_BOTTOM_PADDING,
  );
  return {
    x: library.x
      + MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING
      + MODEL_GRAPH_LIBRARY_CARD_WIDTH / 2
      + index * (MODEL_GRAPH_LIBRARY_CARD_WIDTH + MODEL_GRAPH_LIBRARY_CARD_GAP)
      - scroll,
    y: library.y + MODEL_GRAPH_LIBRARY_CONTENT_TOP + contentHeight / 2,
  };
}

export function getModelGraphLibraryMaximumScroll(
  library: Pick<ModelGraphRectangle, 'width'>,
  cardCount: number,
): number {
  const normalizedCardCount = Math.max(0, Math.floor(cardCount));
  const contentWidth = normalizedCardCount === 0
    ? 0
    : normalizedCardCount * MODEL_GRAPH_LIBRARY_CARD_WIDTH
      + (normalizedCardCount - 1) * MODEL_GRAPH_LIBRARY_CARD_GAP;
  const visibleWidth = Math.max(0, library.width - MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING * 2);
  return Math.max(0, contentWidth - visibleWidth);
}

export function getModelGraphLibraryScrollAfterWheel(
  currentScroll: number,
  wheelDeltaY: number,
  library: Pick<ModelGraphRectangle, 'width'>,
  cardCount: number,
): number {
  return clamp(
    currentScroll + Math.sign(wheelDeltaY) * MODEL_GRAPH_LIBRARY_WHEEL_STEP,
    0,
    getModelGraphLibraryMaximumScroll(library, cardCount),
  );
}

export function getModelGraphLibraryWheelDelta(deltaX: number, deltaY: number): number {
  return Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
}

export function getModelGraphLibraryScrollIndicator(
  library: ModelGraphRectangle,
  cardCount: number,
  scroll: number,
): ModelGraphLibraryScrollIndicator | null {
  const maximumScroll = getModelGraphLibraryMaximumScroll(library, cardCount);
  const visibleWidth = Math.max(0, library.width - MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING * 2);
  if (maximumScroll <= 0 || visibleWidth <= 0) return null;

  const track = {
    x: library.x + MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
    y: library.y
      + library.height
      - MODEL_GRAPH_LIBRARY_SCROLLBAR_BOTTOM_INSET
      - MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT,
    width: visibleWidth,
    height: MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT,
  } as const;
  const contentWidth = visibleWidth + maximumScroll;
  const thumbWidth = clamp(
    track.width * visibleWidth / contentWidth,
    MODEL_GRAPH_LIBRARY_SCROLLBAR_MINIMUM_THUMB_WIDTH,
    track.width,
  );
  const clampedScroll = clamp(scroll, 0, maximumScroll);
  const thumbTravel = track.width - thumbWidth;
  const thumb = {
    x: track.x + thumbTravel * clampedScroll / maximumScroll,
    y: track.y,
    width: thumbWidth,
    height: track.height,
  } as const;

  return {
    track,
    thumb,
    canScrollBackward: clampedScroll > 0,
    canScrollForward: clampedScroll < maximumScroll,
  };
}

export function getModelGraphLibraryScrollAfterTrackPress(
  currentScroll: number,
  pointerX: number,
  indicator: ModelGraphLibraryScrollIndicator,
  library: Pick<ModelGraphRectangle, 'width'>,
  cardCount: number,
): number {
  const direction = pointerX < indicator.thumb.x
    ? -1
    : pointerX > indicator.thumb.x + indicator.thumb.width
      ? 1
      : 0;
  return getModelGraphLibraryScrollAfterWheel(currentScroll, direction, library, cardCount);
}

export function isModelGraphCanvasClick(start: ModelGraphPoint, end: ModelGraphPoint): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) <= MODEL_GRAPH_DRAG_THRESHOLD;
}

export function getModelGraphLibrarySelectionAfterCanvasGesture<T extends string>(
  currentSelection: T | null,
  start: ModelGraphPoint,
  end: ModelGraphPoint,
  hasPanned = false,
): T | null {
  return !hasPanned && isModelGraphCanvasClick(start, end) ? null : currentSelection;
}

export function createModelApplyAlertPresentation(reason: ModelApplyDisabledReason) {
  return {
    title: GAME_TEXT.workspace.modelApplyAlertTitle,
    message: reason === 'model-graph-incomplete'
      ? GAME_TEXT.workspace.modelApplyIncomplete
      : GAME_TEXT.workspace.modelApplyUnchanged,
    holdMs: MODEL_APPLY_ALERT_HOLD_MS,
    fadeMs: MODEL_APPLY_ALERT_FADE_MS,
  } as const;
}

export function getModelApplyAlertLayout(anchorX: number, statusBarTop: number, screenWidth: number) {
  return getActionAlertLayout(anchorX, statusBarTop, screenWidth, 'above');
}

export function getModelStatDeltaPresentation(delta: number): {
  readonly text: string;
  readonly tone: 'positive' | 'negative' | 'neutral';
} {
  const magnitude = Math.abs(delta).toLocaleString('en-US', {
    maximumFractionDigits: MODEL_STAT_DELTA_MAXIMUM_FRACTION_DIGITS,
  });
  if (magnitude === '0') return { text: '±0', tone: 'neutral' };
  if (delta > 0) return { text: `+${magnitude}`, tone: 'positive' };
  if (delta < 0) return { text: `-${magnitude}`, tone: 'negative' };
  return { text: '±0', tone: 'neutral' };
}

export function createModelStatTooltipPresentation(stat: ModelStatKey): {
  readonly title: string;
  readonly description: string;
  readonly direction: string;
} {
  const titleByStat: Readonly<Record<ModelStatKey, string>> = {
    quality: GAME_TEXT.research.quality,
    hallucinationRate: GAME_TEXT.research.hallucinationRate,
    generationSpeed: GAME_TEXT.research.generationSpeed,
    contextWindow: GAME_TEXT.research.contextWindow,
    serverBurden: GAME_TEXT.research.serverBurden,
  };
  return { title: titleByStat[stat], ...GAME_TEXT.workspace.modelStatDescriptions[stat] };
}

export function getModelStatTooltipLayout(anchorX: number, statusBar: ModelGraphRectangle) {
  return {
    x: clamp(
      anchorX - MODEL_STAT_TOOLTIP_SIZE.width / 2,
      statusBar.x,
      statusBar.x + statusBar.width - MODEL_STAT_TOOLTIP_SIZE.width,
    ),
    y: statusBar.y - MODEL_STAT_TOOLTIP_GAP - MODEL_STAT_TOOLTIP_SIZE.height,
    ...MODEL_STAT_TOOLTIP_SIZE,
  } as const;
}

export function createModelGraphCableGeometry(from: ModelGraphPoint, to: ModelGraphPoint): {
  readonly from: ModelGraphPoint;
  readonly fromControl: ModelGraphPoint;
  readonly toControl: ModelGraphPoint;
  readonly to: ModelGraphPoint;
} {
  const horizontalSpan = Math.abs(to.x - from.x);
  const bend = Math.min(Math.max(12, horizontalSpan * 0.42), horizontalSpan / 2);
  const direction = Math.sign(to.x - from.x) || 1;
  return {
    from: { ...from },
    fromControl: { x: from.x + bend * direction, y: from.y },
    toControl: { x: to.x - bend * direction, y: to.y },
    to: { ...to },
  };
}

export function moveModelGraphPan(
  current: ModelGraphPan,
  delta: ModelGraphPoint,
  world: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): ModelGraphPan {
  const bounds = getModelGraphPanBounds(world, viewport);
  return {
    x: clamp(current.x + delta.x, bounds.minimumX, bounds.maximumX),
    y: clamp(current.y + delta.y, bounds.minimumY, bounds.maximumY),
  };
}

export function getModelGraphPanBounds(
  world: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
) {
  return {
    minimumX: -MODEL_GRAPH_PAN_OVERSCAN.x,
    maximumX: Math.max(0, world.width - viewport.width) + MODEL_GRAPH_PAN_OVERSCAN.x,
    minimumY: -MODEL_GRAPH_PAN_OVERSCAN.y,
    maximumY: Math.max(0, world.height - viewport.height) + MODEL_GRAPH_PAN_OVERSCAN.y,
  } as const;
}

export function screenToModelGraphPoint(
  point: ModelGraphPoint,
  pan: ModelGraphPan,
  canvas: Pick<ModelGraphRectangle, 'x' | 'y'>,
): ModelGraphPoint {
  return {
    x: point.x - canvas.x + pan.x,
    y: point.y - canvas.y + pan.y,
  };
}

export function isModelGraphMainBlockDropOnSelectedSlot(
  screenPoint: ModelGraphPoint,
  selectedSlotId: string | null,
  mainNodes: readonly ModelGraphMainNodeLayout[],
  pan: ModelGraphPan,
  canvas: ModelGraphRectangle,
): boolean {
  if (selectedSlotId === null) return false;
  if (!isPointInsideModelGraphRectangle(screenPoint, canvas)) return false;
  const selectedNode = mainNodes.find((node) => node.slotId === selectedSlotId);
  if (selectedNode === undefined) return false;
  const graphPoint = screenToModelGraphPoint(screenPoint, pan, canvas);
  return isPointInsideModelGraphRectangle(graphPoint, {
    x: selectedNode.x - selectedNode.width / 2,
    y: selectedNode.y - selectedNode.height / 2,
    width: selectedNode.width,
    height: selectedNode.height,
  });
}

export function modelGraphPointToScreen(
  point: ModelGraphPoint,
  pan: ModelGraphPan,
  canvas: Pick<ModelGraphRectangle, 'x' | 'y'>,
): ModelGraphPoint {
  return {
    x: canvas.x + point.x - pan.x,
    y: canvas.y + point.y - pan.y,
  };
}

export function clampModelGraphSubBlockDragPosition(
  position: ModelGraphPoint,
  canvas: ModelGraphRectangle,
): ModelGraphPoint {
  return {
    x: clamp(position.x, canvas.x, canvas.x + canvas.width),
    y: clamp(position.y, canvas.y, canvas.y + canvas.height),
  };
}

export function getModelGraphSubBlockWorldPosition(
  screenPosition: ModelGraphPoint,
  pan: ModelGraphPan,
  canvas: Pick<ModelGraphRectangle, 'x' | 'y'>,
): ModelGraphPoint {
  const worldPosition = screenToModelGraphPoint(screenPosition, pan, canvas);
  return {
    x: clamp(worldPosition.x, MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.minimumX, MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.maximumX),
    y: clamp(worldPosition.y, MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.minimumY, MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.maximumY),
  };
}

export function filterMainBlocksForSlot<T extends Pick<ModelBlockDefinition, 'kind' | 'compatibleSlotIds'> & { readonly isInstalled: boolean }>(
  blocks: readonly T[],
  slotId: string,
): readonly T[] {
  return blocks.filter((block) => !block.isInstalled && block.kind === 'main' && block.compatibleSlotIds.includes(slotId));
}

export function filterSubBlocksForLibrary<T extends Pick<ModelBlockDefinition, 'kind'> & { readonly isInstalled: boolean }>(
  blocks: readonly T[],
): readonly T[] {
  return blocks.filter((block) => !block.isInstalled && block.kind !== 'main');
}

export function isPointInsideModelGraphRectangle(point: ModelGraphPoint, rectangle: ModelGraphRectangle): boolean {
  return point.x >= rectangle.x
    && point.x <= rectangle.x + rectangle.width
    && point.y >= rectangle.y
    && point.y <= rectangle.y + rectangle.height;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function createModelGraphMainNodeTextLayout(
  x: number,
  y: number,
  width: number,
  height: number,
  fontSize: number,
  lineHeight: number,
): ModelGraphMainNodeTextLayout {
  return {
    x,
    y,
    width,
    height,
    fontSize,
    lineHeight,
    lineSpacing: 0,
    maxLines: Math.max(1, Math.floor(height / lineHeight)),
  };
}

function createModelGraphBlockCardContentLayout(
  width: number,
  content: {
    readonly horizontalInset: number;
    readonly titleTop: number;
    readonly titleHeight: number;
    readonly titleFontSize: number;
    readonly statsTop: number;
    readonly statsFontSize: number;
    readonly statsLineHeight: number;
  },
): ModelGraphBlockCardContentLayout {
  const contentWidth = Math.max(0, width - content.horizontalInset * 2);
  return {
    title: createModelGraphMainNodeTextLayout(
      content.horizontalInset,
      content.titleTop,
      contentWidth,
      content.titleHeight,
      content.titleFontSize,
      content.titleHeight,
    ),
    stats: [0, 1].map((row) => createModelGraphMainNodeTextLayout(
      content.horizontalInset,
      content.statsTop + row * content.statsLineHeight,
      contentWidth,
      content.statsLineHeight,
      content.statsFontSize,
      content.statsLineHeight,
    )) as [ModelGraphMainNodeTextLayout, ModelGraphMainNodeTextLayout],
  };
}

function formatModelGraphStat(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value;
  return normalized.toLocaleString('en-US', {
    notation: Math.abs(normalized) >= 1_000 ? 'compact' : 'standard',
    maximumFractionDigits: 2,
  });
}
