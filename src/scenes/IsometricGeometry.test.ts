import { describe, expect, it } from 'vitest';
import { getIsometricFootprintPolygon, getIsometricPrismSilhouette, getPolygonBounds, tileToIso } from './IsometricGeometry';

const origin = { x: 525, y: 150 };

describe('isometric scene geometry', () => {
  it('projects a tile coordinate onto the floor grid', () => {
    expect(tileToIso(2, 1, origin)).toEqual({ x: 561, y: 204 });
  });

  it('uses the exact floor diamond for a one-tile furniture footprint', () => {
    expect(getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 1 }, origin)).toEqual([
      { x: 525, y: 132 },
      { x: 561, y: 150 },
      { x: 525, y: 168 },
      { x: 489, y: 150 },
    ]);
  });

  it('extends multi-tile furniture along both isometric grid axes', () => {
    expect(getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 2, height: 1 }, origin)).toEqual([
      { x: 525, y: 132 },
      { x: 597, y: 168 },
      { x: 561, y: 186 },
      { x: 489, y: 150 },
    ]);
    expect(getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 2 }, origin)).toEqual([
      { x: 525, y: 132 },
      { x: 561, y: 150 },
      { x: 489, y: 186 },
      { x: 453, y: 168 },
    ]);
  });

  it('includes the raised top and side faces in an isometric furniture hit silhouette', () => {
    const footprint = getIsometricFootprintPolygon({ x: 0, y: 0 }, { width: 1, height: 1 }, origin);
    const silhouette = getIsometricPrismSilhouette(footprint, 14);

    expect(silhouette).toEqual([
      { x: 525, y: 118 },
      { x: 561, y: 136 },
      { x: 561, y: 150 },
      { x: 525, y: 168 },
      { x: 489, y: 150 },
      { x: 489, y: 136 },
    ]);
    expect(getPolygonBounds(silhouette)).toEqual({ x: 489, y: 118, width: 72, height: 50 });
  });
});
