import { describe, expect, it, vi } from 'vitest';
import {
  createAnchoredVisibleWorldRectangle,
  projectWorldRectanglesToLogicalScreen,
  resolveStarterRackTutorialTarget,
} from './OfficeTutorialTargetPresentation';

describe('office tutorial target presentation', () => {
  it('uses the authored visible pixels instead of the transparent texture canvas', () => {
    expect(createAnchoredVisibleWorldRectangle({
      worldAnchor: { x: 525, y: 310 },
      pixelAuthoritativeOrigin1x: [128, 160],
      visibleBoundsPixels1x: { x: 91, y: 47, width: 74, height: 126 },
    })).toEqual({
      left: 488,
      top: 197,
      right: 562,
      bottom: 323,
    });
  });

  it('projects visible bounds before Phaser pre-render identically at 1x and 2x quality', () => {
    const worldRectangles = [{
      left: 435.999954,
      top: 94.227306,
      right: 485.999954,
      bottom: 194.227306,
    }];
    const oneX = projectWorldRectanglesToLogicalScreen({
      worldRectangles,
      camera: {
        scrollX: -99,
        scrollY: -211.1071428571429,
        width: 1280,
        height: 720,
        zoom: 1.12,
      },
      renderScale: 1,
    });
    const twoX = projectWorldRectanglesToLogicalScreen({
      worldRectangles,
      camera: {
        scrollX: -419,
        scrollY: -391.1071428571429,
        width: 1920,
        height: 1080,
        zoom: 1.68,
      },
      renderScale: 1.5,
    });

    expect(twoX.x).toBeCloseTo(oneX.x);
    expect(twoX.y).toBeCloseTo(oneX.y);
    expect(twoX.width).toBeCloseTo(oneX.width);
    expect(twoX.height).toBeCloseTo(oneX.height);
    expect(oneX).toMatchObject({ width: 56, height: 112 });
  });

  it('resolves the rendered item whose rack definition is the tutorial starter rack', () => {
    const getPlacedItemLogicalScreenBounds = vi.fn(() => ({ x: 430, y: 260, width: 92, height: 146 }));

    expect(resolveStarterRackTutorialTarget({
      racks: [
        { itemId: 'rack-player-bought', definitionId: 'expansion-rack' },
        { itemId: 'rack-starter', definitionId: 'home-compact-rack' },
      ],
      starterRackDefinitionId: 'home-compact-rack',
      getPlacedItemLogicalScreenBounds,
    })).toEqual({ x: 430, y: 260, width: 92, height: 146 });
    expect(getPlacedItemLogicalScreenBounds).toHaveBeenCalledExactlyOnceWith('rack-starter');
  });

  it('fails descriptively when the starter rack is absent or has no rendered projection', () => {
    expect(() => resolveStarterRackTutorialTarget({
      racks: [],
      starterRackDefinitionId: 'home-compact-rack',
      getPlacedItemLogicalScreenBounds: () => null,
    })).toThrow(/starter rack definition 'home-compact-rack'.*no matching rack/i);

    expect(() => resolveStarterRackTutorialTarget({
      racks: [{ itemId: 'rack-starter', definitionId: 'home-compact-rack' }],
      starterRackDefinitionId: 'home-compact-rack',
      getPlacedItemLogicalScreenBounds: () => null,
    })).toThrow(/starter rack item 'rack-starter'.*rendered projection/i);
  });
});
