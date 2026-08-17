import { describe, expect, it } from 'vitest';
import { getRuntimeRenderQualityProfile } from '../game/RuntimeRenderQuality';
import { configureLogicalViewportLayer, getFixedLogicalViewportOffset } from './LogicalViewportLayer';

describe('logical viewport layers', () => {
  it('keeps static Scene layers on the camera scroll that projects 1280x720 across the backbuffer', () => {
    const calls: Array<[number, number]> = [];
    const layer = {
      setScrollFactor(x: number, y = x) {
        calls.push([x, y]);
        return layer;
      },
    };

    expect(configureLogicalViewportLayer(layer)).toBe(layer);
    expect(calls).toEqual([[1, 1]]);
  });

  it('offsets only genuinely scroll-independent layers into the centered logical viewport', () => {
    expect(getFixedLogicalViewportOffset(getRuntimeRenderQualityProfile('1x'))).toEqual({ x: 0, y: 0 });
    expect(getFixedLogicalViewportOffset(getRuntimeRenderQualityProfile('2x'))).toEqual({ x: 320, y: 180 });
  });

  it('projects both static UI and scroll-independent background corners across the 2x backbuffer', () => {
    const profile = getRuntimeRenderQualityProfile('2x');
    const cameraOrigin = { x: profile.backbufferWidth / 2, y: profile.backbufferHeight / 2 };
    const cameraScroll = getFixedLogicalViewportOffset(profile);
    const project = (
      point: { readonly x: number; readonly y: number },
      layerPosition: { readonly x: number; readonly y: number },
      scrollFactor: number,
    ) => ({
      x: cameraOrigin.x + profile.renderScale * (
        point.x + layerPosition.x + cameraScroll.x * scrollFactor - cameraOrigin.x
      ),
      y: cameraOrigin.y + profile.renderScale * (
        point.y + layerPosition.y + cameraScroll.y * scrollFactor - cameraOrigin.y
      ),
    });

    expect(project({ x: 0, y: 0 }, { x: 0, y: 0 }, 1)).toEqual({ x: 0, y: 0 });
    expect(project({ x: profile.logicalWidth, y: profile.logicalHeight }, { x: 0, y: 0 }, 1)).toEqual({
      x: profile.backbufferWidth,
      y: profile.backbufferHeight,
    });
    expect(project({ x: 0, y: 0 }, cameraScroll, 0)).toEqual({ x: 0, y: 0 });
    expect(project({ x: profile.logicalWidth, y: profile.logicalHeight }, cameraScroll, 0)).toEqual({
      x: profile.backbufferWidth,
      y: profile.backbufferHeight,
    });
  });
});
