import type { FacilityTileAtlasLayoutStyle, FacilityTileFrameName } from '../game/assets/FacilityTileAtlasPackage';
import { ISOMETRIC_PROJECTION, tileToIso, type IsoPoint } from './IsometricGeometry';

const FRONT_OCCLUDER_DEPTH_EPSILON = 0.5;
const WALL_VARIATION_SPACING_IN_TILES = 4;

export interface FacilityTileCoordinate {
  readonly x: number;
  readonly y: number;
}

export interface FacilityFloorFixture {
  readonly kind: string;
  readonly fixtureRole?: string;
  readonly placementPolicy: 'fixed' | 'player-managed';
  readonly origin: FacilityTileCoordinate;
  readonly footprint: { readonly width: number; readonly height: number };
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

export type FacilityTileLayoutStyle = FacilityTileAtlasLayoutStyle;

export interface FacilityTileWorldModuleProjection extends FacilityTileModuleProjection {
  readonly worldPosition: IsoPoint;
  readonly depthAnchor?: IsoPoint;
}

export interface FacilityTileWorldLayout {
  readonly floor: readonly FacilityTileWorldModuleProjection[];
  readonly rear: readonly FacilityTileWorldModuleProjection[];
  readonly front: readonly FacilityTileWorldModuleProjection[];
}

export function createFacilityTileBasePass(
  layout: FacilityTileWorldLayout,
): readonly FacilityTileWorldModuleProjection[] {
  return [...layout.rear, ...layout.floor];
}

export function createFacilityTileLayout(input: {
  readonly visualKey?: string;
  readonly floorTiles: readonly FacilityTileCoordinate[];
  readonly layoutStyle?: FacilityTileLayoutStyle;
  readonly placedItems?: readonly FacilityFloorFixture[];
}): FacilityTileLayout {
  const layoutStyle = input.layoutStyle ?? defaultLayoutStyle(input.visualKey ?? 'facility');
  const tiles = input.floorTiles.slice().sort(compareTiles);
  const occupied = new Set(tiles.map(tileKey));
  const rightWallWindowFrames = distributedRightWallWindowFrames(tiles, occupied, layoutStyle);
  const fixedFixtureFrames = fixedFixtureFloorFrames(layoutStyle, input.placedItems ?? []);
  const floor = tiles.map((tile): FacilityTileModuleProjection => ({
    frame: fixedFixtureFrames.get(tileKey(tile)) ?? floorFrame(layoutStyle, tile),
    tile,
    layer: 'floor',
  }));
  const rear = tiles.flatMap((tile): FacilityTileModuleProjection[] => {
    const rearX = !occupied.has(tileKey({ x: tile.x - 1, y: tile.y }));
    const rearY = !occupied.has(tileKey({ x: tile.x, y: tile.y - 1 }));
    if (rearX && rearY) return [{ frame: layoutStyle.rearCornerFrame, tile, layer: 'rear' }];
    return [
      ...(rearY ? [{
        frame: rightWallWindowFrames.get(tileKey(tile)) ?? wallFrame(layoutStyle.rearWallYFrames, tile),
        tile,
        layer: 'rear' as const,
      }] : []),
      ...(rearX ? [{ frame: wallFrame(layoutStyle.rearWallXFrames, tile), tile, layer: 'rear' as const }] : []),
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

function fixedFixtureFloorFrames(
  layoutStyle: FacilityTileLayoutStyle,
  placedItems: readonly FacilityFloorFixture[],
): ReadonlyMap<string, Extract<FacilityTileFrameName, 'floor-a' | 'floor-b' | 'floor-cable'>> {
  const configuredFrames = layoutStyle.fixedFixtureFloorFrames;
  if (configuredFrames === undefined) return new Map();
  const frames = new Map<string, Extract<FacilityTileFrameName, 'floor-a' | 'floor-b' | 'floor-cable'>>();
  for (const item of placedItems) {
    if (item.placementPolicy !== 'fixed') continue;
    const frame = item.fixtureRole === 'founder-workstation'
      ? configuredFrames.founderWorkstation
      : item.kind === 'server-rack'
        ? configuredFrames.serverRack
        : undefined;
    if (frame === undefined) continue;
    for (let y = 0; y < item.footprint.height; y += 1) {
      for (let x = 0; x < item.footprint.width; x += 1) {
        frames.set(tileKey({ x: item.origin.x + x, y: item.origin.y + y }), frame);
      }
    }
  }
  return frames;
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

function floorFrame(
  layoutStyle: FacilityTileLayoutStyle,
  tile: FacilityTileCoordinate,
): Extract<FacilityTileFrameName, 'floor-a' | 'floor-b' | 'floor-cable'> {
  const [blockWidth, blockHeight] = layoutStyle.floorVariantBlockSize ?? [1, 1];
  const blockX = Math.floor(tile.x / blockWidth);
  const blockY = Math.floor(tile.y / blockHeight);
  const hash = stableHash(`${layoutStyle.variantSeed}:${blockX}:${blockY}`);
  return layoutStyle.floorFrames[hash % layoutStyle.floorFrames.length]!;
}

function wallFrame<T extends FacilityTileFrameName>(frames: readonly T[], tile: FacilityTileCoordinate): T {
  if (frames.length === 1) return frames[0]!;
  const coordinate = Math.abs(tile.x + tile.y);
  if (coordinate === 0 || coordinate % WALL_VARIATION_SPACING_IN_TILES !== 0) return frames[0]!;
  const nonBaseVariant = 1 + (Math.floor(coordinate / WALL_VARIATION_SPACING_IN_TILES) - 1) % (frames.length - 1);
  return frames[nonBaseVariant]!;
}

function distributedRightWallWindowFrames(
  tiles: readonly FacilityTileCoordinate[],
  occupied: ReadonlySet<string>,
  layoutStyle: FacilityTileLayoutStyle,
): ReadonlyMap<string, FacilityTileFrameName> {
  const windowPairs = layoutStyle.rightWallWindowPairs;
  if (windowPairs.length === 0) return new Map();
  const candidatesByY = new Map<number, number[]>();
  for (const tile of tiles) {
    if (occupied.has(tileKey({ x: tile.x, y: tile.y - 1 }))) continue;
    const row = candidatesByY.get(tile.y) ?? [];
    row.push(tile.x);
    candidatesByY.set(tile.y, row);
  }
  const runs = [...candidatesByY.entries()].flatMap(([y, xs]) => consecutiveRuns(xs).map((run) => ({ y, xs: run })));
  const run = runs
    .filter((candidate) => candidate.xs.length >= windowPairs.length * 2 + 2)
    .sort((left, right) => right.xs.length - left.xs.length || left.y - right.y || left.xs[0]! - right.xs[0]!)[0];
  if (run === undefined) {
    throw new Error(
      `Facility right-wall run cannot fit ${windowPairs.length} window pairs with one-tile end margins.`,
    );
  }
  const minimumStartIndex = 1;
  const maximumStartIndex = run.xs.length - 3;
  const startIndices = windowPairs.length === 1
    ? [Math.floor((minimumStartIndex + maximumStartIndex) / 2)]
    : windowPairs.map((_pair, index) => Math.round(
      minimumStartIndex
      + (maximumStartIndex - minimumStartIndex) * index / (windowPairs.length - 1),
    ));
  return new Map(windowPairs.flatMap((pair, index) => {
    const startIndex = startIndices[index]!;
    return [
      [tileKey({ x: run.xs[startIndex]!, y: run.y }), pair[0]],
      [tileKey({ x: run.xs[startIndex + 1]!, y: run.y }), pair[1]],
    ];
  }));
}

function consecutiveRuns(values: readonly number[]): readonly (readonly number[])[] {
  const sorted = [...values].sort((left, right) => left - right);
  const runs: number[][] = [];
  for (const value of sorted) {
    const current = runs[runs.length - 1];
    if (current === undefined || value !== current[current.length - 1]! + 1) runs.push([value]);
    else current.push(value);
  }
  return runs;
}

function defaultLayoutStyle(variantSeed: string): FacilityTileLayoutStyle {
  return {
    variantSeed,
    floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
    rearWallXFrames: ['rear-wall-x'],
    rearWallYFrames: ['rear-wall-y'],
    rearCornerFrame: 'rear-corner',
    rightWallWindowPairs: [],
  };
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
