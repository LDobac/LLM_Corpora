import { describe, expect, it } from 'vitest';
import {
  RESEARCH_CANVAS_ZOOM,
  getResearchCanvasFitZoom,
  resolveResearchCanvasViewPan,
} from './ResearchOverlayPresentation';

describe('research canvas view state', () => {
  it('opens at sixty percent while retaining the content-derived full-tree zoom-out boundary', () => {
    const fitZoom = getResearchCanvasFitZoom(
      { width: 2_256, height: 1_704 },
      { width: 360, height: 480 },
    );

    expect(RESEARCH_CANVAS_ZOOM).toMatchObject({ default: 0.6, min: 0.2, max: 1.4, step: 0.1 });
    expect(fitZoom).toBe(0.1595);
    expect(RESEARCH_CANVAS_ZOOM.default).toBeGreaterThan(fitZoom);
  });

  it('restores the last pan or focuses the basic research when there is no view history', () => {
    const layout = { width: 1_620, height: 1_704 };
    const viewport = { width: 360, height: 480 };
    const basicResearch = { x: 810, y: 68 };
    const lastPan = { x: 312, y: 420 };
    const openingZoom = RESEARCH_CANVAS_ZOOM.default;
    const openingPan = resolveResearchCanvasViewPan(
      null,
      basicResearch,
      openingZoom,
      layout,
      viewport,
    );

    expect(resolveResearchCanvasViewPan(lastPan, basicResearch, openingZoom, layout, viewport)).toEqual(lastPan);
    expect(openingPan).toEqual({ x: 306, y: 0 });
    expect(basicResearch.x * openingZoom - openingPan.x).toBe(viewport.width / 2);
    expect(openingPan.y).toBe(0);
  });

  it('clamps a remembered pan when the current content boundary becomes smaller', () => {
    expect(resolveResearchCanvasViewPan(
      { x: 800, y: 900 },
      undefined,
      0.6,
      { width: 1_000, height: 1_000 },
      { width: 360, height: 480 },
    )).toEqual({ x: 240, y: 120 });
  });
});
