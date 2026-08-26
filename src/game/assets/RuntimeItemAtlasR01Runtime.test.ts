import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import sourceContractRaw from './fixtures/runtime-item-atlas-source-frame-contract.json?raw';
import {
  RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
  parseRuntimeItemAtlasPackage,
  type RuntimeItemAtlasFrame,
} from './RuntimeItemAtlasPackage';

interface SourceFrameContract {
  readonly sourceTextureKey: string;
  readonly sourcePngSha256: string;
  readonly sourceSize: readonly [number, number];
  readonly alphaBounds: readonly [number, number, number, number];
  readonly sourceRgbaSha256: string;
  readonly trimmedRgbaSha256: string;
}

interface SourceContract {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'runtime-item-atlas-source-frame-contract';
  readonly derivedPackageRevision: 'runtime-item-atlas-r01';
  readonly sourceAuthorities: readonly { readonly sourceId: string; readonly manifestSha256: string }[];
  readonly resolutions: Readonly<Record<'1x' | '2x', readonly SourceFrameContract[]>>;
}

interface DecodedImage {
  readonly width: number;
  readonly height: number;
  readonly pngEquivalentBytes: number;
  readonly rgba: Uint8Array;
}

interface PhaserAtlasFrame {
  readonly frame: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly rotated: boolean;
  readonly trimmed: boolean;
  readonly spriteSourceSize: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly sourceSize: { readonly w: number; readonly h: number };
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Runtime item atlas tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as {
  readonly readFileSync: (path: URL) => Uint8Array;
};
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

describe('runtime item atlas R01 exact derivative', () => {
  const source = JSON.parse(sourceContractRaw) as SourceContract;
  const runtimePackage = parseRuntimeItemAtlasPackage(JSON.parse(manifestRaw) as unknown);

  it('preserves immutable source authority while reconstructing all 192 source canvases', () => {
    expect(source).toMatchObject({
      schemaVersion: '1.0.0',
      recordType: 'runtime-item-atlas-source-frame-contract',
      derivedPackageRevision: runtimePackage.packageRevision,
    });
    expect(sha256(readFileSync(publicFileUrl('/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json'))))
      .toBe(RUNTIME_ITEM_ATLAS_MANIFEST_SHA256);
    expect(source.sourceAuthorities.map((authority) => ({
      sourceId: authority.sourceId,
      manifestSha256: authority.manifestSha256,
    }))).toEqual(runtimePackage.sourceAuthorities.map((authority) => ({
      sourceId: authority.sourceId,
      manifestSha256: authority.manifestSha256,
    })));

    for (const resolution of ['1x', '2x'] as const) {
      const runtime = runtimePackage.resolutionsById[resolution];
      const fixtureByKey = new Map(source.resolutions[resolution].map((frame) => [frame.sourceTextureKey, frame]));
      expect(fixtureByKey.size).toBe(96);
      expect(runtime.pages).toHaveLength(1);
      const page = runtime.pages[0]!;
      const imageBytes = readFileSync(publicFileUrl(page.imageUrl));
      const image = decodeRgbaWebp(publicFileUrl(page.imageUrl));
      const atlasBytes = readFileSync(publicFileUrl(page.atlasUrl));
      const atlasRaw = new TextDecoder().decode(atlasBytes);
      const atlas = JSON.parse(atlasRaw) as {
        readonly frames: Readonly<Record<string, PhaserAtlasFrame>>;
        readonly meta: { readonly image: string; readonly size: { readonly w: number; readonly h: number } };
      };

      expect(page.imageUrl).toMatch(/\.webp$/);
      expect(sha256(imageBytes)).toBe(page.imageSha256);
      expect(imageBytes.byteLength).toBeLessThan(image.pngEquivalentBytes);
      expect(sha256(atlasBytes)).toBe(page.atlasSha256);
      expect(atlasRaw.endsWith('\n')).toBe(true);
      expect(atlasRaw.slice(0, -1)).not.toContain('\n');
      expect([image.width, image.height]).toEqual(page.dimensions);
      expect(atlas.meta.size).toEqual({ w: image.width, h: image.height });
      expect(atlas.meta.image).toBe(page.imageUrl.split('/').at(-1));

      const packedContent = new Map<string, string>();
      for (const frame of runtime.frames) {
        const fixture = fixtureByKey.get(frame.sourceTextureKey);
        if (fixture === undefined) throw new Error(`Missing source fixture for ${frame.sourceTextureKey}.`);
        expect(frame.sourceSha256, frame.frameName).toBe(fixture.sourcePngSha256);
        expect(frame.sourceSize, frame.frameName).toEqual(fixture.sourceSize);
        expect(frame.spriteSourceSize, frame.frameName).toEqual({
          x: fixture.alphaBounds[0],
          y: fixture.alphaBounds[1],
          width: fixture.alphaBounds[2] - fixture.alphaBounds[0],
          height: fixture.alphaBounds[3] - fixture.alphaBounds[1],
        });
        expect(sha256(packedFrameBytes(image, frame)), frame.frameName).toBe(fixture.trimmedRgbaSha256);
        expect(sha256(reconstructedSourceBytes(image, frame)), frame.frameName).toBe(fixture.sourceRgbaSha256);
        expect(atlas.frames[frame.frameName], frame.frameName).toEqual({
          frame: { x: frame.frame.x, y: frame.frame.y, w: frame.frame.width, h: frame.frame.height },
          rotated: false,
          trimmed: frame.trimmed,
          spriteSourceSize: {
            x: frame.spriteSourceSize.x,
            y: frame.spriteSourceSize.y,
            w: frame.spriteSourceSize.width,
            h: frame.spriteSourceSize.height,
          },
          sourceSize: { w: frame.sourceSize[0], h: frame.sourceSize[1] },
        });
        assertEdgeExtrusion(image, frame, page.paddingPixels);

        const rect = `${frame.frame.x}:${frame.frame.y}:${frame.frame.width}:${frame.frame.height}`;
        const identity = `${frame.spriteSourceSize.x}:${frame.spriteSourceSize.y}:${frame.trimmedRgbaSha256}`;
        const prior = packedContent.get(rect);
        if (prior !== undefined && prior !== identity) {
          throw new Error(`${frame.frameName} shares a packed rect with different pixels or trim offset.`);
        }
        packedContent.set(rect, identity);
      }
      expect(packedContent.size).toBe(runtime.uniqueTrimmedRectCount);

      const usedWidth = Math.max(...runtime.frames.map((frame) => (
        frame.frame.x + frame.frame.width + page.paddingPixels
      )));
      const usedHeight = Math.max(...runtime.frames.map((frame) => (
        frame.frame.y + frame.frame.height + page.paddingPixels
      )));
      expect(page.dimensions).toEqual([usedWidth, usedHeight]);
    }
  }, 60_000);
});

function reconstructedSourceBytes(image: DecodedImage, frame: RuntimeItemAtlasFrame): Uint8Array {
  const result = new Uint8Array(frame.sourceSize[0] * frame.sourceSize[1] * 4);
  for (let y = 0; y < frame.frame.height; y += 1) {
    const sourceOffset = ((frame.frame.y + y) * image.width + frame.frame.x) * 4;
    const targetOffset = ((frame.spriteSourceSize.y + y) * frame.sourceSize[0] + frame.spriteSourceSize.x) * 4;
    result.set(image.rgba.subarray(sourceOffset, sourceOffset + frame.frame.width * 4), targetOffset);
  }
  return result;
}

function packedFrameBytes(image: DecodedImage, frame: RuntimeItemAtlasFrame): Uint8Array {
  const result = new Uint8Array(frame.frame.width * frame.frame.height * 4);
  for (let y = 0; y < frame.frame.height; y += 1) {
    const sourceOffset = ((frame.frame.y + y) * image.width + frame.frame.x) * 4;
    result.set(
      image.rgba.subarray(sourceOffset, sourceOffset + frame.frame.width * 4),
      y * frame.frame.width * 4,
    );
  }
  return result;
}

function assertEdgeExtrusion(image: DecodedImage, frame: RuntimeItemAtlasFrame, padding: number): void {
  for (let offset = 1; offset <= padding; offset += 1) {
    for (let x = 0; x < frame.frame.width; x += 1) {
      assertPixel(image, frame.frame.x + x, frame.frame.y - offset, frame.frame.x + x, frame.frame.y, frame.frameName);
      assertPixel(
        image,
        frame.frame.x + x,
        frame.frame.y + frame.frame.height - 1 + offset,
        frame.frame.x + x,
        frame.frame.y + frame.frame.height - 1,
        frame.frameName,
      );
    }
    for (let y = 0; y < frame.frame.height; y += 1) {
      assertPixel(image, frame.frame.x - offset, frame.frame.y + y, frame.frame.x, frame.frame.y + y, frame.frameName);
      assertPixel(
        image,
        frame.frame.x + frame.frame.width - 1 + offset,
        frame.frame.y + y,
        frame.frame.x + frame.frame.width - 1,
        frame.frame.y + y,
        frame.frameName,
      );
    }
  }
}

function assertPixel(
  image: DecodedImage,
  actualX: number,
  actualY: number,
  expectedX: number,
  expectedY: number,
  label: string,
): void {
  const actual = (actualY * image.width + actualX) * 4;
  const expected = (expectedY * image.width + expectedX) * 4;
  for (let channel = 0; channel < 4; channel += 1) {
    if (image.rgba[actual + channel] !== image.rgba[expected + channel]) {
      throw new Error(`${label} lacks edge extrusion.`);
    }
  }
}

function decodeRgbaWebp(url: URL): DecodedImage {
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
  const result = spawnSync(resolvePythonExecutable(), ['-c', script, fileURLToPath(url)], {
    encoding: null,
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new Error(`Pillow failed to decode item WebP: ${new TextDecoder().decode(result.stderr) || result.error?.message}`);
  }
  const width = uint32Be(result.stdout, 0);
  const height = uint32Be(result.stdout, 4);
  const pngEquivalentBytes = uint32Be(result.stdout, 8);
  const rgba = result.stdout.subarray(12);
  if (rgba.byteLength !== width * height * 4) throw new Error('Pillow returned an invalid item atlas RGBA buffer.');
  return { width, height, pngEquivalentBytes, rgba };
}

function resolvePythonExecutable(): string {
  const runtime = globalThis as typeof globalThis & {
    readonly process?: { readonly env?: Readonly<Record<string, string | undefined>>; readonly platform?: string };
  };
  const userProfile = runtime.process?.env?.USERPROFILE;
  const candidates = [
    runtime.process?.env?.PYTHON,
    userProfile === undefined ? undefined
      : `${userProfile}/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe`,
    runtime.process?.platform === 'win32' ? 'python.exe' : 'python3',
    'python',
  ].filter((candidate): candidate is string => candidate !== undefined && candidate.length > 0);
  for (const candidate of candidates) {
    if (spawnSync(candidate, ['-c', 'from PIL import Image'], {
      encoding: null,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    }).status === 0) return candidate;
  }
  throw new Error('Runtime item atlas tests require Python with Pillow WebP support.');
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex').toUpperCase();
}

function publicFileUrl(publicUrl: string): URL {
  return new URL(`../../../public${publicUrl}`, import.meta.url);
}

function uint32Be(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! * 0x1000000)
    + (bytes[offset + 1]! << 16)
    + (bytes[offset + 2]! << 8)
    + bytes[offset + 3]!) >>> 0;
}
