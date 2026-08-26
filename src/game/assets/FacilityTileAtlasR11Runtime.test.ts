import { describe, expect, it } from 'vitest';
import r11ManifestRaw from '../../../public/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json?raw';
import sourceContractRaw from './fixtures/facility-tile-atlas-r10-frame-contract.json?raw';
import {
  FACILITY_TILE_ATLAS_MANIFEST_SHA256,
  FACILITY_TILE_FRAME_NAMES,
  parseFacilityTileAtlasPackage,
  type FacilityTileAtlasFrame,
} from './FacilityTileAtlasPackage';

interface ReadFileSync {
  (path: URL): Uint8Array;
}

interface DecodedImage {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly pngEquivalentBytes: number;
}

interface FrameRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface SourceFrameContract {
  readonly sourceSize: readonly [number, number];
  readonly alphaBounds: FrameRect;
  readonly sourceRgbaSha256: string;
  readonly trimmedRgbaSha256: string;
}

interface SourceContract {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'facility-tile-atlas-source-frame-contract';
  readonly sourcePackageRevision: 'facility-tile-atlas-r10';
  readonly sourceManifestSha256: string;
  readonly sourceTotalsByResolution: Readonly<Record<'1x' | '2x', {
    readonly compressedImageBytes: number;
    readonly decodedPixelArea: number;
  }>>;
  readonly framesByResolution: Readonly<Record<'1x' | '2x', Readonly<Record<string, SourceFrameContract>>>>;
}

interface PhaserAtlasFrame {
  readonly frame: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly rotated: boolean;
  readonly trimmed: boolean;
  readonly spriteSourceSize: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly sourceSize: { readonly w: number; readonly h: number };
  readonly pivot: { readonly x: number; readonly y: number };
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Facility atlas runtime tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const { fileURLToPath } = nodeRuntime.getBuiltinModule('node:url') as {
  readonly fileURLToPath: (url: URL) => string;
};
const { spawnSync } = nodeRuntime.getBuiltinModule('node:child_process') as {
  readonly spawnSync: (
    command: string,
    arguments_: readonly string[],
    options: { readonly encoding: null; readonly maxBuffer: number; readonly windowsHide: boolean },
  ) => {
    readonly status: number | null;
    readonly stdout: Uint8Array;
    readonly stderr: Uint8Array;
    readonly error?: { readonly message: string };
  };
};
const { createHash } = nodeRuntime.getBuiltinModule('node:crypto') as {
  readonly createHash: (algorithm: string) => {
    readonly update: (bytes: Uint8Array) => { readonly digest: (encoding: 'hex') => string };
  };
};

describe('facility tile atlas R11 deterministic runtime derivative', () => {
  const sourceContract = JSON.parse(sourceContractRaw) as SourceContract;
  const r11 = parseFacilityTileAtlasPackage(JSON.parse(r11ManifestRaw) as unknown);

  it('ships deterministic compact JSON with exactly one trailing newline', () => {
    expect(r11ManifestRaw.endsWith('\n')).toBe(true);
    expect(r11ManifestRaw.slice(0, -1)).not.toContain('\n');
    for (const representation of r11.atlases[0]!.representations) {
      const atlasRaw = new TextDecoder().decode(readFileSync(publicFileUrl(representation.atlasUrl)));
      expect(atlasRaw.endsWith('\n')).toBe(true);
      expect(atlasRaw.slice(0, -1)).not.toContain('\n');
    }
  });

  it('round-trips the smaller lossless WebP RGBA and reconstructs every R10 logical canvas exactly', () => {
    expect(sourceContract).toMatchObject({
      schemaVersion: '1.0.0',
      recordType: 'facility-tile-atlas-source-frame-contract',
      sourcePackageRevision: 'facility-tile-atlas-r10',
      sourceManifestSha256: r11.sourcePackage.manifestSha256,
    });
    expect(sha256(readFileSync(publicFileUrl('/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json'))))
      .toBe(FACILITY_TILE_ATLAS_MANIFEST_SHA256);

    for (const resolution of ['1x', '2x'] as const) {
      const firstRepresentation = r11.atlases[0]!.representations.find((entry) => entry.resolution === resolution)!;
      const runtimeImageBytes = readFileSync(publicFileUrl(firstRepresentation.imageUrl));
      const runtimeAtlasBytes = readFileSync(publicFileUrl(firstRepresentation.atlasUrl));
      const runtimeImage = decodeRgbaWebp(publicFileUrl(firstRepresentation.imageUrl));
      const runtimeAtlas = JSON.parse(new TextDecoder().decode(runtimeAtlasBytes)) as {
        readonly frames: Readonly<Record<string, PhaserAtlasFrame>>;
        readonly meta: { readonly size: { readonly w: number; readonly h: number } };
      };
      expect(firstRepresentation.imageFormat).toBe('lossless-webp');
      expect(firstRepresentation.imageUrl).toMatch(/\.webp$/);
      expect(sha256(runtimeImageBytes)).toBe(firstRepresentation.imageSha256);
      expect(sha256(runtimeImage.rgba)).toBe(firstRepresentation.imageRgbaSha256);
      expect(runtimeImageBytes.byteLength).toBeLessThan(runtimeImage.pngEquivalentBytes);
      expect(sha256(runtimeAtlasBytes)).toBe(firstRepresentation.atlasSha256);
      expect([runtimeImage.width, runtimeImage.height]).toEqual(firstRepresentation.dimensions);
      expect(runtimeAtlas.meta.size).toEqual({ w: runtimeImage.width, h: runtimeImage.height });

      const expectedContentByPackedRect = new Map<string, string>();
      const packedRectByExpectedContent = new Map<string, string>();
      const verifiedExtrusionRects = new Set<string>();
      const sourceFrames = sourceContract.framesByResolution[resolution];

      for (const atlas of r11.atlases) {
        const representation = atlas.representations.find((entry) => entry.resolution === resolution)!;
        expect(representation.textureKey).toBe(firstRepresentation.textureKey);
        expect(representation.imageUrl).toBe(firstRepresentation.imageUrl);
        expect(representation.atlasUrl).toBe(firstRepresentation.atlasUrl);

        for (const logicalFrame of FACILITY_TILE_FRAME_NAMES) {
          const runtimeFrame = representation.frames[logicalFrame];
          const sourceFrame = sourceFrames[runtimeFrame.frameName]!;
          assertTrimMetadata(runtimeFrame, sourceFrame);
          assertPhaserAtlasMetadata(
            runtimeAtlas.frames[runtimeFrame.frameName],
            runtimeFrame,
            [
              r11.projection.origin1x[0] / r11.projection.framePixels1x[0],
              r11.projection.origin1x[1] / r11.projection.framePixels1x[1],
            ],
          );
          assertExactLogicalCanvasReconstruction(runtimeImage, runtimeFrame, sourceFrame);
          expect(sha256(packedFrameBytes(runtimeImage, runtimeFrame)), runtimeFrame.frameName)
            .toBe(sourceFrame.trimmedRgbaSha256);

          const contentKey = [
            sourceFrame.alphaBounds.x,
            sourceFrame.alphaBounds.y,
            sourceFrame.alphaBounds.width,
            sourceFrame.alphaBounds.height,
            sourceFrame.trimmedRgbaSha256,
          ].join(':');
          const packedKey = rectKey(runtimeFrame.frame);
          const priorPacked = packedRectByExpectedContent.get(contentKey);
          if (priorPacked !== undefined && priorPacked !== packedKey) {
            throw new Error(`${runtimeFrame.frameName} failed exact-pixel/trim-offset alias sharing.`);
          }
          packedRectByExpectedContent.set(contentKey, packedKey);
          const priorContent = expectedContentByPackedRect.get(packedKey);
          if (priorContent !== undefined && priorContent !== contentKey) {
            throw new Error(`${runtimeFrame.frameName} aliases a rect with different pixels or trim offset.`);
          }
          expectedContentByPackedRect.set(packedKey, contentKey);

          if (!verifiedExtrusionRects.has(packedKey)) {
            assertEdgeExtrusion(runtimeImage, runtimeFrame, representation.paddingPixels);
            verifiedExtrusionRects.add(packedKey);
          }
        }
      }

      expect(packedRectByExpectedContent.size).toBe(r11.optimization.uniqueTrimmedRectCount);
      expect(expectedContentByPackedRect.size).toBe(r11.optimization.uniqueTrimmedRectCount);
      expect(runtimeImageBytes.byteLength / sourceContract.sourceTotalsByResolution[resolution].compressedImageBytes)
        .toBeLessThan(0.7);
      expect((runtimeImage.width * runtimeImage.height)
        / sourceContract.sourceTotalsByResolution[resolution].decodedPixelArea).toBeLessThan(0.06);
    }
  }, 60_000);
});

function assertTrimMetadata(
  runtime: FacilityTileAtlasFrame,
  source: SourceFrameContract,
): void {
  expect(runtime.trimmed, runtime.frameName).toBe(true);
  expect(runtime.spriteSourceSize, runtime.frameName).toEqual(source.alphaBounds);
  expect(runtime.sourceSize, runtime.frameName).toEqual(source.sourceSize);
  expect(runtime.frame.width, runtime.frameName).toBe(source.alphaBounds.width);
  expect(runtime.frame.height, runtime.frameName).toBe(source.alphaBounds.height);
}

function assertPhaserAtlasMetadata(
  atlas: PhaserAtlasFrame | undefined,
  runtime: FacilityTileAtlasFrame,
  pivot: readonly [number, number],
): void {
  expect(atlas, runtime.frameName).toBeDefined();
  expect(atlas).toMatchObject({
    frame: { x: runtime.frame.x, y: runtime.frame.y, w: runtime.frame.width, h: runtime.frame.height },
    rotated: false,
    trimmed: true,
    spriteSourceSize: {
      x: runtime.spriteSourceSize.x,
      y: runtime.spriteSourceSize.y,
      w: runtime.spriteSourceSize.width,
      h: runtime.spriteSourceSize.height,
    },
    sourceSize: { w: runtime.sourceSize[0], h: runtime.sourceSize[1] },
    pivot: { x: pivot[0], y: pivot[1] },
  });
}

function assertExactLogicalCanvasReconstruction(
  runtimeImage: DecodedImage,
  runtimeFrame: FacilityTileAtlasFrame,
  source: SourceFrameContract,
): void {
  const reconstructed = new Uint8Array(source.sourceSize[0] * source.sourceSize[1] * 4);
  const sprite = runtimeFrame.spriteSourceSize;
  for (let y = 0; y < sprite.height; y += 1) {
    const runtimeOffset = ((runtimeFrame.frame.y + y) * runtimeImage.width + runtimeFrame.frame.x) * 4;
    const targetOffset = ((sprite.y + y) * source.sourceSize[0] + sprite.x) * 4;
    reconstructed.set(
      runtimeImage.rgba.subarray(runtimeOffset, runtimeOffset + sprite.width * 4),
      targetOffset,
    );
  }
  if (sha256(reconstructed) !== source.sourceRgbaSha256) {
    throw new Error(`${runtimeFrame.frameName} cannot reconstruct the accepted source canvas.`);
  }
}

function packedFrameBytes(image: DecodedImage, runtimeFrame: FacilityTileAtlasFrame): Uint8Array {
  const frame = runtimeFrame.frame;
  const result = new Uint8Array(frame.width * frame.height * 4);
  for (let y = 0; y < frame.height; y += 1) {
    const sourceOffset = ((frame.y + y) * image.width + frame.x) * 4;
    result.set(
      image.rgba.subarray(sourceOffset, sourceOffset + frame.width * 4),
      y * frame.width * 4,
    );
  }
  return result;
}

function assertEdgeExtrusion(
  image: DecodedImage,
  runtimeFrame: FacilityTileAtlasFrame,
  padding: number,
): void {
  const frame = runtimeFrame.frame;
  for (let dy = -padding; dy < frame.height + padding; dy += 1) {
    for (let dx = -padding; dx < frame.width + padding; dx += 1) {
      if (dx >= 0 && dx < frame.width && dy >= 0 && dy < frame.height) continue;
      const clampedX = Math.max(0, Math.min(frame.width - 1, dx));
      const clampedY = Math.max(0, Math.min(frame.height - 1, dy));
      const actual = ((frame.y + dy) * image.width + frame.x + dx) * 4;
      const expected = ((frame.y + clampedY) * image.width + frame.x + clampedX) * 4;
      for (let channel = 0; channel < 4; channel += 1) {
        if (image.rgba[actual + channel] !== image.rgba[expected + channel]) {
          throw new Error(`${runtimeFrame.frameName} lacks ${padding}px edge extrusion.`);
        }
      }
    }
  }
}

function rectKey(rect: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }): string {
  return `${rect.x},${rect.y},${rect.width},${rect.height}`;
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex').toUpperCase();
}

function publicFileUrl(publicUrl: string): URL {
  return new URL(`../../../public${publicUrl}`, import.meta.url);
}

function decodeRgbaWebp(url: URL): DecodedImage {
  const python = resolvePythonExecutable();
  const script = [
    'from io import BytesIO',
    'from PIL import Image',
    'import struct, sys',
    'image = Image.open(sys.argv[1]).convert("RGBA")',
    'png = BytesIO()',
    'image.save(png, format="PNG", compress_level=9, optimize=False)',
    'sys.stdout.buffer.write(struct.pack(">III", image.width, image.height, len(png.getvalue())))',
    'sys.stdout.buffer.write(image.tobytes())',
  ].join('\n');
  const result = spawnSync(python, ['-c', script, fileURLToPath(url)], {
    encoding: null,
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new Error(`Pillow failed to decode facility WebP: ${new TextDecoder().decode(result.stderr) || result.error?.message}`);
  }
  const width = uint32Be(result.stdout, 0);
  const height = uint32Be(result.stdout, 4);
  const pngEquivalentBytes = uint32Be(result.stdout, 8);
  const rgba = result.stdout.subarray(12);
  if (rgba.byteLength !== width * height * 4) {
    throw new Error(`Pillow returned ${rgba.byteLength} RGBA bytes for ${width}x${height} facility WebP.`);
  }
  return { width, height, rgba, pngEquivalentBytes };
}

function resolvePythonExecutable(): string {
  const runtime = globalThis as typeof globalThis & {
    readonly process?: {
      readonly env?: Readonly<Record<string, string | undefined>>;
      readonly platform?: string;
    };
  };
  const userProfile = runtime.process?.env?.USERPROFILE;
  const candidates = [
    runtime.process?.env?.PYTHON,
    userProfile === undefined
      ? undefined
      : `${userProfile}/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe`,
    runtime.process?.platform === 'win32' ? 'python.exe' : 'python3',
    'python',
  ].filter((candidate): candidate is string => candidate !== undefined && candidate.length > 0);
  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ['-c', 'from PIL import Image'], {
      encoding: null,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    });
    if (probe.status === 0) return candidate;
  }
  throw new Error('Facility atlas WebP tests require Python with Pillow WebP support.');
}

function uint32Be(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! * 0x1000000)
    + (bytes[offset + 1]! << 16)
    + (bytes[offset + 2]! << 8)
    + bytes[offset + 3]!) >>> 0;
}
