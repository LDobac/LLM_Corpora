import { describe, expect, it } from 'vitest';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  TUTORIAL_AI_TUTOR_LOGO_PACKAGE,
  createTutorialAiTutorLogoPreloadPlan,
  resolveTutorialAiTutorLogo,
} from './TutorialAiTutorLogoPackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Tutorial AI tutor logo package tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const { inflateSync } = nodeRuntime.getBuiltinModule('node:zlib') as {
  readonly inflateSync: (bytes: Uint8Array) => Uint8Array;
};

describe('tutorial AI tutor logo package', () => {
  it('keeps one stable, revisioned presentation identity across 1x and 2x representations', () => {
    expect(TUTORIAL_AI_TUTOR_LOGO_PACKAGE).toMatchObject({
      stableAssetId: 'ui/tutorial-ai-tutor-logo',
      packageRevision: 'tutorial-ai-tutor-r01',
      logicalDimensions: [96, 96],
    });
    expect(TUTORIAL_AI_TUTOR_LOGO_PACKAGE.representations.map(({ textureKey }) => textureKey)).toEqual([
      'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r01::1x',
      'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r01::2x',
    ]);
  });

  it('selects exactly one resolution with its matching URL, dimensions, and display scale', () => {
    expect(resolveTutorialAiTutorLogo('1x')).toMatchObject({
      resolution: '1x',
      pixelScale: 1,
      publicUrl: '/assets/runtime/ui/tutorial-ai-tutor/r01/tutorial-ai-tutor-logo_1x.png',
      dimensions: [96, 96],
      displayScale: 1,
    });
    expect(resolveTutorialAiTutorLogo('2x')).toMatchObject({
      resolution: '2x',
      pixelScale: 2,
      publicUrl: '/assets/runtime/ui/tutorial-ai-tutor/r01/tutorial-ai-tutor-logo_2x.png',
      dimensions: [192, 192],
      displayScale: 0.5,
    });

    const plan = createTutorialAiTutorLogoPreloadPlan('2x');
    expect(plan).toMatchObject({
      key: 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r01::2x',
      binaryKey: 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r01::2x::bytes',
      displayScale: 0.5,
    });
  });

  it('hash-locks both transparent runtime PNG representations', async () => {
    for (const representation of TUTORIAL_AI_TUTOR_LOGO_PACKAGE.representations) {
      const bytes = readFileSync(new URL(`../../../public${representation.publicUrl}`, import.meta.url));
      const png = decodeRgbaPng(bytes);
      const alphaValues = png.rgba.filter((_, index) => index % 4 === 3);
      const alphaBounds = findAlphaBounds(png);

      expect(bytes.byteLength).toBeGreaterThan(0);
      expect([png.width, png.height]).toEqual(representation.dimensions);
      expect(alphaValues).toContain(0);
      expect(alphaValues).toContain(255);
      expect(cornerAlphaValues(png)).toEqual([0, 0, 0, 0]);
      expect(alphaBounds.width).toBeGreaterThan(0);
      expect(alphaBounds.height).toBeGreaterThan(0);
      expect(alphaBounds.width).toBeLessThan(png.width);
      expect(alphaBounds.height).toBeLessThan(png.height);
      await expect(sha256Hex(bytes)).resolves.toBe(representation.sha256);
    }
  });
});

interface DecodedPng {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

function decodeRgbaPng(bytes: Uint8Array): DecodedPng {
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!equalBytes(bytes.subarray(0, 8), signature)) throw new Error('Tutorial AI tutor logo is not a PNG.');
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
        throw new Error('Tutorial AI tutor logos must be non-interlaced RGBA8 PNGs.');
      }
    } else if (type === 'IDAT') {
      compressed.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += length + 12;
  }
  if (width <= 0 || height <= 0 || compressed.length === 0) throw new Error('Tutorial AI tutor logo PNG is incomplete.');
  const scanlines = inflateSync(concatBytes(compressed));
  const stride = width * 4;
  if (scanlines.length !== (stride + 1) * height) throw new Error('Tutorial AI tutor logo scanline length is invalid.');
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

function cornerAlphaValues(png: DecodedPng): readonly number[] {
  return [
    png.rgba[3]!,
    png.rgba[(png.width - 1) * 4 + 3]!,
    png.rgba[(png.height - 1) * png.width * 4 + 3]!,
    png.rgba[(png.width * png.height - 1) * 4 + 3]!,
  ];
}

function findAlphaBounds(png: DecodedPng): { readonly width: number; readonly height: number } {
  let minX = png.width;
  let minY = png.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      if (png.rgba[(y * png.width + x) * 4 + 3] === 0) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (maxX < minX || maxY < minY) return { width: 0, height: 0 };
  return { width: maxX - minX + 1, height: maxY - minY + 1 };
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
