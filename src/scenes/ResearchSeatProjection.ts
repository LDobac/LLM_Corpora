import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import { projectPixelDepthAnchor, type WorldDepthPoint } from './WorldDepth';

export interface ResearchSeatProjectionMetadata {
  readonly pixelAuthoritativeOrigin1x: readonly [number, number];
  readonly hitPolygonPixels1x: readonly (readonly [number, number])[];
  readonly depthAnchorPixels1x: readonly [number, number];
}

export interface ResearchSeatProjection {
  readonly nativeDisplayOrigin: readonly [number, number];
  readonly nativeHitPolygon: readonly (readonly [number, number])[];
  readonly displayScale: number;
  readonly worldDepthAnchor: WorldDepthPoint;
}

export function createResearchSeatProjection(position: WorldDepthPoint, metadata: ResearchSeatProjectionMetadata, resolution: RuntimeAssetResolution): ResearchSeatProjection {
  const pixelScale = resolution === '1x' ? 1 : 2;
  return {
    nativeDisplayOrigin: [metadata.pixelAuthoritativeOrigin1x[0] * pixelScale, metadata.pixelAuthoritativeOrigin1x[1] * pixelScale],
    nativeHitPolygon: metadata.hitPolygonPixels1x.map(([x, y]) => [x * pixelScale, y * pixelScale] as const),
    displayScale: 1 / pixelScale,
    worldDepthAnchor: projectPixelDepthAnchor(position, metadata.pixelAuthoritativeOrigin1x, metadata.depthAnchorPixels1x),
  };
}

export function selectFrontmostResearchSeatDepthAnchor(
  projections: readonly Pick<ResearchSeatProjection, 'worldDepthAnchor'>[],
): WorldDepthPoint {
  if (projections.length === 0) throw new Error('A Bridge Bay composition requires at least one depth anchor.');
  return projections.map((projection) => projection.worldDepthAnchor).reduce((frontmost, candidate) => (
    candidate.y > frontmost.y || (candidate.y === frontmost.y && candidate.x > frontmost.x)
      ? candidate
      : frontmost
  ));
}
