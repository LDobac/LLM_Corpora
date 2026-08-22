import { GAME_TEXT } from '../game/content/GameText';
import type { ModelApplyDisabledReason, ModelBlockDefinition, ModelPerformanceDisplay } from '../game/domain/ModelGraph';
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
  readonly slotId: 'input-representation' | 'core-architecture' | 'output-generation';
  readonly ports: readonly {
    readonly side: 'top' | 'bottom';
    readonly x: number;
    readonly y: number;
  }[];
}

export const MODEL_GRAPH_WORLD = { width: 1_120, height: 660 } as const;
export const MODEL_GRAPH_LIBRARY_WIDTH = 250;
export const MODEL_GRAPH_PANEL_GAP = 14;
export const MODEL_GRAPH_GRID_SIZE = 24;
export const MODEL_GRAPH_CANVAS_RADIUS = 14;
export const MODEL_GRAPH_STATUS_BAR_HEIGHT = 52;
export const MODEL_GRAPH_STATUS_BAR_GAP = 12;
export const MODEL_GRAPH_DRAG_THRESHOLD = 4;
export const MODEL_APPLY_ALERT_HOLD_MS = 1_000;
export const MODEL_APPLY_ALERT_FADE_MS = 240;
export const MODEL_APPLY_ALERT_SIZE = { width: 340, height: 48 } as const;
export const MODEL_APPLY_ALERT_SCREEN_MARGIN = 12;
export const MODEL_APPLY_ALERT_TOP_GAP = 10;
export const MODEL_GRAPH_SUB_BLOCK_SIZE = { width: 164, height: 76 } as const;
export const MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING = 10;
export const MODEL_GRAPH_LIBRARY_CONTENT_TOP = 58;
export const MODEL_GRAPH_LIBRARY_CONTENT_BOTTOM_PADDING = 10;
export const MODEL_GRAPH_LIBRARY_CARD_HEIGHT = 52;
export const MODEL_STAT_TOOLTIP_SIZE = { width: 250, height: 72 } as const;
export const MODEL_STAT_TOOLTIP_GAP = 8;

export type ModelStatKey = keyof ModelPerformanceDisplay;

const MAIN_NODE_LAYOUTS: readonly Omit<ModelGraphMainNodeLayout, 'ports'>[] = [
  { slotId: 'input-representation', x: 120, y: 210, width: 184, height: 118 },
  { slotId: 'core-architecture', x: 460, y: 210, width: 236, height: 158 },
  { slotId: 'output-generation', x: 800, y: 210, width: 184, height: 118 },
];

export function createModelGraphWorkspaceLayout(bounds: ModelGraphRectangle): {
  readonly canvas: ModelGraphRectangle;
  readonly library: ModelGraphRectangle;
  readonly statusBar: ModelGraphRectangle;
  readonly mainNodes: readonly ModelGraphMainNodeLayout[];
} {
  const canvasWidth = Math.max(320, bounds.width - MODEL_GRAPH_LIBRARY_WIDTH - MODEL_GRAPH_PANEL_GAP);
  const libraryWidth = Math.max(180, bounds.width - canvasWidth - MODEL_GRAPH_PANEL_GAP);
  const panelHeight = Math.max(196, bounds.height - MODEL_GRAPH_STATUS_BAR_HEIGHT - MODEL_GRAPH_STATUS_BAR_GAP);
  return {
    canvas: { x: bounds.x, y: bounds.y, width: canvasWidth, height: panelHeight },
    library: { x: bounds.x + canvasWidth + MODEL_GRAPH_PANEL_GAP, y: bounds.y, width: libraryWidth, height: panelHeight },
    statusBar: {
      x: bounds.x,
      y: bounds.y + panelHeight + MODEL_GRAPH_STATUS_BAR_GAP,
      width: bounds.width,
      height: MODEL_GRAPH_STATUS_BAR_HEIGHT,
    },
    mainNodes: MAIN_NODE_LAYOUTS.map((node) => ({
      ...node,
      ports: [
        { side: 'top' as const, x: node.x, y: node.y - node.height / 2 },
        { side: 'bottom' as const, x: node.x, y: node.y + node.height / 2 },
      ],
    })),
  };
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

export function getModelGraphLibrarySubtitle(hasSelectedMainSlot: boolean): string | null {
  return hasSelectedMainSlot ? null : '카드를 캔버스로 드래그하세요';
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
  return {
    centerX: clamp(
      anchorX,
      MODEL_APPLY_ALERT_SCREEN_MARGIN + MODEL_APPLY_ALERT_SIZE.width / 2,
      screenWidth - MODEL_APPLY_ALERT_SCREEN_MARGIN - MODEL_APPLY_ALERT_SIZE.width / 2,
    ),
    centerY: statusBarTop - MODEL_APPLY_ALERT_TOP_GAP - MODEL_APPLY_ALERT_SIZE.height / 2,
    ...MODEL_APPLY_ALERT_SIZE,
  } as const;
}

export function getModelStatDeltaPresentation(delta: number): {
  readonly text: string;
  readonly tone: 'positive' | 'negative' | 'neutral';
} {
  const value = Object.is(delta, -0) ? 0 : delta;
  if (value > 0) return { text: `+${value}`, tone: 'positive' };
  if (value < 0) return { text: String(value), tone: 'negative' };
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
  const bend = Math.max(44, Math.abs(to.x - from.x) * 0.42);
  return {
    from: { ...from },
    fromControl: { x: from.x + bend, y: from.y },
    toControl: { x: to.x - bend, y: to.y },
    to: { ...to },
  };
}

export function moveModelGraphPan(
  current: ModelGraphPan,
  delta: ModelGraphPoint,
  world: { readonly width: number; readonly height: number },
  viewport: { readonly width: number; readonly height: number },
): ModelGraphPan {
  return {
    x: clamp(current.x + delta.x, 0, Math.max(0, world.width - viewport.width)),
    y: clamp(current.y + delta.y, 0, Math.max(0, world.height - viewport.height)),
  };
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
