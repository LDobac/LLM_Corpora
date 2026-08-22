import { describe, expect, it } from 'vitest';
import {
  MODEL_APPLY_ALERT_FADE_MS,
  MODEL_APPLY_ALERT_HOLD_MS,
  MODEL_GRAPH_CANVAS_RADIUS,
  MODEL_GRAPH_WORLD,
  createModelGraphCableGeometry,
  createModelStatTooltipPresentation,
  createModelGraphWorkspaceLayout,
  createModelApplyAlertPresentation,
  filterMainBlocksForSlot,
  filterSubBlocksForLibrary,
  getModelGraphCanvasClip,
  getModelGraphLibraryCardHitArea,
  getModelGraphLibraryClip,
  getModelGraphLibrarySubtitle,
  getModelGraphLibrarySelectionAfterCanvasGesture,
  getModelStatDeltaPresentation,
  getModelStatTooltipLayout,
  isModelGraphCanvasClick,
  moveModelGraphPan,
  screenToModelGraphPoint,
} from './ModelGraphWorkspacePresentation';

describe('model graph workspace presentation', () => {
  it('omits the compatibility subtext while a main-slot picker is open', () => {
    expect(getModelGraphLibrarySubtitle(true)).toBeNull();
    expect(getModelGraphLibrarySubtitle(false)).toBe('카드를 캔버스로 드래그하세요');
  });

  it('places fixed input, larger core, and output main nodes from left to right with top and bottom ports', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 100, y: 140, width: 900, height: 480 });
    const [input, core, output] = layout.mainNodes;

    expect(input?.slotId).toBe('input-representation');
    expect(core?.slotId).toBe('core-architecture');
    expect(output?.slotId).toBe('output-generation');
    expect(input!.x).toBeLessThan(core!.x);
    expect(core!.x).toBeLessThan(output!.x);
    expect(core!.width).toBeGreaterThan(input!.width);
    expect(core!.height).toBeGreaterThan(output!.height);
    expect(core!.ports.map((port) => port.side)).toEqual(['top', 'bottom']);
    expect(layout.library.x).toBeGreaterThan(layout.canvas.x);
  });

  it('places the performance and service action bar below both graph panels', () => {
    const bounds = { x: 56, y: 162, width: 1_146, height: 460 } as const;
    const layout = createModelGraphWorkspaceLayout(bounds);

    expect(layout.canvas.height).toBe(layout.library.height);
    expect(layout.statusBar.y).toBeGreaterThan(layout.canvas.y + layout.canvas.height);
    expect(layout.statusBar.y).toBeGreaterThan(layout.library.y + layout.library.height);
    expect(layout.statusBar.x).toBe(bounds.x);
    expect(layout.statusBar.width).toBe(bounds.width);
    expect(layout.statusBar.y + layout.statusBar.height).toBe(bounds.y + bounds.height);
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

  it('clips partially scrolled library cards before the status bar and limits their hit area to the visible portion', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 56, y: 162, width: 1_146, height: 460 });
    const clip = getModelGraphLibraryClip(layout.library, 34);
    const partialCenter = clip.bottom - 4;

    expect(clip).toEqual({
      left: layout.library.x + 34 + 10,
      right: layout.library.x + 34 + layout.library.width - 10,
      top: layout.library.y + 58,
      bottom: layout.library.y + layout.library.height - 10,
    });
    expect(clip.bottom).toBeLessThan(layout.statusBar.y);
    expect(getModelGraphLibraryCardHitArea(
      { x: layout.library.x + layout.library.width / 2, y: partialCenter },
      layout.library.width - 20,
      clip,
      34,
    )).toEqual({ x: 0, y: -11, width: layout.library.width - 20, height: 30 });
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

  it('clamps draggable canvas panning and converts screen points back into stable graph coordinates', () => {
    const layout = createModelGraphWorkspaceLayout({ x: 40, y: 80, width: 1000, height: 500 });
    const pan = moveModelGraphPan({ x: 0, y: 0 }, { x: 4000, y: -4000 }, MODEL_GRAPH_WORLD, layout.canvas);
    const graphPoint = screenToModelGraphPoint({ x: layout.canvas.x + 120, y: layout.canvas.y + 90 }, pan, layout.canvas);

    expect(pan.x).toBeGreaterThanOrEqual(0);
    expect(pan.y).toBeGreaterThanOrEqual(0);
    expect(pan.x).toBeLessThanOrEqual(MODEL_GRAPH_WORLD.width - layout.canvas.width);
    expect(pan.y).toBeLessThanOrEqual(MODEL_GRAPH_WORLD.height - layout.canvas.height);
    expect(graphPoint).toEqual({ x: pan.x + 120, y: pan.y + 90 });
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
});
