import { describe, expect, it } from 'vitest';
import { UI_THEME } from './UiTheme';
import {
  MODEL_APPLY_ALERT_FADE_MS,
  MODEL_APPLY_ALERT_HOLD_MS,
  MODEL_GRAPH_CANVAS_RADIUS,
  MODEL_GRAPH_CANVAS_HINT_BOTTOM_INSET,
  MODEL_GRAPH_CANVAS_HINT_HEIGHT,
  MODEL_GRAPH_CANVAS_HINT_MIN_HEIGHT,
  MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH,
  MODEL_GRAPH_LIBRARY_CARD_GAP,
  MODEL_GRAPH_LIBRARY_CARD_HEIGHT,
  MODEL_GRAPH_LIBRARY_CARD_WIDTH,
  MODEL_GRAPH_LIBRARY_CONTENT_TOP,
  MODEL_GRAPH_LIBRARY_EMPTY_TEXT,
  MODEL_GRAPH_LIBRARY_GUIDE_TEXT,
  MODEL_GRAPH_LIBRARY_HEIGHT,
  MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
  MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT,
  MODEL_GRAPH_LIBRARY_SCROLLBAR_HIT_HEIGHT,
  MODEL_GRAPH_LIBRARY_TITLE,
  MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN,
  MODEL_GRAPH_PAN_OVERSCAN,
  MODEL_GRAPH_PORT_COMPATIBLE_RADIUS,
  MODEL_GRAPH_PORT_COMPATIBLE_STROKE_WIDTH,
  MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS,
  MODEL_GRAPH_SUB_BLOCK_SIZE,
  MODEL_GRAPH_WORLD,
  MODEL_STAT_TOOLTIP_STYLE,
  createModelGraphCableGeometry,
  createModelGraphLibraryCardContentLayout,
  createModelGraphMainNodeContentLayout,
  createModelGraphMainNodeStatLines,
  createModelGraphSubBlockContentLayout,
  createModelStatTooltipPresentation,
  createModelGraphWorkspaceLayout as createDataDefinedModelGraphWorkspaceLayout,
  createModelStatusBarLayout,
  createModelApplyAlertPresentation,
  clampModelGraphSubBlockDragPosition,
  filterMainBlocksForSlot,
  filterSubBlocksForLibrary,
  getModelGraphCanvasClip,
  getModelGraphCanvasHint,
  getModelGraphCanvasHintTop,
  getModelGraphLibraryCardCenter,
  getModelGraphLibraryCardHitArea,
  getModelGraphLibraryClip,
  getModelGraphLibraryMaximumScroll,
  getModelGraphLibraryScrollIndicator,
  getModelGraphLibraryScrollAfterTrackPress,
  getModelGraphLibrarySelectionAfterCanvasGesture,
  getModelGraphLibraryScrollAfterWheel,
  getModelGraphLibraryWheelDelta,
  getModelGraphPanBounds,
  getModelGraphSubBlockWorldPosition,
  getModelStatDeltaPresentation,
  getModelStatTooltipLayout,
  isModelGraphCanvasClick,
  isModelGraphMainBlockDropOnSelectedSlot,
  modelGraphPointToScreen,
  moveModelGraphPan,
  screenToModelGraphPoint,
} from './ModelGraphWorkspacePresentation';

function relativeLuminance(color: number | string): number {
  const hex = typeof color === 'number'
    ? color.toString(16).padStart(6, '0')
    : color.replace('#', '');
  const [red, green, blue] = [0, 2, 4]
    .map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((channel) => channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

function contrastRatio(foreground: string, background: number): number {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

const TEST_MODEL_SLOTS = [
  {
    id: 'input-representation',
    presentation: {
      displayOrder: 0,
      accentColor: 0x1fb6a6,
      node: { x: 100, y: 75.5, width: 124, height: 112 },
    },
  },
  {
    id: 'core-architecture',
    presentation: {
      displayOrder: 1,
      accentColor: 0x7957d5,
      node: { x: 302, y: 114.5, width: 144, height: 124 },
    },
  },
  {
    id: 'output-generation',
    presentation: {
      displayOrder: 2,
      accentColor: 0x258bc7,
      node: { x: 504, y: 75.5, width: 124, height: 112 },
    },
  },
] as const;

const createModelGraphWorkspaceLayout = (
  bounds: Parameters<typeof createDataDefinedModelGraphWorkspaceLayout>[0],
) => createDataDefinedModelGraphWorkspaceLayout(bounds, TEST_MODEL_SLOTS);

describe('model graph workspace presentation', () => {
  it('lays out custom slot ids exclusively from projected presentation metadata', () => {
    const customSlots = [
      { id: 'custom-gamma', presentation: { displayOrder: 2, accentColor: 3, node: { x: 500, y: 70, width: 120, height: 110 } } },
      { id: 'custom-alpha', presentation: { displayOrder: 0, accentColor: 1, node: { x: 100, y: 70, width: 120, height: 110 } } },
      { id: 'custom-beta', presentation: { displayOrder: 1, accentColor: 2, node: { x: 300, y: 110, width: 140, height: 120 } } },
    ] as const;

    const layout = createDataDefinedModelGraphWorkspaceLayout(
      { x: 0, y: 0, width: 604, height: 260 },
      customSlots,
    );

    expect(layout.mainNodes.map(({ slotId, x, y, width, height }) => ({ slotId, x, y, width, height }))).toEqual([
      { slotId: 'custom-alpha', x: 100, y: 70, width: 120, height: 110 },
      { slotId: 'custom-beta', x: 300, y: 110, width: 140, height: 120 },
      { slotId: 'custom-gamma', x: 500, y: 70, width: 120, height: 110 },
    ]);
  });

  it('uses the neutral component label and omits guide and empty-state copy inside the lower panel', () => {
    expect(MODEL_GRAPH_LIBRARY_TITLE).toBe('구성 요소');
    expect(MODEL_GRAPH_LIBRARY_TITLE).not.toContain('보관함');
    expect(MODEL_GRAPH_LIBRARY_TITLE).not.toContain('블록');
    expect(MODEL_GRAPH_LIBRARY_GUIDE_TEXT).toBeNull();
    expect(MODEL_GRAPH_LIBRARY_EMPTY_TEXT).toBeNull();
  });

  it('hides the long canvas gesture hint in compact workspaces and shows it only past the safe width', () => {
    expect(getModelGraphCanvasHint(340, 262)).toBeNull();
    expect(getModelGraphCanvasHint(MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH - 1, 262)).toBeNull();
    expect(getModelGraphCanvasHint(MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH, MODEL_GRAPH_CANVAS_HINT_MIN_HEIGHT - 1)).toBeNull();
    expect(getModelGraphCanvasHint(MODEL_GRAPH_CANVAS_HINT_MIN_WIDTH, MODEL_GRAPH_CANVAS_HINT_MIN_HEIGHT)).toBe(
      '빈 공간 클릭: 구성 요소  ·  드래그: 캔버스 이동  ·  포트 드래그: 연결',
    );
    const canvas = { x: 56, y: 162, width: 604, height: 262 } as const;
    expect(getModelGraphCanvasHintTop(canvas)).toBe(
      canvas.y + canvas.height - MODEL_GRAPH_CANVAS_HINT_BOTTOM_INSET - MODEL_GRAPH_CANVAS_HINT_HEIGHT,
    );
  });

  it('halves the fixed zigzag height and stacks a full-width canvas above the component panel', () => {
    const bounds = { x: 100, y: 140, width: 604, height: 472 } as const;
    const layout = createModelGraphWorkspaceLayout(bounds);
    const alternateLayout = createModelGraphWorkspaceLayout({ x: 20, y: 30, width: 1_100, height: 600 });
    const [input, core, output] = layout.mainNodes;

    expect(input?.slotId).toBe('input-representation');
    expect(core?.slotId).toBe('core-architecture');
    expect(output?.slotId).toBe('output-generation');
    expect(input!.x).toBeLessThan(core!.x);
    expect(core!.x).toBeLessThan(output!.x);
    expect(input!.y).toBe(output!.y);
    expect(input!.y).toBeLessThan(core!.y);
    expect(core!.y - input!.y).toBe(39);
    expect((core!.y + input!.y) / 2).toBe(95);
    expect(core!.width).toBeGreaterThan(input!.width);
    expect(core!.height).toBeGreaterThan(output!.height);
    expect(input).toMatchObject({ width: 124, height: 112 });
    expect(core).toMatchObject({ width: 144, height: 124 });
    expect(output).toMatchObject({ width: 124, height: 112 });
    expect(core!.ports.map((port) => port.side)).toEqual(['top', 'bottom']);
    expect(alternateLayout.mainNodes).toEqual(layout.mainNodes);
    expect(layout.canvas).toMatchObject({ x: bounds.x, y: bounds.y, width: bounds.width });
    expect(layout.library).toMatchObject({
      x: bounds.x,
      width: bounds.width,
      height: MODEL_GRAPH_LIBRARY_HEIGHT,
    });
    expect(layout.library.y).toBeGreaterThan(layout.canvas.y + layout.canvas.height);
    layout.mainNodes.forEach((node) => {
      const screen = modelGraphPointToScreen(node, { x: 0, y: 0 }, layout.canvas);
      expect(screen.x - node.width / 2).toBeGreaterThanOrEqual(
        layout.canvas.x + MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN,
      );
      expect(screen.x + node.width / 2).toBeLessThanOrEqual(
        layout.canvas.x + layout.canvas.width - MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN,
      );
      expect(screen.y - node.height / 2).toBeGreaterThanOrEqual(
        layout.canvas.y + MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN,
      );
      expect(screen.y + node.height / 2).toBeLessThanOrEqual(
        layout.canvas.y + layout.canvas.height - MODEL_GRAPH_MAIN_NODE_CANVAS_MARGIN,
      );
    });
  });

  it('keeps every main-node port inside the minimum-height canvas mask', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 0, y: 0, width: 604, height: 260 });
    const portOuterRadius = MODEL_GRAPH_PORT_COMPATIBLE_RADIUS + MODEL_GRAPH_PORT_COMPATIBLE_STROKE_WIDTH / 2;

    expect(layout.canvas.height).toBe(196);
    layout.mainNodes.flatMap((node) => node.ports).forEach((port) => {
      expect(port.y - portOuterRadius).toBeGreaterThanOrEqual(0);
      expect(port.y + portOuterRadius).toBeLessThanOrEqual(layout.canvas.height);
    });
  });

  it('keeps installed title, wrapped block name, and two stat rows separated inside every compact main node', () => {
    const nodes = createModelGraphWorkspaceLayout({ x: 0, y: 0, width: 604, height: 260 }).mainNodes;

    nodes.forEach((node) => {
      const content = createModelGraphMainNodeContentLayout(node, true);
      const regions = [content.title, content.body, ...content.stats];

      expect(content.stats).toHaveLength(2);
      regions.forEach((region) => {
        expect(region.x).toBeGreaterThanOrEqual(0);
        expect(region.y).toBeGreaterThanOrEqual(0);
        expect(region.x + region.width).toBeLessThanOrEqual(node.width);
        expect(region.y + region.height).toBeLessThanOrEqual(node.height);
        expect(region.maxLines).toBeGreaterThanOrEqual(1);
      });
      expect(content.title.y + content.title.height).toBeLessThanOrEqual(content.body.y);
      expect(content.body.y + content.body.height).toBeLessThanOrEqual(content.stats[0]!.y);
      expect(content.stats[0]!.y + content.stats[0]!.height).toBeLessThanOrEqual(content.stats[1]!.y);
      expect(content.title.height).toBeGreaterThanOrEqual(content.title.fontSize + 3);
      expect(content.body.height).toBeGreaterThanOrEqual(content.body.lineHeight * 2);
      expect(content.body.lineSpacing).toBe(0);
      content.stats.forEach((stat) => {
        expect(stat.height).toBeGreaterThanOrEqual(stat.fontSize + 3);
        expect(stat.lineSpacing).toBe(0);
      });
    });

    const [input, core, output] = nodes.map((node) => createModelGraphMainNodeContentLayout(node, true));
    expect(input!.body.maxLines).toBeGreaterThanOrEqual(2);
    expect(output!.body).toEqual(input!.body);
    expect(core!.body.height).toBeGreaterThan(input!.body.height);
  });

  it('uses the freed stat area for an empty-slot message while keeping it inside input, core, and output nodes', () => {
    const nodes = createModelGraphWorkspaceLayout({ x: 0, y: 0, width: 604, height: 260 }).mainNodes;

    nodes.forEach((node) => {
      const emptyContent = createModelGraphMainNodeContentLayout(node, false);

      expect(emptyContent.stats).toEqual([]);
      expect(emptyContent.title.y + emptyContent.title.height).toBeLessThanOrEqual(emptyContent.body.y);
      expect(emptyContent.body.y + emptyContent.body.height).toBeLessThanOrEqual(node.height);
      expect(emptyContent.body.maxLines).toBeGreaterThanOrEqual(2);
    });
  });

  it('splits compact main-block abilities into two readable stat lines', () => {
    expect(createModelGraphMainNodeStatLines({
      quality: 12,
      hallucinationRate: 0.5,
      generationSpeed: 8,
      contextWindow: 16,
    })).toEqual([
      '품 12 · 환 0.5',
      '속 8 · 문 16',
    ]);
    expect(createModelGraphMainNodeStatLines({
      quality: -999,
      hallucinationRate: 0.1 + 0.2,
      generationSpeed: 1_200,
      contextWindow: 16.126,
    })).toEqual([
      '품 -999 · 환 0.3',
      '속 1.2K · 문 16.13',
    ]);
  });

  it('reserves two unclipped stat rows inside library cards and placed sub-blocks', () => {
    expect({ width: MODEL_GRAPH_LIBRARY_CARD_WIDTH, height: MODEL_GRAPH_LIBRARY_CARD_HEIGHT })
      .toEqual({ width: 180, height: 64 });

    const layouts = [
      { size: { width: MODEL_GRAPH_LIBRARY_CARD_WIDTH, height: MODEL_GRAPH_LIBRARY_CARD_HEIGHT }, content: createModelGraphLibraryCardContentLayout() },
      { size: MODEL_GRAPH_SUB_BLOCK_SIZE, content: createModelGraphSubBlockContentLayout() },
    ];

    layouts.forEach(({ size, content }) => {
      expect(content.stats).toHaveLength(2);
      [content.title, ...content.stats].forEach((region) => {
        expect(region.x).toBeGreaterThanOrEqual(0);
        expect(region.y).toBeGreaterThanOrEqual(0);
        expect(region.x + region.width).toBeLessThanOrEqual(size.width);
        expect(region.y + region.height).toBeLessThanOrEqual(size.height);
      });
      expect(content.title.height).toBeGreaterThanOrEqual(content.title.fontSize + 3);
      content.stats.forEach((stat) => {
        expect(stat.height).toBeGreaterThanOrEqual(stat.fontSize + 3);
        expect(stat.lineSpacing).toBe(0);
      });
      expect(content.title.y + content.title.height).toBeLessThanOrEqual(content.stats[0]!.y);
      expect(content.stats[0]!.y + content.stats[0]!.height).toBeLessThanOrEqual(content.stats[1]!.y);
    });
  });

  it('accepts a main-card drop only inside the selected fixed slot after canvas offset and panning', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 400, y: 180, width: 1_000, height: 500 });
    const pan = { x: 40, y: 30 } as const;
    const [, core, output] = layout.mainNodes;
    const coreScreenPoint = modelGraphPointToScreen(core!, pan, layout.canvas);
    const outputScreenPoint = modelGraphPointToScreen(output!, pan, layout.canvas);
    const emptyScreenPoint = modelGraphPointToScreen({ x: 640, y: core!.y }, pan, layout.canvas);

    expect(isModelGraphMainBlockDropOnSelectedSlot(
      coreScreenPoint,
      'core-architecture',
      layout.mainNodes,
      pan,
      layout.canvas,
    )).toBe(true);
    expect(isModelGraphMainBlockDropOnSelectedSlot(
      outputScreenPoint,
      'core-architecture',
      layout.mainNodes,
      pan,
      layout.canvas,
    )).toBe(false);
    expect(isModelGraphMainBlockDropOnSelectedSlot(
      emptyScreenPoint,
      'core-architecture',
      layout.mainNodes,
      pan,
      layout.canvas,
    )).toBe(false);
    expect(isModelGraphMainBlockDropOnSelectedSlot(
      coreScreenPoint,
      null,
      layout.mainNodes,
      pan,
      layout.canvas,
    )).toBe(false);
    const input = layout.mainNodes.find((node) => node.slotId === 'input-representation')!;
    const outsideCanvasPan = { x: 300, y: 0 } as const;
    const outsideCanvasPoint = modelGraphPointToScreen(input, outsideCanvasPan, layout.canvas);
    expect(outsideCanvasPoint.x).toBeLessThan(layout.canvas.x);
    expect(isModelGraphMainBlockDropOnSelectedSlot(
      outsideCanvasPoint,
      'input-representation',
      layout.mainNodes,
      outsideCanvasPan,
      layout.canvas,
    )).toBe(false);
  });

  it('places the performance and service action bar below the graph and lower component panel', () => {
    const bounds = { x: 56, y: 162, width: 604, height: 472 } as const;
    const layout = createModelGraphWorkspaceLayout(bounds);

    expect(layout.library.y).toBeGreaterThan(layout.canvas.y + layout.canvas.height);
    expect(layout.statusBar.y).toBeGreaterThan(layout.library.y + layout.library.height);
    expect(layout.statusBar.x).toBe(bounds.x);
    expect(layout.statusBar.width).toBe(bounds.width);
    expect(layout.statusBar.y + layout.statusBar.height).toBe(bounds.y + bounds.height);
  });

  it('fits five metrics and the apply action inside a half-width model status bar', () => {
    const statusBar = { x: 56, y: 570, width: 604, height: 52 } as const;
    const layout = createModelStatusBarLayout(statusBar, 5);

    expect(layout.metrics).toHaveLength(5);
    expect(layout.metrics[0]!.left).toBeGreaterThanOrEqual(statusBar.x);
    layout.metrics.slice(1).forEach((metric, index) => {
      expect(metric.left).toBeGreaterThanOrEqual(layout.metrics[index]!.right);
    });
    expect(layout.metrics.at(-1)!.right).toBeLessThanOrEqual(layout.applyButton.left);
    expect(layout.applyButton.right).toBeLessThanOrEqual(statusBar.x + statusBar.width);
  });

  it('clips the draggable graph to the rounded canvas in absolute workspace coordinates', () => {
    const canvas = { x: 56, y: 162, width: 882, height: 396 } as const;

    expect(getModelGraphCanvasClip(canvas, 34)).toEqual({
      left: 90,
      right: 972,
      top: 162,
      bottom: 558,
      radius: MODEL_GRAPH_CANVAS_RADIUS,
    });
  });

  it('lays out a horizontally scrollable component row and clips a partially visible card at the right edge', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 472 });
    const clip = getModelGraphLibraryClip(layout.library, 34);
    const firstCenter = getModelGraphLibraryCardCenter(layout.library, 0, 0);
    const secondCenter = getModelGraphLibraryCardCenter(layout.library, 1, 0);
    const fourthCenter = getModelGraphLibraryCardCenter(layout.library, 3, 0);
    const fourthHitArea = getModelGraphLibraryCardHitArea(
      fourthCenter,
      MODEL_GRAPH_LIBRARY_CARD_WIDTH,
      clip,
      34,
    );
    const partialCenter = {
      x: clip.right - 34 - 4,
      y: firstCenter.y,
    };

    expect(clip).toEqual({
      left: layout.library.x + 34 + MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
      right: layout.library.x + 34 + layout.library.width - MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
      top: layout.library.y + MODEL_GRAPH_LIBRARY_CONTENT_TOP,
      bottom: layout.library.y + layout.library.height - 10,
    });
    expect(clip.bottom).toBeLessThan(layout.statusBar.y);
    expect(secondCenter.x - firstCenter.x).toBe(MODEL_GRAPH_LIBRARY_CARD_WIDTH + MODEL_GRAPH_LIBRARY_CARD_GAP);
    expect(firstCenter.y).toBe(secondCenter.y);
    expect(fourthCenter.x - MODEL_GRAPH_LIBRARY_CARD_WIDTH / 2).toBeLessThan(clip.right - 34);
    expect(fourthCenter.x + MODEL_GRAPH_LIBRARY_CARD_WIDTH / 2).toBeGreaterThan(clip.right - 34);
    expect(fourthHitArea).not.toBeNull();
    expect(fourthHitArea?.width).toBeLessThan(MODEL_GRAPH_LIBRARY_CARD_WIDTH);
    expect(getModelGraphLibraryCardHitArea(
      partialCenter,
      MODEL_GRAPH_LIBRARY_CARD_WIDTH,
      clip,
      34,
    )).toEqual({
      x: (8 - MODEL_GRAPH_LIBRARY_CARD_WIDTH) / 4,
      y: 0,
      width: MODEL_GRAPH_LIBRARY_CARD_WIDTH / 2 + 4,
      height: MODEL_GRAPH_LIBRARY_CARD_HEIGHT,
    });
  });

  it('scrolls the lower component row horizontally and clamps both ends', () => {
    const library = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 472 }).library;
    const maximum = getModelGraphLibraryMaximumScroll(library, 5);

    expect(maximum).toBeGreaterThan(0);
    expect(getModelGraphLibraryMaximumScroll(library, 3)).toBe(0);
    expect(getModelGraphLibraryScrollAfterWheel(0, 1, library, 5)).toBeGreaterThan(0);
    expect(getModelGraphLibraryScrollAfterWheel(maximum, 1, library, 5)).toBe(maximum);
    expect(getModelGraphLibraryScrollAfterWheel(0, -1, library, 5)).toBe(0);
    expect(getModelGraphLibraryScrollAfterWheel(maximum + 100, 0, library, 5)).toBe(maximum);
    expect(getModelGraphLibraryWheelDelta(24, 4)).toBe(24);
    expect(getModelGraphLibraryWheelDelta(-24, 4)).toBe(-24);
    expect(getModelGraphLibraryWheelDelta(4, 24)).toBe(24);
  });

  it('shows a horizontal scrollbar only for overflowing component cards and moves its thumb with wheel scroll', () => {
    const library = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 472 }).library;
    const maximum = getModelGraphLibraryMaximumScroll(library, 4);
    const start = getModelGraphLibraryScrollIndicator(library, 4, 0);
    const middle = getModelGraphLibraryScrollIndicator(library, 4, maximum / 2);
    const end = getModelGraphLibraryScrollIndicator(library, 4, maximum);

    expect(getModelGraphLibraryScrollIndicator(library, 3, 0)).toBeNull();
    expect(start).not.toBeNull();
    expect(start?.track).toMatchObject({
      x: library.x + MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING,
      width: library.width - MODEL_GRAPH_LIBRARY_HORIZONTAL_PADDING * 2,
      height: MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT,
    });
    expect(start?.thumb.x).toBe(start?.track.x);
    expect(start?.canScrollBackward).toBe(false);
    expect(start?.canScrollForward).toBe(true);
    expect(middle?.canScrollBackward).toBe(true);
    expect(middle?.canScrollForward).toBe(true);
    expect(end).not.toBeNull();
    expect(end!.thumb.x + end!.thumb.width).toBeCloseTo(end!.track.x + end!.track.width);
    expect(end?.canScrollBackward).toBe(true);
    expect(end?.canScrollForward).toBe(false);
  });

  it('pages the component row when the overflow track is pressed outside its thumb', () => {
    const library = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 472 }).library;
    const currentScroll = MODEL_GRAPH_LIBRARY_CARD_WIDTH + MODEL_GRAPH_LIBRARY_CARD_GAP;
    const indicator = getModelGraphLibraryScrollIndicator(library, 6, currentScroll)!;

    expect(MODEL_GRAPH_LIBRARY_SCROLLBAR_HIT_HEIGHT).toBeGreaterThan(MODEL_GRAPH_LIBRARY_SCROLLBAR_HEIGHT);
    expect(getModelGraphLibraryScrollAfterTrackPress(
      currentScroll,
      indicator.track.x,
      indicator,
      library,
      6,
    )).toBe(0);
    expect(getModelGraphLibraryScrollAfterTrackPress(
      currentScroll,
      indicator.track.x + indicator.track.width,
      indicator,
      library,
      6,
    )).toBe(currentScroll + MODEL_GRAPH_LIBRARY_CARD_WIDTH + MODEL_GRAPH_LIBRARY_CARD_GAP);
    expect(getModelGraphLibraryScrollAfterTrackPress(
      currentScroll,
      indicator.thumb.x + indicator.thumb.width / 2,
      indicator,
      library,
      6,
    )).toBe(currentScroll);
  });

  it('treats a stationary blank-canvas gesture as a click and movement beyond the threshold as a pan', () => {
    expect(isModelGraphCanvasClick({ x: 320, y: 240 }, { x: 322, y: 242 })).toBe(true);
    expect(isModelGraphCanvasClick({ x: 320, y: 240 }, { x: 328, y: 240 })).toBe(false);
    expect(getModelGraphLibrarySelectionAfterCanvasGesture(
      'core-architecture',
      { x: 320, y: 240 },
      { x: 322, y: 242 },
    )).toBeNull();
    expect(getModelGraphLibrarySelectionAfterCanvasGesture(
      'core-architecture',
      { x: 320, y: 240 },
      { x: 328, y: 240 },
    )).toBe('core-architecture');
  });

  it('adds symmetric overscan so canvas panning starts in all four directions and reaches wider bounds', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 460 });
    const bounds = getModelGraphPanBounds(MODEL_GRAPH_WORLD, layout.canvas);

    expect(bounds).toEqual({
      minimumX: -MODEL_GRAPH_PAN_OVERSCAN.x,
      maximumX: MODEL_GRAPH_WORLD.width - layout.canvas.width + MODEL_GRAPH_PAN_OVERSCAN.x,
      minimumY: -MODEL_GRAPH_PAN_OVERSCAN.y,
      maximumY: MODEL_GRAPH_WORLD.height - layout.canvas.height + MODEL_GRAPH_PAN_OVERSCAN.y,
    });
    expect(moveModelGraphPan({ x: 0, y: 0 }, { x: -24, y: -18 }, MODEL_GRAPH_WORLD, layout.canvas))
      .toEqual({ x: -24, y: -18 });
    expect(moveModelGraphPan({ x: 0, y: 0 }, { x: 24, y: 18 }, MODEL_GRAPH_WORLD, layout.canvas))
      .toEqual({ x: 24, y: 18 });

    const maximumPan = moveModelGraphPan({ x: 0, y: 0 }, { x: 4000, y: 4000 }, MODEL_GRAPH_WORLD, layout.canvas);
    const minimumPan = moveModelGraphPan({ x: 0, y: 0 }, { x: -4000, y: -4000 }, MODEL_GRAPH_WORLD, layout.canvas);
    expect(maximumPan).toEqual({ x: bounds.maximumX, y: bounds.maximumY });
    expect(minimumPan).toEqual({ x: bounds.minimumX, y: bounds.minimumY });
    expect(bounds.maximumX - bounds.minimumX).toBeGreaterThan(780);

    const graphPoint = screenToModelGraphPoint(
      { x: layout.canvas.x + 120, y: layout.canvas.y + 90 },
      minimumPan,
      layout.canvas,
    );
    expect(graphPoint).toEqual({ x: minimumPan.x + 120, y: minimumPan.y + 90 });
  });

  it('lets a dragged sub-block center reach every edge of the visible canvas', () => {
    const canvas = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 460 }).canvas;

    expect(clampModelGraphSubBlockDragPosition(
      { x: canvas.x - 400, y: canvas.y - 400 },
      canvas,
    )).toEqual({ x: canvas.x, y: canvas.y });
    expect(clampModelGraphSubBlockDragPosition(
      { x: canvas.x + canvas.width + 400, y: canvas.y + canvas.height + 400 },
      canvas,
    )).toEqual({ x: canvas.x + canvas.width, y: canvas.y + canvas.height });
  });

  it('keeps visible negative overscan coordinates when installing and moving a sub-block', () => {
    const canvas = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 460 }).canvas;

    expect(getModelGraphSubBlockWorldPosition(
      { x: canvas.x + 240, y: canvas.y },
      { x: 0, y: -80 },
      canvas,
    )).toEqual({
      x: 240,
      y: -80,
    });
  });

  it('keeps a full sub-block inside all four placement overscan edges', () => {
    const canvas = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 604, height: 460 }).canvas;
    const minimumPan = {
      x: -MODEL_GRAPH_PAN_OVERSCAN.x,
      y: -MODEL_GRAPH_PAN_OVERSCAN.y,
    } as const;
    const maximumPan = {
      x: MODEL_GRAPH_WORLD.width - canvas.width + MODEL_GRAPH_PAN_OVERSCAN.x,
      y: MODEL_GRAPH_WORLD.height - canvas.height + MODEL_GRAPH_PAN_OVERSCAN.y,
    } as const;

    expect(MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS).toEqual({
      minimumX: -MODEL_GRAPH_PAN_OVERSCAN.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
      maximumX: MODEL_GRAPH_WORLD.width + MODEL_GRAPH_PAN_OVERSCAN.x - MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
      minimumY: -MODEL_GRAPH_PAN_OVERSCAN.y + MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
      maximumY: MODEL_GRAPH_WORLD.height + MODEL_GRAPH_PAN_OVERSCAN.y - MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
    });
    expect(getModelGraphSubBlockWorldPosition(
      {
        x: canvas.x + MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
        y: canvas.y + MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
      },
      minimumPan,
      canvas,
    )).toEqual({
      x: MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.minimumX,
      y: MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.minimumY,
    });
    expect(getModelGraphSubBlockWorldPosition(
      {
        x: canvas.x + canvas.width - MODEL_GRAPH_SUB_BLOCK_SIZE.width / 2,
        y: canvas.y + canvas.height - MODEL_GRAPH_SUB_BLOCK_SIZE.height / 2,
      },
      maximumPan,
      canvas,
    )).toEqual({
      x: MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.maximumX,
      y: MODEL_GRAPH_SUB_BLOCK_PLACEMENT_BOUNDS.maximumY,
    });
  });

  it('recomputes a connected cable from the live sub-block position while its main-port target stays fixed', () => {
    const target = { x: 680, y: 210 } as const;
    const before = createModelGraphCableGeometry({ x: 240, y: 170 }, target);
    const duringDrag = createModelGraphCableGeometry({ x: 390, y: 310 }, target);

    expect(before.from).toEqual({ x: 240, y: 170 });
    expect(duringDrag.from).toEqual({ x: 390, y: 310 });
    expect(duringDrag.fromControl).not.toEqual(before.fromControl);
    expect(duringDrag.to).toEqual(target);
  });

  it('keeps cable controls between closely spaced zigzag nodes instead of folding them backward', () => {
    const [input, core, output] = createModelGraphWorkspaceLayout({ x: 0, y: 0, width: 604, height: 260 }).mainNodes;
    const inputToCore = createModelGraphCableGeometry(
      { x: input!.x + input!.width / 2, y: input!.y },
      { x: core!.x - core!.width / 2, y: core!.y },
    );
    const coreToOutput = createModelGraphCableGeometry(
      { x: core!.x + core!.width / 2, y: core!.y },
      { x: output!.x - output!.width / 2, y: output!.y },
    );

    [inputToCore, coreToOutput].forEach((geometry) => {
      expect(geometry.fromControl.x).toBeGreaterThanOrEqual(geometry.from.x);
      expect(geometry.fromControl.x).toBeLessThanOrEqual(geometry.to.x);
      expect(geometry.toControl.x).toBeGreaterThanOrEqual(geometry.from.x);
      expect(geometry.toControl.x).toBeLessThanOrEqual(geometry.to.x);
      expect(geometry.fromControl.x).toBeLessThanOrEqual(geometry.toControl.x);
    });
    expect(inputToCore.to.y).toBeGreaterThan(inputToCore.from.y);
    expect(coreToOutput.to.y).toBeLessThan(coreToOutput.from.y);
  });

  it('filters an indented main slot picker to blocks compatible with that exact slot', () => {
    const blocks = [
      { id: 'input-a', kind: 'main' as const, compatibleSlotIds: ['input-representation'], isInstalled: false },
      { id: 'input-used', kind: 'main' as const, compatibleSlotIds: ['input-representation'], isInstalled: true },
      { id: 'core-a', kind: 'main' as const, compatibleSlotIds: ['core-architecture'], isInstalled: false },
      { id: 'sub-a', kind: 'auxiliary' as const, compatibleSlotIds: ['input-representation'], isInstalled: false },
    ];

    expect(filterMainBlocksForSlot(blocks, 'input-representation').map((block) => block.id)).toEqual(['input-a']);
  });

  it('shows only unused sub blocks in the block library', () => {
    const blocks = [
      { id: 'main-a', kind: 'main' as const, isInstalled: false },
      { id: 'cache', kind: 'socket-enhancement' as const, isInstalled: true },
      { id: 'context', kind: 'auxiliary' as const, isInstalled: false },
    ];

    expect(filterSubBlocksForLibrary(blocks).map((block) => block.id)).toEqual(['context']);
  });

  it('presents disabled apply reasons and fades their alert after a one-second hold', () => {
    expect(createModelApplyAlertPresentation('model-graph-incomplete')).toEqual({
      title: '서비스 적용 불가',
      message: '입력·핵심·출력 메인 블럭을 모두 설치해야 합니다.',
      holdMs: MODEL_APPLY_ALERT_HOLD_MS,
      fadeMs: MODEL_APPLY_ALERT_FADE_MS,
    });
    expect(createModelApplyAlertPresentation('model-unchanged').message)
      .toBe('현재 서비스 모델과 다른 변경 사항이 없습니다.');
    expect(MODEL_APPLY_ALERT_HOLD_MS).toBe(1_000);
  });

  it('formats every service-relative stat delta with positive, negative, and neutral tones', () => {
    expect(getModelStatDeltaPresentation(2)).toEqual({ text: '+2', tone: 'positive' });
    expect(getModelStatDeltaPresentation(-1.5)).toEqual({ text: '-1.5', tone: 'negative' });
    expect(getModelStatDeltaPresentation(0)).toEqual({ text: '±0', tone: 'neutral' });
  });

  it('limits service-relative stat deltas to two decimal places without exposing floating-point residue', () => {
    expect(getModelStatDeltaPresentation(0.9 - 0.85)).toEqual({ text: '+0.05', tone: 'positive' });
    expect(getModelStatDeltaPresentation(0.85 - 0.9)).toEqual({ text: '-0.05', tone: 'negative' });
    expect(getModelStatDeltaPresentation(Number.EPSILON)).toEqual({ text: '±0', tone: 'neutral' });
  });

  it('explains four direct metrics and the calculated server burden above the status bar', () => {
    expect(createModelStatTooltipPresentation('quality')).toEqual({
      title: '품질',
      description: '응답 가치를 높여 요청당 판매 단가를 올리지만 서버 부담도 늘립니다.',
      direction: '높을수록 좋음',
    });
    expect(createModelStatTooltipPresentation('hallucinationRate')).toEqual({
      title: '환각률',
      description: '사실과 다르거나 근거 없는 내용을 생성하는 경향을 나타냅니다.',
      direction: '낮을수록 좋음',
    });
    expect(createModelStatTooltipPresentation('generationSpeed')).toMatchObject({
      title: '생성 속도',
      description: expect.stringContaining('요청 처리'),
      direction: '높을수록 좋음',
    });
    expect(createModelStatTooltipPresentation('contextWindow').title).toBe('문맥');
    expect(createModelStatTooltipPresentation('serverBurden')).toMatchObject({
      title: '서버 부담',
      direction: '낮을수록 좋음',
    });

    const statusBar = { x: 56, y: 570, width: 1_146, height: 52 } as const;
    const leftTooltip = getModelStatTooltipLayout(60, statusBar);
    const rightTooltip = getModelStatTooltipLayout(1_198, statusBar);
    expect(leftTooltip.x).toBeGreaterThanOrEqual(statusBar.x);
    expect(rightTooltip.x + rightTooltip.width).toBeLessThanOrEqual(statusBar.x + statusBar.width);
    expect(leftTooltip.y + leftTooltip.height).toBeLessThan(statusBar.y);
  });

  it('uses the bright popover palette and readable type sizes for every model-stat tooltip label', () => {
    expect(MODEL_STAT_TOOLTIP_STYLE.surface).toEqual({
      fillColor: UI_THEME.color.surface100,
      fillAlpha: UI_THEME.alpha.workspace,
      borderColor: UI_THEME.color.surface300,
    });
    expect(MODEL_STAT_TOOLTIP_STYLE.title.color).toBe(UI_THEME.text.strong);
    expect(MODEL_STAT_TOOLTIP_STYLE.direction.color).toBe(UI_THEME.text.primary);
    expect(MODEL_STAT_TOOLTIP_STYLE.description.color).toBe(UI_THEME.text.body);

    const textStyles = [
      MODEL_STAT_TOOLTIP_STYLE.title,
      MODEL_STAT_TOOLTIP_STYLE.direction,
      MODEL_STAT_TOOLTIP_STYLE.description,
    ];
    textStyles.forEach((style) => {
      expect(style.fontSize).toBeGreaterThanOrEqual(11);
      expect(contrastRatio(style.color, MODEL_STAT_TOOLTIP_STYLE.surface.fillColor)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
