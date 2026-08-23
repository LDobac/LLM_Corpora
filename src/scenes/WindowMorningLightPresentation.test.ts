import { describe, expect, it } from 'vitest';
import { createWindowMorningLightPresentation, WINDOW_MORNING_LIGHT_CONFIG } from './WindowMorningLightPresentation';

const homeWindowModules = [
  { frame: 'rear-window-y-left' as const, worldPosition: { x: 589, y: 182 } },
  { frame: 'rear-window-y-right' as const, worldPosition: { x: 621, y: 198 } },
];
const homeWindowFrames = ['rear-window-y-left', 'rear-window-y-right'] as const;

describe('window morning light presentation', () => {
  it('owns shaft pulse tuning outside the coordinating scene', () => {
    expect(WINDOW_MORNING_LIGHT_CONFIG.shaftPulse).toEqual({
      alpha: 0.82,
      durationMs: 3900,
      ease: 'Sine.easeInOut',
    });
  });

  it('projects warm light shafts and drifting dust from the home window toward the floor', () => {
    const presentation = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: homeWindowModules,
      windowFrames: homeWindowFrames,
    });

    expect(presentation).not.toBeNull();
    expect(presentation?.shafts).toHaveLength(3);
    expect(presentation?.shafts.every((shaft) => (
      Math.max(...shaft.points.map((point) => point.y)) > Math.max(...shaft.points.slice(0, 2).map((point) => point.y))
    ))).toBe(true);
    expect(presentation?.dustLayers.flatMap((layer) => layer.motes).length).toBeGreaterThanOrEqual(12);
    expect(new Set(presentation?.dustLayers.map((layer) => layer.durationMs)).size).toBeGreaterThan(1);
  });

  it('stops every shaft and dust mote at the marked mid-floor boundary', () => {
    const presentation = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: homeWindowModules,
      windowFrames: homeWindowFrames,
    });
    const markedBoundaryWorldY = 238;

    expect(Math.max(...presentation!.shafts.flatMap((shaft) => shaft.points.map((point) => point.y))))
      .toBeLessThanOrEqual(markedBoundaryWorldY);
    expect(Math.max(...presentation!.dustLayers.flatMap((layer) => layer.motes.map((mote) => mote.y))))
      .toBeLessThanOrEqual(markedBoundaryWorldY);
  });

  it('is deterministic regardless of rear-module ordering', () => {
    const forward = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: homeWindowModules,
      windowFrames: homeWindowFrames,
    });
    const reversed = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: [...homeWindowModules].reverse(),
      windowFrames: homeWindowFrames,
    });

    expect(reversed).toEqual(forward);
  });

  it('uses the facility presentation capability instead of a facility visual key', () => {
    expect(createWindowMorningLightPresentation({
      ambientEffect: undefined,
      rearModules: homeWindowModules,
    })).toBeNull();

    expect(createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: homeWindowModules,
    })).toBeNull();
    expect(createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: homeWindowModules.slice(0, 1),
      windowFrames: homeWindowFrames,
    })).toBeNull();
  });

  it('projects from caller-defined window frames without depending on their module order', () => {
    const alternateWindowFrames = ['atrium-window-left', 'atrium-window-right'] as const;
    const alternateWindowModules = [
      { frame: 'atrium-window-right', worldPosition: { x: 621, y: 198 } },
      { frame: 'rear-wall-y', worldPosition: { x: 557, y: 166 } },
      { frame: 'atrium-window-left', worldPosition: { x: 589, y: 182 } },
    ];

    const presentation = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: alternateWindowModules,
      windowFrames: alternateWindowFrames,
    });
    const reversed = createWindowMorningLightPresentation({
      ambientEffect: 'window-morning-light',
      rearModules: [...alternateWindowModules].reverse(),
      windowFrames: alternateWindowFrames,
    });

    expect(presentation).not.toBeNull();
    expect(reversed).toEqual(presentation);
  });
});
