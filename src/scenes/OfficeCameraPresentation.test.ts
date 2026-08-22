import { describe, expect, it } from 'vitest';
import {
  OFFICE_CAMERA_FRAME_CONFIG,
  createOfficeCameraFocusScroll,
  createOfficeCameraFrame,
  shouldFrameFacility,
} from './OfficeCameraPresentation';

describe('office camera presentation', () => {
  it('centers the home shell and floor diamond at a readable zoom between the HUD and dock', () => {
    const frame = createOfficeCameraFrame({
      footprint: { width: 6, height: 5 },
      floorOrigin: { x: 525, y: 150 },
      viewport: { width: 1280, height: 720 },
      shell: { width: 448, height: 320, origin: { x: 207.999928, y: 109.163704 } },
    });

    expect(frame.zoom).toBeGreaterThan(1);
    expect(frame.zoom).toBeLessThanOrEqual(OFFICE_CAMERA_FRAME_CONFIG.maximumZoom);
    expect(frame.focus.x).toBeCloseTo(frame.contentBounds.x + frame.contentBounds.width / 2);
    expect(frame.focus.y).toBeCloseTo(frame.contentBounds.y + frame.contentBounds.height / 2);
    const projectedFocus = projectWorldPoint(frame, frame.focus, 1280, 720);
    expect(projectedFocus.x).toBeCloseTo(640);
    expect(projectedFocus.y).toBeCloseTo(359);
    expectProjectsInsideSafeViewport(frame, 1280, 720);
    expect(frame.cameraBounds.width).toBeGreaterThan(1280 / OFFICE_CAMERA_FRAME_CONFIG.minimumZoom);
    expect(frame.cameraBounds.height).toBeGreaterThan(720 / OFFICE_CAMERA_FRAME_CONFIG.minimumZoom);
  });

  it('fits the largest shell and runtime floor together without entering the top HUD or bottom dock', () => {
    const frame = createOfficeCameraFrame({
      footprint: { width: 24, height: 16 },
      floorOrigin: { x: 525, y: 150 },
      viewport: { width: 1280, height: 720 },
      shell: { width: 1376, height: 784, origin: { x: 559.99998, y: 109.163713 } },
    });

    expect(frame.zoom).toBeGreaterThanOrEqual(OFFICE_CAMERA_FRAME_CONFIG.minimumZoom);
    expect(frame.zoom).toBeGreaterThan(0.5);
    expect(frame.zoom).toBeLessThan(0.65);
    expectProjectsInsideSafeViewport(frame, 1280, 720);
    expect(frame.cameraBounds.x).toBeLessThan(frame.scroll.x);
    expect(frame.cameraBounds.y).toBeLessThan(frame.scroll.y);
  });

  it('uses a named wall and object margin when a production shell is unavailable', () => {
    const frame = createOfficeCameraFrame({
      footprint: { width: 10, height: 8 },
      floorOrigin: { x: 525, y: 150 },
      viewport: { width: 1280, height: 720 },
    });

    expect(frame.contentBounds.y).toBe(134 - OFFICE_CAMERA_FRAME_CONFIG.wallRise);
    expectProjectsInsideSafeViewport(frame, 1280, 720);
  });

  it('frames once for initial load or a changed facility, not on ordinary rerenders', () => {
    expect(shouldFrameFacility(null, 'home-1')).toBe(true);
    expect(shouldFrameFacility('home-1', 'home-1')).toBe(false);
    expect(shouldFrameFacility('home-1', 'starter-office-1')).toBe(true);
  });

  it('scrolls a requested office target into the unobscured viewport center at the current zoom', () => {
    const target = { x: 412, y: 286 };
    const zoom = 0.8;
    const scroll = createOfficeCameraFocusScroll(target, zoom, { width: 1280, height: 720 });
    const viewportCenter = { x: 640, y: 360 };
    const projected = {
      x: viewportCenter.x + zoom * (target.x - scroll.x - viewportCenter.x),
      y: viewportCenter.y + zoom * (target.y - scroll.y - viewportCenter.y),
    };

    expect(projected).toEqual({ x: 640, y: 359 });
  });
});

function expectProjectsInsideSafeViewport(
  frame: ReturnType<typeof createOfficeCameraFrame>,
  viewportWidth: number,
  viewportHeight: number,
): void {
  const projectedTopLeft = projectWorldPoint(frame, { x: frame.contentBounds.x, y: frame.contentBounds.y }, viewportWidth, viewportHeight);
  const projectedBottomRight = projectWorldPoint(frame, {
    x: frame.contentBounds.x + frame.contentBounds.width,
    y: frame.contentBounds.y + frame.contentBounds.height,
  }, viewportWidth, viewportHeight);
  const projectedLeft = projectedTopLeft.x;
  const projectedTop = projectedTopLeft.y;
  const projectedRight = projectedBottomRight.x;
  const projectedBottom = projectedBottomRight.y;
  expect(projectedLeft).toBeGreaterThanOrEqual(OFFICE_CAMERA_FRAME_CONFIG.safeInsets.left - 0.001);
  expect(projectedTop).toBeGreaterThanOrEqual(OFFICE_CAMERA_FRAME_CONFIG.safeInsets.top - 0.001);
  expect(projectedRight).toBeLessThanOrEqual(viewportWidth - OFFICE_CAMERA_FRAME_CONFIG.safeInsets.right + 0.001);
  expect(projectedBottom).toBeLessThanOrEqual(viewportHeight - OFFICE_CAMERA_FRAME_CONFIG.safeInsets.bottom + 0.001);
}

function projectWorldPoint(
  frame: ReturnType<typeof createOfficeCameraFrame>,
  point: { readonly x: number; readonly y: number },
  viewportWidth: number,
  viewportHeight: number,
): { readonly x: number; readonly y: number } {
  const viewportCenter = { x: viewportWidth / 2, y: viewportHeight / 2 };
  return {
    x: viewportCenter.x + frame.zoom * (point.x - frame.scroll.x - viewportCenter.x),
    y: viewportCenter.y + frame.zoom * (point.y - frame.scroll.y - viewportCenter.y),
  };
}
