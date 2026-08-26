import { describe, expect, it } from 'vitest';
import r11ManifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json?raw';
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
const MAX_HOME_FRONT_COOL_SPECKLE_RATIO = 0.03;

interface ReadFileSync {
  (path: URL): Uint8Array;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: {
    readonly getBuiltinModule?: (name: string) => unknown;
    readonly env?: Readonly<Record<string, string | undefined>>;
    readonly platform?: string;
  };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Facility atlas ownership tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const { spawnSync } = nodeRuntime.getBuiltinModule('node:child_process') as {
  readonly spawnSync: (
    command: string,
    arguments_: readonly string[],
    options: {
      readonly input?: Uint8Array;
      readonly encoding: null;
      readonly maxBuffer: number;
      readonly windowsHide: boolean;
    },
  ) => {
    readonly status: number | null;
    readonly stdout: Uint8Array;
    readonly stderr: Uint8Array;
    readonly error?: { readonly message: string };
  };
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

interface LegacyFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

type PixelFrame = FacilityTileAtlasFrame | LegacyFrame;

const geometryCache = new WeakMap<DecodedPng, Map<string, OpaqueFrameGeometry>>();
const decodedImageCache = new Map<number, DecodedPng>();

describe('facility tile atlas protected top-surface ownership', () => {
  const runtimePackage = parseFacilityTileAtlasPackage(JSON.parse(r11ManifestRaw) as unknown);

  it('keeps every accepted floor footprint complete across both runtime resolutions', () => {
    for (const atlas of runtimePackage.atlases) {
      for (const representation of atlas.representations) {
        const activePng = decodeRgbaPng(readFileSync(publicFileUrl(representation.imageUrl)));
        for (const frameName of FLOOR_FRAME_NAMES) {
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

function countMissingFloorInteriorPixels(
  png: DecodedPng,
  frame: PixelFrame,
  origin1x: readonly [number, number],
  pixelScale: 1 | 2,
): number {
  const originX = origin1x[0] * pixelScale;
  const originY = origin1x[1] * pixelScale;
  let missing = 0;
  for (let y = 0; y < logicalHeight(frame); y += 1) {
    for (let x = 0; x < logicalWidth(frame); x += 1) {
      const distance = Math.abs(x + 0.5 - originX) / (32 * pixelScale)
        + Math.abs(y + 0.5 - originY) / (16 * pixelScale);
      if (distance <= 1 - FLOOR_SURFACE_EDGE_INSET_RATIO && alphaAt(png, frame, x, y) === 0) missing += 1;
    }
  }
  return missing;
}

function surfaceGeometry(
  png: DecodedPng,
  frame: PixelFrame,
  origin1x: readonly [number, number],
  pixelScale: 1 | 2,
): OpaqueFrameGeometry {
  const key = `surface:${frameCacheKey(frame)}`;
  return cachedGeometry(png, key, () => {
    const originX = origin1x[0] * pixelScale;
    const originY = origin1x[1] * pixelScale;
    const points: [number, number][] = [];
    for (let y = 0; y < logicalHeight(frame); y += 1) {
      for (let x = 0; x < logicalWidth(frame); x += 1) {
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
  frame: PixelFrame,
  alphaThreshold: number,
): OpaqueFrameGeometry {
  const key = `alpha:${alphaThreshold}:${frameCacheKey(frame)}`;
  return cachedGeometry(png, key, () => {
    const points: [number, number][] = [];
    for (let y = 0; y < logicalHeight(frame); y += 1) {
      for (let x = 0; x < logicalWidth(frame); x += 1) {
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

function alphaAt(png: DecodedPng, frame: PixelFrame, x: number, y: number): number {
  const offset = rgbaOffsetAt(png, frame, x, y);
  return offset === undefined ? 0 : png.rgba[offset + 3]!;
}

function opaquePixelRatio(
  png: DecodedPng,
  frame: PixelFrame,
  matches: (red: number, green: number, blue: number) => boolean,
  minimumAlpha = 1,
): number {
  let opaque = 0;
  let matching = 0;
  for (let y = 0; y < logicalHeight(frame); y += 1) {
    for (let x = 0; x < logicalWidth(frame); x += 1) {
      const offset = rgbaOffsetAt(png, frame, x, y);
      if (offset === undefined) continue;
      if (png.rgba[offset + 3]! < minimumAlpha) continue;
      opaque += 1;
      if (matches(png.rgba[offset]!, png.rgba[offset + 1]!, png.rgba[offset + 2]!)) matching += 1;
    }
  }
  return matching / opaque;
}

function countFrameRgbaDifference(
  png: DecodedPng,
  left: PixelFrame,
  right: PixelFrame,
): number {
  if (logicalWidth(left) !== logicalWidth(right) || logicalHeight(left) !== logicalHeight(right)) {
    throw new Error('Cannot compare facility atlas frames with different dimensions.');
  }
  let differences = 0;
  for (let y = 0; y < logicalHeight(left); y += 1) {
    for (let x = 0; x < logicalWidth(left); x += 1) {
      const leftOffset = rgbaOffsetAt(png, left, x, y);
      const rightOffset = rgbaOffsetAt(png, right, x, y);
      for (let channel = 0; channel < 4; channel += 1) {
        const leftValue = leftOffset === undefined ? 0 : png.rgba[leftOffset + channel]!;
        const rightValue = rightOffset === undefined ? 0 : png.rgba[rightOffset + channel]!;
        if (leftValue !== rightValue) {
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
  oneXFrame: PixelFrame,
  twoX: DecodedPng,
  twoXFrame: PixelFrame,
): number {
  let compared = 0;
  let totalDifference = 0;
  for (let y = 0; y < logicalHeight(oneXFrame); y += 1) {
    for (let x = 0; x < logicalWidth(oneXFrame); x += 1) {
      const oneOffset = rgbaOffsetAt(oneX, oneXFrame, x, y);
      const twoOffset = rgbaOffsetAt(twoX, twoXFrame, x * 2 + 1, y * 2 + 1);
      if (oneOffset === undefined || twoOffset === undefined) continue;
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

function packedRect(frame: PixelFrame): LegacyFrame {
  return 'frame' in frame ? frame.frame : frame;
}

function spriteSourceRect(frame: PixelFrame): LegacyFrame {
  return 'frame' in frame ? frame.spriteSourceSize : { x: 0, y: 0, width: frame.width, height: frame.height };
}

function logicalWidth(frame: PixelFrame): number {
  return 'frame' in frame ? frame.sourceSize[0] : frame.width;
}

function logicalHeight(frame: PixelFrame): number {
  return 'frame' in frame ? frame.sourceSize[1] : frame.height;
}

function frameCacheKey(frame: PixelFrame): string {
  const packed = packedRect(frame);
  const source = spriteSourceRect(frame);
  return `${packed.x},${packed.y},${packed.width},${packed.height}:${source.x},${source.y}:${logicalWidth(frame)},${logicalHeight(frame)}`;
}

function rgbaOffsetAt(
  png: DecodedPng,
  frame: PixelFrame,
  logicalX: number,
  logicalY: number,
): number | undefined {
  const source = spriteSourceRect(frame);
  if (logicalX < source.x || logicalY < source.y
    || logicalX >= source.x + source.width || logicalY >= source.y + source.height) return undefined;
  const packed = packedRect(frame);
  const imageX = packed.x + logicalX - source.x;
  const imageY = packed.y + logicalY - source.y;
  return (imageY * png.width + imageX) * 4;
}

function decodeRgbaPng(bytes: Uint8Array): DecodedPng {
  const cached = decodedImageCache.get(bytes.byteLength);
  if (cached !== undefined) return cached;
  const script = [
    'from io import BytesIO',
    'from PIL import Image',
    'import struct, sys',
    'image = Image.open(BytesIO(sys.stdin.buffer.read())).convert("RGBA")',
    'sys.stdout.buffer.write(struct.pack(">II", image.width, image.height))',
    'sys.stdout.buffer.write(image.tobytes())',
  ].join('\n');
  const result = spawnSync(resolvePythonExecutable(), ['-c', script], {
    input: bytes,
    encoding: null,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new Error(`Pillow failed to decode facility atlas: ${new TextDecoder().decode(result.stderr) || result.error?.message}`);
  }
  const width = uint32Be(result.stdout, 0);
  const height = uint32Be(result.stdout, 4);
  const rgba = result.stdout.subarray(8);
  if (rgba.byteLength !== width * height * 4) throw new Error('Pillow returned invalid facility RGBA bytes.');
  const decoded = { width, height, rgba };
  decodedImageCache.set(bytes.byteLength, decoded);
  return decoded;
}

function uint32Be(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! * 0x1000000)
    + (bytes[offset + 1]! << 16)
    + (bytes[offset + 2]! << 8)
    + bytes[offset + 3]!) >>> 0;
}

function resolvePythonExecutable(): string {
  const userProfile = nodeRuntime!.env?.USERPROFILE;
  const candidates = [
    nodeRuntime!.env?.PYTHON,
    userProfile === undefined ? undefined
      : `${userProfile}/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe`,
    nodeRuntime!.platform === 'win32' ? 'python.exe' : 'python3',
    'python',
  ].filter((candidate): candidate is string => candidate !== undefined && candidate.length > 0);
  for (const candidate of candidates) {
    if (spawnSync(candidate, ['-c', 'from PIL import Image'], {
      encoding: null,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    }).status === 0) return candidate;
  }
  throw new Error('Facility atlas ownership tests require Python with Pillow WebP support.');
}
