import { describe, expect, it } from 'vitest';
import {
  applyRuntimeRenderQuality,
  getLogicalViewportCenter,
  getReadableFontSize,
  getRuntimeRenderQualityProfile,
  logicalPointFromRenderPoint,
  logicalScrollToRenderCamera,
  logicalZoomFromRenderZoom,
  renderCameraScrollToLogical,
  renderZoomFromLogicalZoom,
  snapLogicalCoordinateToRenderPixel,
} from './RuntimeRenderQuality';

describe('runtime render quality', () => {
  it('maps the default 2x tier to 2x assets and a 1920x1080 backbuffer without changing the logical viewport', () => {
    expect(getRuntimeRenderQualityProfile('2x')).toEqual({
      resolution: '2x',
      logicalWidth: 1280,
      logicalHeight: 720,
      backbufferWidth: 1920,
      backbufferHeight: 1080,
      renderScale: 1.5,
      textResolution: 1.5,
    });
  });

  it('maps the 1x tier to 1x assets and a 1280x720 backbuffer', () => {
    expect(getRuntimeRenderQualityProfile('1x')).toEqual({
      resolution: '1x',
      logicalWidth: 1280,
      logicalHeight: 720,
      backbufferWidth: 1280,
      backbufferHeight: 720,
      renderScale: 1,
      textResolution: 1,
    });
  });

  it('converts render coordinates and camera zoom back to the shared logical coordinate system', () => {
    const profile = getRuntimeRenderQualityProfile('2x');
    expect(logicalPointFromRenderPoint({ x: 960, y: 540 }, profile)).toEqual({ x: 640, y: 360 });
    expect(getLogicalViewportCenter(profile)).toEqual({ x: 640, y: 360 });
    expect(renderZoomFromLogicalZoom(1.2, profile)).toBeCloseTo(1.8);
    expect(logicalZoomFromRenderZoom(1.8, profile)).toBeCloseTo(1.2);
  });

  it('offsets Phaser camera scroll so a larger backbuffer keeps the same logical world center', () => {
    const profile = getRuntimeRenderQualityProfile('2x');
    expect(logicalScrollToRenderCamera({ x: 100, y: 50 }, profile)).toEqual({ x: -220, y: -130 });
    expect(renderCameraScrollToLogical({ x: -220, y: -130 }, profile)).toEqual({ x: 100, y: 50 });
  });

  it('resizes the backbuffer from the selected quality profile', () => {
    const calls: Array<[number, number]> = [];
    applyRuntimeRenderQuality({ setGameSize: (width, height) => { calls.push([width, height]); } }, '2x');
    applyRuntimeRenderQuality({ setGameSize: (width, height) => { calls.push([width, height]); } }, '1x');
    expect(calls).toEqual([[1920, 1080], [1280, 720]]);
  });

  it('snaps scaled research text and UI positions to whole render pixels', () => {
    const profile = getRuntimeRenderQualityProfile('2x');
    expect(snapLogicalCoordinateToRenderPixel(10.2, profile)).toBe(10);
    expect(snapLogicalCoordinateToRenderPixel(10.4, profile)).toBeCloseTo(10.6666666667);
  });

  it('raises undersized labels to the approved readable minimum', () => {
    expect(getReadableFontSize(9)).toBe(11);
    expect(getReadableFontSize(9.5)).toBe(11);
    expect(getReadableFontSize(11)).toBe(11);
    expect(getReadableFontSize(14)).toBe(14);
  });
});
