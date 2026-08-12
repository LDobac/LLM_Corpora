export const ISOMETRIC_TILE_WIDTH = 72;
export const ISOMETRIC_TILE_HEIGHT = 36;

export interface IsoPoint {
  readonly x: number;
  readonly y: number;
}

export interface TileFootprint {
  readonly width: number;
  readonly height: number;
}

export function tileToIso(x: number, y: number, floorOrigin: IsoPoint): IsoPoint {
  return {
    x: floorOrigin.x + (x - y) * ISOMETRIC_TILE_WIDTH / 2,
    y: floorOrigin.y + (x + y) * ISOMETRIC_TILE_HEIGHT / 2,
  };
}

export function getIsometricFootprintPolygon(
  tileOrigin: IsoPoint,
  footprint: TileFootprint,
  floorOrigin: IsoPoint,
): readonly IsoPoint[] {
  const first = tileToIso(tileOrigin.x, tileOrigin.y, floorOrigin);
  const alongX = tileToIso(tileOrigin.x + footprint.width - 1, tileOrigin.y, floorOrigin);
  const opposite = tileToIso(tileOrigin.x + footprint.width - 1, tileOrigin.y + footprint.height - 1, floorOrigin);
  const alongY = tileToIso(tileOrigin.x, tileOrigin.y + footprint.height - 1, floorOrigin);
  return [
    { x: first.x, y: first.y - ISOMETRIC_TILE_HEIGHT / 2 },
    { x: alongX.x + ISOMETRIC_TILE_WIDTH / 2, y: alongX.y },
    { x: opposite.x, y: opposite.y + ISOMETRIC_TILE_HEIGHT / 2 },
    { x: alongY.x - ISOMETRIC_TILE_WIDTH / 2, y: alongY.y },
  ];
}

export function getIsometricPrismSilhouette(base: readonly IsoPoint[], height: number): readonly IsoPoint[] {
  if (base.length !== 4) throw new Error('An isometric footprint must contain four points.');
  const top = base.map((point) => ({ x: point.x, y: point.y - height }));
  return [top[0], top[1], base[1], base[2], base[3], top[3]];
}

export function getPolygonBounds(points: readonly IsoPoint[]): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return {
    x: left,
    y: top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
  };
}
