import { describe, expect, it } from 'vitest';
import { createResearchSeatProjection, selectFrontmostResearchSeatDepthAnchor } from './ResearchSeatProjection';

describe('research-seat runtime image projection', () => {
  it('projects 1x and 2x textures to the same world origin, hit polygon, and depth anchor', () => {
    const metadata = {
      pixelAuthoritativeOrigin1x: [128.000031, 110.01512] as const,
      hitPolygonPixels1x: [[71.5, 79.5], [126.5, 51.5], [152.5, 106.5]] as const,
      depthAnchorPixels1x: [144.640045, 111.295122] as const,
    };
    const oneX = createResearchSeatProjection({ x: 525, y: 150 }, metadata, '1x');
    const twoX = createResearchSeatProjection({ x: 525, y: 150 }, metadata, '2x');

    expect(oneX).toEqual(expect.objectContaining({ nativeDisplayOrigin: [128.000031, 110.01512], displayScale: 1 }));
    expect(twoX).toEqual(expect.objectContaining({ nativeDisplayOrigin: [256.000062, 220.03024], displayScale: 0.5 }));
    expect(twoX.nativeHitPolygon).toEqual(oneX.nativeHitPolygon.map(([x, y]) => [x * 2, y * 2]));
    expect(oneX.worldDepthAnchor).toEqual(twoX.worldDepthAnchor);
    expect(oneX.worldDepthAnchor).toEqual({ x: 541.640014, y: 151.280002 });
  });

  it('uses the frontmost accepted component anchor for one alpha-ordered seat composition', () => {
    expect(selectFrontmostResearchSeatDepthAnchor([
      { worldDepthAnchor: { x: 520, y: 150 } },
      { worldDepthAnchor: { x: 515, y: 156 } },
      { worldDepthAnchor: { x: 518, y: 156 } },
    ])).toEqual({ x: 518, y: 156 });
    expect(() => selectFrontmostResearchSeatDepthAnchor([])).toThrow(/at least one depth anchor/);
  });
});
