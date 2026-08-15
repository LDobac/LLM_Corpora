import { describe, expect, it } from 'vitest';
import { getOrientedFootprint } from '../game/domain/Facilities';
import {
  getIsometricFootprintPolygon,
  getIsometricPrismSilhouette,
  getIsometricTileHitAreaPolygon,
  getPolygonBounds,
  ISOMETRIC_PROJECTION,
  isoToTile,
  tileToIso,
} from './IsometricGeometry';

const origin = { x: 525, y: 150 };

describe('isometric scene geometry', () => {
  it('uses the approved 64 by 32 projection basis for adjacent tile centers', () => {
    expect(ISOMETRIC_PROJECTION).toEqual({ tileWidth: 64, tileHeight: 32 });
    expect(tileToIso(0, 0, origin)).toEqual({ x: 525, y: 150 });
    expect(tileToIso(1, 0, origin)).toEqual({ x: 557, y: 166 });
    expect(tileToIso(0, 1, origin)).toEqual({ x: 493, y: 166 });
    expect(tileToIso(2, 1, origin)).toEqual({ x: 557, y: 198 });
  });

  it('inverts tile centers and diamond boundary points without changing the logical grid', () => {
    expect(isoToTile(557, 198, origin)).toEqual({ x: 2, y: 1 });
    expect(isoToTile(525, 134, origin)).toEqual({ x: -0.5, y: -0.5 });
    expect(isoToTile(557, 150, origin)).toEqual({ x: 0.5, y: -0.5 });
    expect(isoToTile(525, 166, origin)).toEqual({ x: 0.5, y: 0.5 });
    expect(isoToTile(493, 150, origin)).toEqual({ x: -0.5, y: 0.5 });
  });

  it('uses one 64 by 32 diamond for rendering and the pointer hit area', () => {
    expect(getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 1 }, origin)).toEqual([
      { x: 525, y: 134 },
      { x: 557, y: 150 },
      { x: 525, y: 166 },
      { x: 493, y: 150 },
    ]);
    expect(getIsometricTileHitAreaPolygon()).toEqual([
      { x: 32, y: 0 },
      { x: 64, y: 16 },
      { x: 32, y: 32 },
      { x: 0, y: 16 },
    ]);
  });

  it('aligns 2 by 1, 1 by 2, and 2 by 2 placement previews to adjacent tile centers and edges', () => {
    const twoByOne = getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 2, height: 1 }, origin);
    expect(twoByOne).toEqual([
      { x: 525, y: 134 },
      { x: 589, y: 166 },
      { x: 557, y: 182 },
      { x: 493, y: 150 },
    ]);
    expect(twoByOne[1]).toEqual({ x: tileToIso(1, 0, origin).x + 32, y: tileToIso(1, 0, origin).y });
    expect(getPolygonBounds(twoByOne)).toEqual({ x: 493, y: 134, width: 96, height: 48 });

    const oneByTwo = getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 2 }, origin);
    expect(oneByTwo).toEqual([
      { x: 525, y: 134 },
      { x: 557, y: 150 },
      { x: 493, y: 182 },
      { x: 461, y: 166 },
    ]);
    expect(oneByTwo[3]).toEqual({ x: tileToIso(0, 1, origin).x - 32, y: tileToIso(0, 1, origin).y });
    expect(getPolygonBounds(oneByTwo)).toEqual({ x: 461, y: 134, width: 96, height: 48 });
    expect(getIsometricFootprintPolygon(
      { x: 0, y: 0 },
      getOrientedFootprint({ width: 2, height: 1 }, 'o090'),
      origin,
    )).toEqual(oneByTwo);

    const twoByTwo = getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 2, height: 2 }, origin);
    expect(twoByTwo).toEqual([
      { x: 525, y: 134 },
      { x: 589, y: 166 },
      { x: 525, y: 198 },
      { x: 461, y: 166 },
    ]);
    expect(getPolygonBounds(twoByTwo)).toEqual({ x: 461, y: 134, width: 128, height: 64 });
  });

  it('includes the raised top and side faces in an isometric furniture hit silhouette', () => {
    const footprint = getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 1 }, origin);
    const silhouette = getIsometricPrismSilhouette(footprint, 14);

    expect(silhouette).toEqual([
      { x: 525, y: 120 },
      { x: 557, y: 136 },
      { x: 557, y: 150 },
      { x: 525, y: 166 },
      { x: 493, y: 150 },
      { x: 493, y: 136 },
    ]);
    expect(getPolygonBounds(silhouette)).toEqual({ x: 493, y: 120, width: 64, height: 46 });
  });
});
