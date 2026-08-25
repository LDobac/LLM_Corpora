import { describe, expect, it } from 'vitest';
import r02ManifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r02/facility-tile-atlas-r02.manifest.json?raw';
import r10ManifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r10/facility-tile-atlas-r10.manifest.json?raw';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import { createFacilityTileLayout, type FacilityTileModuleProjection } from '../../scenes/FacilityTileLayout';
import {
  FACILITY_TILE_BOUNDARY_FRAME_NAMES,
  FACILITY_TILE_FRONT_FRAME_NAMES,
  parseFacilityTileAtlasPackage,
  type FacilityTileAtlasFrame,
} from './FacilityTileAtlasPackage';

const FLOOR_FRAME_NAMES = ['floor-a', 'floor-b', 'floor-cable'] as const;
const FLOOR_SURFACE_EDGE_INSET_RATIO = 0.06;
const FLOOR_SURFACE_MASK_OUTSET_RATIO = 1 / 16;
const OPAQUE_CORE_ALPHA = Math.ceil(0.95 * 255);
const MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X = 128;
const MIN_BOUNDARY_BOUNDS_1X = [16, 6] as const;
const MIN_HOME_WALL_ALPHA_BOUNDS_1X = 110;
const MAX_FLOOR_ALPHA_FRINGE_DIFFERENCE_1X = 4;
const MAX_HOME_FRONT_COOL_SPECKLE_RATIO = 0.03;

interface ReadFileSync {
  (path: URL): Uint8Array;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Facility atlas ownership tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const { inflateSync } = nodeRuntime.getBuiltinModule('node:zlib') as {
  readonly inflateSync: (bytes: Uint8Array) => Uint8Array;
};

interface DecodedPng {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

interface OpaqueFrameGeometry {
  readonly points: readonly (readonly [number, number])[];
  readonly pointKeys: ReadonlySet<string>;
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

interface LegacyRepresentation {
  readonly resolution: '1x' | '2x';
  readonly imageUrl: string;
  readonly frames: Readonly<Record<string, FacilityTileAtlasFrame>>;
}

interface LegacyAtlas {
  readonly visualKey: string;
  readonly representations: readonly LegacyRepresentation[];
}

const geometryCache = new WeakMap<DecodedPng, Map<string, OpaqueFrameGeometry>>();

describe('facility tile atlas protected top-surface ownership', () => {
  const runtimePackage = parseFacilityTileAtlasPackage(JSON.parse(r10ManifestRaw) as unknown);
  const predecessorAtlases = (JSON.parse(r02ManifestRaw) as { readonly atlases: readonly LegacyAtlas[] }).atlases;

  it('preserves every accepted R02 floor footprint and its complete 64x32 top surface', () => {
    for (const atlas of runtimePackage.atlases) {
      const predecessorAtlas = predecessorAtlases.find((candidate) => candidate.visualKey === atlas.visualKey);
      expect(predecessorAtlas, atlas.visualKey).toBeDefined();
      for (const representation of atlas.representations) {
        const predecessorRepresentation = predecessorAtlas!.representations.find(
          (candidate) => candidate.resolution === representation.resolution,
        );
        expect(predecessorRepresentation, `${atlas.visualKey}/${representation.resolution}`).toBeDefined();
        const activePng = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
        const predecessorPng = decodeRgbaPng(readFileSync(publicFileUrl(predecessorRepresentation!.imageUrl)));
        for (const frameName of FLOOR_FRAME_NAMES) {
          expect(countAlphaMaskDifference(
            activePng,
            representation.frames[frameName],
            predecessorPng,
            predecessorRepresentation!.frames[frameName]!,
          ), `${atlas.visualKey}/${representation.resolution}/${frameName}`).toBeLessThanOrEqual(
            MAX_FLOOR_ALPHA_FRINGE_DIFFERENCE_1X * representation.pixelScale ** 2,
          );
          expect(countMissingFloorInteriorPixels(
            activePng,
            representation.frames[frameName],
            runtimePackage.projection.origin1x,
            representation.pixelScale,
          ), `${atlas.visualKey}/${representation.resolution}/${frameName}`).toBe(0);
        }
      }
    }
  });

  it('keeps rear silhouettes connected and front alpha outside every protected top surface', () => {
    const disconnectedOpaqueCores: string[] = [];
    for (const atlas of runtimePackage.atlases) {
      for (const representation of atlas.representations) {
        const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
        for (const boundaryFrameName of FACILITY_TILE_BOUNDARY_FRAME_NAMES) {
          const boundary = frameGeometry(png, representation.frames[boundaryFrameName], 1);
          const opaqueCore = frameGeometry(png, representation.frames[boundaryFrameName], OPAQUE_CORE_ALPHA);
          expect(opaqueCore.points.length, [atlas.visualKey, representation.resolution, boundaryFrameName].join('/'))
            .toBeGreaterThanOrEqual(MIN_BOUNDARY_OPAQUE_CORE_PIXELS_1X * representation.pixelScale ** 2);
          expect(boundary.maxX - boundary.minX + 1).toBeGreaterThanOrEqual(
            MIN_BOUNDARY_BOUNDS_1X[0] * representation.pixelScale,
          );
          expect(boundary.maxY - boundary.minY + 1).toBeGreaterThanOrEqual(
            MIN_BOUNDARY_BOUNDS_1X[1] * representation.pixelScale,
          );
          const boundaryLabel = [
            atlas.visualKey,
            representation.resolution,
            boundaryFrameName,
          ].join('/');
          if (largestConnectedComponentSize(opaqueCore) !== opaqueCore.points.length) {
            disconnectedOpaqueCores.push(boundaryLabel);
          }
          if (FACILITY_TILE_FRONT_FRAME_NAMES.includes(
            boundaryFrameName as typeof FACILITY_TILE_FRONT_FRAME_NAMES[number],
          )) {
            for (const floorFrameName of FLOOR_FRAME_NAMES) {
              const surface = surfaceGeometry(
                png,
                representation.frames[floorFrameName],
                runtimePackage.projection.origin1x,
                representation.pixelScale,
              );
              expect(countSameOriginOverlap(surface, boundary), [
                atlas.visualKey,
                representation.resolution,
                floorFrameName,
                boundaryFrameName,
              ].join('/')).toBe(0);
            }
          }
        }
      }
    }
    expect(disconnectedOpaqueCores).toEqual([]);
  }, 30_000);

  it('keeps world-depth front boundaries outside all top surfaces in runtime facilities and connected topology fixtures', () => {
    const runtimeLayouts = Object.values(INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById).map((facility) => ({
      label: facility.visualKey,
      layout: createFacilityTileLayout({ visualKey: facility.visualKey, floorTiles: facility.floorTiles }),
    }));
    const connectedFixtures = [
      [{ x: 0, y: 0 }],
      [{ x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 0, y: 0 }, { x: 0, y: 1 }],
      [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    ].map((floorTiles, index) => ({
      label: `connected-${index}`,
      layout: createFacilityTileLayout({ visualKey: 'home', floorTiles }),
    }));

    for (const atlas of runtimePackage.atlases) {
      const layouts = [
        ...runtimeLayouts.filter(({ label }) => label === atlas.visualKey),
        ...(atlas.visualKey === 'home' ? connectedFixtures : []),
      ];
      for (const representation of atlas.representations) {
        const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
        for (const { label, layout } of layouts) {
          for (const boundary of layout.front) {
            const boundaryGeometry = frameGeometry(png, representation.frames[boundary.frame], 1);
            for (const floor of layout.floor) {
              for (const floorFrameName of FLOOR_FRAME_NAMES) {
                const surface = surfaceGeometry(
                  png,
                  representation.frames[floorFrameName],
                  runtimePackage.projection.origin1x,
                  representation.pixelScale,
                );
                expect(countProjectedOverlap(
                  surface,
                  floor,
                  boundaryGeometry,
                  boundary,
                  representation.pixelScale,
                ), [
                  atlas.visualKey,
                  representation.resolution,
                  label,
                  `${floorFrameName}@${floor.tile.x},${floor.tile.y}`,
                  `${boundary.frame}@${boundary.tile.x},${boundary.tile.y}`,
                ].join('/')).toBe(0);
              }
            }
          }
        }
      }
    }
  }, 30_000);

  it('renders every straight home wall taller than the standing character reference', () => {
    const home = runtimePackage.atlasesByVisualKey.home;
    const representation = home.representations.find((entry) => entry.resolution === '1x')!;
    const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
    for (const frameName of [
      'rear-wall-x',
      'rear-wall-x-accent',
      'rear-wall-x-terracotta',
      'rear-wall-y',
      'rear-wall-y-accent',
      'rear-wall-y-terracotta',
      'rear-window-y-left',
      'rear-window-y-right',
    ] as const) {
      const wall = frameGeometry(png, representation.frames[frameName], 1);
      expect(wall.maxY - wall.minY + 1, frameName).toBeGreaterThanOrEqual(MIN_HOME_WALL_ALPHA_BOUNDS_1X);
    }
  });

  it('keeps the fixture terracotta floor while rendering every home wall compatibility frame as beige', () => {
    const home = runtimePackage.atlasesByVisualKey.home;
    const representation = home.representations.find((entry) => entry.resolution === '1x')!;
    const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));

    const terracottaFloorRatio = opaquePixelRatio(
      png,
      representation.frames['floor-a'],
      (red, green, blue) => red - green >= 30 && red - blue >= 55,
    );
    expect(terracottaFloorRatio).toBeGreaterThanOrEqual(0.35);
    for (const [baseFrame, aliases] of [
      ['rear-wall-x', ['rear-wall-x-accent', 'rear-wall-x-terracotta']],
      ['rear-wall-y', ['rear-wall-y-accent', 'rear-wall-y-terracotta']],
    ] as const) {
      for (const alias of aliases) {
        expect(countFrameRgbaDifference(
          png,
          representation.frames[baseFrame],
          representation.frames[alias],
        ), `${baseFrame}/${alias}`).toBe(0);
      }
    }
  });

  it('renders leafy forest scenery with visible tree trunks in both halves of the home window', () => {
    const home = runtimePackage.atlasesByVisualKey.home;
    const representation = home.representations.find((entry) => entry.resolution === '1x')!;
    const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));

    for (const frameName of ['rear-window-y-left', 'rear-window-y-right'] as const) {
      const leafyRatio = opaquePixelRatio(
        png,
        representation.frames[frameName],
        (red, green, blue) => green - red >= 5 && green - blue >= 8,
        180,
      );
      const treeTrunkRatio = opaquePixelRatio(
        png,
        representation.frames[frameName],
        (red, green, blue) => red < 180 && green < 160 && blue < 140
          && red - green >= 5 && green - blue >= 0,
        180,
      );

      expect(leafyRatio, `${frameName}/leafy`).toBeGreaterThanOrEqual(0.08);
      expect(treeTrunkRatio, `${frameName}/tree-trunks`).toBeGreaterThanOrEqual(0.003);
    }
  });

  it('preserves the authored 2x material colors when producing the active 1x atlas', () => {
    const home = runtimePackage.atlasesByVisualKey.home;
    const oneX = home.representations.find((entry) => entry.resolution === '1x')!;
    const twoX = home.representations.find((entry) => entry.resolution === '2x')!;
    const oneXPng = decodeRgbaPng(readFileSync(publicFileUrl(oneX.imageUrl)));
    const twoXPng = decodeRgbaPng(readFileSync(publicFileUrl(twoX.imageUrl)));

    for (const frameName of ['floor-a', 'floor-b', 'floor-cable', 'rear-wall-x-accent'] as const) {
      expect(meanSolidPixelColorDrift(
        oneXPng,
        oneX.frames[frameName],
        twoXPng,
        twoX.frames[frameName],
      ), frameName).toBeLessThanOrEqual(8);
    }
  });

  it('keeps the home front plinth warm without cool salt-and-pepper pixels', () => {
    const home = runtimePackage.atlasesByVisualKey.home;
    for (const representation of home.representations) {
      const png = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
      for (const frameName of FACILITY_TILE_FRONT_FRAME_NAMES) {
        expect(opaquePixelRatio(
          png,
          representation.frames[frameName],
          (red, _green, blue) => red <= 120 && blue - red >= 20,
          128,
        ), `${representation.resolution}/${frameName}`).toBeLessThanOrEqual(
          MAX_HOME_FRONT_COOL_SPECKLE_RATIO,
        );
      }
    }
  });
});

function largestConnectedComponentSize(geometry: OpaqueFrameGeometry): number {
  const unseen = new Set(geometry.pointKeys);
  let largest = 0;
  while (unseen.size > 0) {
    const first = unseen.values().next().value as string;
    const queue = [first];
    unseen.delete(first);
    let size = 0;
    for (let index = 0; index < queue.length; index += 1) {
      const key = queue[index]!;
      size += 1;
      const [x, y] = key.split(',').map(Number) as [number, number];
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const neighbor = `${x + dx},${y + dy}`;
          if (unseen.delete(neighbor)) queue.push(neighbor);
        }
      }
    }
    largest = Math.max(largest, size);
  }
  return largest;
}

function publicFileUrl(publicUrl: string): URL {
  return new URL(`../../../public${publicUrl}`, import.meta.url);
}

function countAlphaMaskDifference(
  leftPng: DecodedPng,
  leftFrame: FacilityTileAtlasFrame,
  rightPng: DecodedPng,
  rightFrame: FacilityTileAtlasFrame,
): number {
  if (leftFrame.width !== rightFrame.width || leftFrame.height !== rightFrame.height) return Number.POSITIVE_INFINITY;
  let difference = 0;
  for (let y = 0; y < leftFrame.height; y += 1) {
    for (let x = 0; x < leftFrame.width; x += 1) {
      if ((alphaAt(leftPng, leftFrame, x, y) > 0) !== (alphaAt(rightPng, rightFrame, x, y) > 0)) difference += 1;
    }
  }
  return difference;
}

function countMissingFloorInteriorPixels(
  png: DecodedPng,
  frame: FacilityTileAtlasFrame,
  origin1x: readonly [number, number],
  pixelScale: 1 | 2,
): number {
  const originX = origin1x[0] * pixelScale;
  const originY = origin1x[1] * pixelScale;
  let missing = 0;
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const distance = Math.abs(x + 0.5 - originX) / (32 * pixelScale)
        + Math.abs(y + 0.5 - originY) / (16 * pixelScale);
      if (distance <= 1 - FLOOR_SURFACE_EDGE_INSET_RATIO && alphaAt(png, frame, x, y) === 0) missing += 1;
    }
  }
  return missing;
}

function surfaceGeometry(
  png: DecodedPng,
  frame: FacilityTileAtlasFrame,
  origin1x: readonly [number, number],
  pixelScale: 1 | 2,
): OpaqueFrameGeometry {
  const key = `surface:${frame.x},${frame.y},${frame.width},${frame.height}`;
  return cachedGeometry(png, key, () => {
    const originX = origin1x[0] * pixelScale;
    const originY = origin1x[1] * pixelScale;
    const points: [number, number][] = [];
    for (let y = 0; y < frame.height; y += 1) {
      for (let x = 0; x < frame.width; x += 1) {
        const distance = Math.abs(x + 0.5 - originX) / (32 * pixelScale)
          + Math.abs(y + 0.5 - originY) / (16 * pixelScale);
        if (distance <= 1 + FLOOR_SURFACE_MASK_OUTSET_RATIO && alphaAt(png, frame, x, y) > 0) points.push([x, y]);
      }
    }
    return geometry(points);
  });
}

function frameGeometry(
  png: DecodedPng,
  frame: FacilityTileAtlasFrame,
  alphaThreshold: number,
): OpaqueFrameGeometry {
  const key = `alpha:${alphaThreshold}:${frame.x},${frame.y},${frame.width},${frame.height}`;
  return cachedGeometry(png, key, () => {
    const points: [number, number][] = [];
    for (let y = 0; y < frame.height; y += 1) {
      for (let x = 0; x < frame.width; x += 1) {
        if (alphaAt(png, frame, x, y) >= alphaThreshold) points.push([x, y]);
      }
    }
    return geometry(points);
  });
}

function cachedGeometry(
  png: DecodedPng,
  key: string,
  create: () => OpaqueFrameGeometry,
): OpaqueFrameGeometry {
  let cache = geometryCache.get(png);
  if (cache === undefined) {
    cache = new Map();
    geometryCache.set(png, cache);
  }
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const value = create();
  cache.set(key, value);
  return value;
}

function geometry(points: readonly (readonly [number, number])[]): OpaqueFrameGeometry {
  if (points.length === 0) throw new Error('Facility atlas geometry must contain opaque pixels.');
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  const pointKeys = new Set<string>();
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    pointKeys.add(`${x},${y}`);
  }
  return { points, pointKeys, minX, minY, maxX, maxY };
}

function countSameOriginOverlap(left: OpaqueFrameGeometry, right: OpaqueFrameGeometry): number {
  return left.points.reduce((sum, [x, y]) => sum + Number(right.pointKeys.has(`${x},${y}`)), 0);
}

function countProjectedOverlap(
  floor: OpaqueFrameGeometry,
  floorProjection: FacilityTileModuleProjection,
  boundary: OpaqueFrameGeometry,
  boundaryProjection: FacilityTileModuleProjection,
  pixelScale: 1 | 2,
): number {
  const floorPosition = tilePixelPosition(floorProjection.tile, pixelScale);
  const boundaryPosition = tilePixelPosition(boundaryProjection.tile, pixelScale);
  if (floorPosition.x + floor.maxX < boundaryPosition.x + boundary.minX
    || boundaryPosition.x + boundary.maxX < floorPosition.x + floor.minX
    || floorPosition.y + floor.maxY < boundaryPosition.y + boundary.minY
    || boundaryPosition.y + boundary.maxY < floorPosition.y + floor.minY) return 0;
  const localDx = floorPosition.x - boundaryPosition.x;
  const localDy = floorPosition.y - boundaryPosition.y;
  return floor.points.reduce(
    (sum, [x, y]) => sum + Number(boundary.pointKeys.has(`${x + localDx},${y + localDy}`)),
    0,
  );
}

function tilePixelPosition(tile: { readonly x: number; readonly y: number }, pixelScale: 1 | 2) {
  return {
    x: (tile.x - tile.y) * 32 * pixelScale,
    y: (tile.x + tile.y) * 16 * pixelScale,
  };
}

function alphaAt(png: DecodedPng, frame: FacilityTileAtlasFrame, x: number, y: number): number {
  return png.rgba[((frame.y + y) * png.width + frame.x + x) * 4 + 3]!;
}

function opaquePixelRatio(
  png: DecodedPng,
  frame: FacilityTileAtlasFrame,
  matches: (red: number, green: number, blue: number) => boolean,
  minimumAlpha = 1,
): number {
  let opaque = 0;
  let matching = 0;
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) {
      const offset = ((frame.y + y) * png.width + frame.x + x) * 4;
      if (png.rgba[offset + 3]! < minimumAlpha) continue;
      opaque += 1;
      if (matches(png.rgba[offset]!, png.rgba[offset + 1]!, png.rgba[offset + 2]!)) matching += 1;
    }
  }
  return matching / opaque;
}

function countFrameRgbaDifference(
  png: DecodedPng,
  left: FacilityTileAtlasFrame,
  right: FacilityTileAtlasFrame,
): number {
  if (left.width !== right.width || left.height !== right.height) {
    throw new Error('Cannot compare facility atlas frames with different dimensions.');
  }
  let differences = 0;
  for (let y = 0; y < left.height; y += 1) {
    for (let x = 0; x < left.width; x += 1) {
      const leftOffset = ((left.y + y) * png.width + left.x + x) * 4;
      const rightOffset = ((right.y + y) * png.width + right.x + x) * 4;
      for (let channel = 0; channel < 4; channel += 1) {
        if (png.rgba[leftOffset + channel] !== png.rgba[rightOffset + channel]) {
          differences += 1;
          break;
        }
      }
    }
  }
  return differences;
}

function meanSolidPixelColorDrift(
  oneX: DecodedPng,
  oneXFrame: FacilityTileAtlasFrame,
  twoX: DecodedPng,
  twoXFrame: FacilityTileAtlasFrame,
): number {
  let compared = 0;
  let totalDifference = 0;
  for (let y = 0; y < oneXFrame.height; y += 1) {
    for (let x = 0; x < oneXFrame.width; x += 1) {
      const oneOffset = ((oneXFrame.y + y) * oneX.width + oneXFrame.x + x) * 4;
      const twoOffset = ((twoXFrame.y + y * 2 + 1) * twoX.width + twoXFrame.x + x * 2 + 1) * 4;
      if (oneX.rgba[oneOffset + 3]! < 250 || twoX.rgba[twoOffset + 3]! < 250) continue;
      compared += 1;
      totalDifference += Math.abs(oneX.rgba[oneOffset]! - twoX.rgba[twoOffset]!);
      totalDifference += Math.abs(oneX.rgba[oneOffset + 1]! - twoX.rgba[twoOffset + 1]!);
      totalDifference += Math.abs(oneX.rgba[oneOffset + 2]! - twoX.rgba[twoOffset + 2]!);
    }
  }
  if (compared === 0) throw new Error('Expected solid atlas pixels for color-space validation.');
  return totalDifference / (compared * 3);
}

function decodeRgbaPng(bytes: Uint8Array): DecodedPng {
  if (!equalBytes(bytes.subarray(0, 8), new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))) {
    throw new Error('Facility atlas is not a PNG.');
  }
  let width = 0;
  let height = 0;
  const compressed: Uint8Array[] = [];
  for (let offset = 8; offset < bytes.length;) {
    const length = uint32Be(bytes, offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = uint32Be(data, 0);
      height = uint32Be(data, 4);
      const [bitDepth, colorType, compression, filter, interlace] = data.subarray(8, 13);
      if (bitDepth !== 8 || colorType !== 6 || compression !== 0 || filter !== 0 || interlace !== 0) {
        throw new Error('Facility atlases must be non-interlaced RGBA8 PNGs.');
      }
    } else if (type === 'IDAT') {
      compressed.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += length + 12;
  }
  if (width <= 0 || height <= 0 || compressed.length === 0) throw new Error('Facility atlas PNG is incomplete.');
  const scanlines = inflateSync(concatBytes(compressed));
  const stride = width * 4;
  if (scanlines.length !== (stride + 1) * height) throw new Error('Facility atlas PNG scanline length is invalid.');
  const rgba = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = scanlines[y * (stride + 1)]!;
    const sourceOffset = y * (stride + 1) + 1;
    const targetOffset = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = scanlines[sourceOffset + x]!;
      const left = x >= 4 ? rgba[targetOffset + x - 4]! : 0;
      const up = y > 0 ? rgba[targetOffset + x - stride]! : 0;
      const upLeft = y > 0 && x >= 4 ? rgba[targetOffset + x - stride - 4]! : 0;
      rgba[targetOffset + x] = unfilter(raw, filter, left, up, upLeft);
    }
  }
  return { width, height, rgba };
}

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function uint32Be(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! * 0x1000000)
    + (bytes[offset + 1]! << 16)
    + (bytes[offset + 2]! << 8)
    + bytes[offset + 3]!) >>> 0;
}

function unfilter(raw: number, filter: number, left: number, up: number, upLeft: number): number {
  switch (filter) {
    case 0: return raw;
    case 1: return (raw + left) & 0xff;
    case 2: return (raw + up) & 0xff;
    case 3: return (raw + Math.floor((left + up) / 2)) & 0xff;
    case 4: return (raw + paeth(left, up, upLeft)) & 0xff;
    default: throw new Error(`Unsupported PNG filter '${filter}'.`);
  }
}

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const diagonalDistance = Math.abs(estimate - upLeft);
  if (leftDistance <= upDistance && leftDistance <= diagonalDistance) return left;
  return upDistance <= diagonalDistance ? up : upLeft;
}
