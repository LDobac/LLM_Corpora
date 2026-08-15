import type { FacilityTileFrameName } from '../game/assets/FacilityTileAtlasPackage';
import { ISOMETRIC_PROJECTION, tileToIso, type IsoPoint } from './IsometricGeometry';

const FRONT_OCCLUDER_DEPTH_EPSILON = 0.5;

export interface FacilityTileCoordinate {
  readonly x: number;
  readonly y: number;
}

export interface FacilityTileModuleProjection {
  readonly frame: FacilityTileFrameName;
  readonly tile: FacilityTileCoordinate;
  readonly layer: 'floor' | 'rear' | 'front';
}

export interface FacilityTileLayout {
  readonly floor: readonly FacilityTileModuleProjection[];
  readonly rear: readonly FacilityTileModuleProjection[];
  readonly front: readonly FacilityTileModuleProjection[];
}

export interface FacilityTileWorldModuleProjection extends FacilityTileModuleProjection {
  readonly worldPosition: IsoPoint;
  readonly depthAnchor?: IsoPoint;
}

export interface FacilityTileWorldLayout {
  readonly floor: readonly FacilityTileWorldModuleProjection[];
  readonly rear: readonly FacilityTileWorldModuleProjection[];
  readonly front: readonly FacilityTileWorldModuleProjection[];
}

export function createFacilityTileLayout(input: {
  readonly visualKey: string;
  readonly floorTiles: readonly FacilityTileCoordinate[];
}): FacilityTileLayout {
  const tiles = input.floorTiles.slice().sort(compareTiles);
  const occupied = new Set(tiles.map(tileKey));
  const floor = tiles.map((tile): FacilityTileModuleProjection => ({
    frame: floorFrame(input.visualKey, tile),
    tile,
    layer: 'floor',
  }));
  const rear = tiles.flatMap((tile): FacilityTileModuleProjection[] => {
    const rearX = !occupied.has(tileKey({ x: tile.x - 1, y: tile.y }));
    const rearY = !occupied.has(tileKey({ x: tile.x, y: tile.y - 1 }));
    if (rearX && rearY) return [{ frame: 'rear-corner', tile, layer: 'rear' }];
    return [
      ...(rearY ? [{ frame: 'rear-wall-y' as const, tile, layer: 'rear' as const }] : []),
      ...(rearX ? [{ frame: 'rear-wall-x' as const, tile, layer: 'rear' as const }] : []),
    ];
  });
  const front = tiles.flatMap((tile): FacilityTileModuleProjection[] => {
    const frontX = !occupied.has(tileKey({ x: tile.x + 1, y: tile.y }));
    const frontY = !occupied.has(tileKey({ x: tile.x, y: tile.y + 1 }));
    if (frontX && frontY) return [{ frame: 'front-corner', tile, layer: 'front' }];
    return [
      ...(frontX ? [{ frame: 'front-plinth-x' as const, tile, layer: 'front' as const }] : []),
      ...(frontY ? [{ frame: 'front-plinth-y' as const, tile, layer: 'front' as const }] : []),
    ];
  });
  return { floor, rear, front };
}

export function projectFacilityTileLayout(layout: FacilityTileLayout, floorOrigin: IsoPoint): FacilityTileWorldLayout {
  const project = (module: FacilityTileModuleProjection): FacilityTileWorldModuleProjection => {
    const worldPosition = tileToIso(module.tile.x, module.tile.y, floorOrigin);
    if (module.layer !== 'front') return { ...module, worldPosition };
    return {
      ...module,
      worldPosition,
      depthAnchor: {
        x: worldPosition.x,
        y: worldPosition.y + ISOMETRIC_PROJECTION.tileHeight / 2 + FRONT_OCCLUDER_DEPTH_EPSILON,
      },
    };
  };
  return {
    floor: layout.floor.map(project),
    rear: layout.rear.map(project),
    front: layout.front.map(project),
  };
}

function floorFrame(visualKey: string, tile: FacilityTileCoordinate): Extract<FacilityTileFrameName, 'floor-a' | 'floor-b' | 'floor-cable'> {
  const hash = stableHash(`${visualKey}:${tile.x}:${tile.y}`);
  if (hash % 11 === 0) return 'floor-cable';
  return hash % 2 === 0 ? 'floor-a' : 'floor-b';
}

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function compareTiles(left: FacilityTileCoordinate, right: FacilityTileCoordinate): number {
  return left.y - right.y || left.x - right.x;
}

function tileKey(tile: FacilityTileCoordinate): string {
  return `${tile.x},${tile.y}`;
}
