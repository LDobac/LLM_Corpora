import { describe, expect, it } from 'vitest';
import { createWindowMorningLightPresentation } from './WindowMorningLightPresentation';

const homeWindowModules = [
  { frame: 'rear-window-y-left' as const, worldPosition: { x: 589, y: 182 } },
  { frame: 'rear-window-y-right' as const, worldPosition: { x: 621, y: 198 } },
];

describe('window morning light presentation', () => {
  it('projects warm light shafts and drifting dust from the home window toward the floor', () => {
    const presentation = createWindowMorningLightPresentation({
      facilityVisualKey: 'home',
      rearModules: homeWindowModules,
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
      facilityVisualKey: 'home',
      rearModules: homeWindowModules,
    });
    const markedBoundaryWorldY = 238;

    expect(Math.max(...presentation!.shafts.flatMap((shaft) => shaft.points.map((point) => point.y))))
      .toBeLessThanOrEqual(markedBoundaryWorldY);
    expect(Math.max(...presentation!.dustLayers.flatMap((layer) => layer.motes.map((mote) => mote.y))))
      .toBeLessThanOrEqual(markedBoundaryWorldY);
  });

  it('is deterministic regardless of rear-module ordering', () => {
    const forward = createWindowMorningLightPresentation({
      facilityVisualKey: 'home',
      rearModules: homeWindowModules,
    });
    const reversed = createWindowMorningLightPresentation({
      facilityVisualKey: 'home',
      rearModules: [...homeWindowModules].reverse(),
    });

    expect(reversed).toEqual(forward);
  });

  it('does not add home-window lighting to other facilities or incomplete windows', () => {
    expect(createWindowMorningLightPresentation({
      facilityVisualKey: 'starter-office',
      rearModules: homeWindowModules,
    })).toBeNull();
    expect(createWindowMorningLightPresentation({
      facilityVisualKey: 'home',
      rearModules: homeWindowModules.slice(0, 1),
    })).toBeNull();
  });
});
