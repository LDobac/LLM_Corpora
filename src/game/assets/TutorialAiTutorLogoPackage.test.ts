import { describe, expect, it } from 'vitest';
import tutorialLogoReportRaw from '../../../tools/runtime-assets/tutorial-logo-r02.report.json?raw';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  TUTORIAL_AI_TUTOR_LOGO_PACKAGE,
  createTutorialAiTutorLogoPreloadPlan,
  resolveTutorialAiTutorLogo,
} from './TutorialAiTutorLogoPackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

interface PhaserAtlasFrame {
  readonly frame: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly rotated: boolean;
  readonly trimmed: boolean;
  readonly spriteSourceSize: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly sourceSize: { readonly w: number; readonly h: number };
}

interface PhaserAtlas {
  readonly frames: Record<string, PhaserAtlasFrame>;
  readonly meta: {
    readonly image: string;
    readonly format: string;
    readonly size: { readonly w: number; readonly h: number };
    readonly scale: string;
  };
}

interface TutorialLogoReport {
  readonly files: readonly {
    readonly resolution: '1x' | '2x';
    readonly source: string;
    readonly target: string;
    readonly sourceSize: readonly [number, number];
    readonly trim: readonly [number, number, number, number];
    readonly pageSize: readonly [number, number];
    readonly imageSha256: string;
    readonly atlasData: PhaserAtlas;
  }[];
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Tutorial AI tutor logo package tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };

describe('tutorial AI tutor logo package', () => {
  it('keeps one stable presentation identity while promoting the trimmed r02 atlas', () => {
    expect(TUTORIAL_AI_TUTOR_LOGO_PACKAGE).toMatchObject({
      stableAssetId: 'ui/tutorial-ai-tutor-logo',
      packageRevision: 'tutorial-ai-tutor-r02',
      logicalDimensions: [96, 96],
    });
    expect(TUTORIAL_AI_TUTOR_LOGO_PACKAGE.representations.map(({ textureKey }) => textureKey)).toEqual([
      'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r02::1x',
      'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r02::2x',
    ]);
  });

  it('selects one lossless WebP atlas page with its logical canvas metadata', () => {
    expect(resolveTutorialAiTutorLogo('1x')).toMatchObject({
      resolution: '1x',
      pixelScale: 1,
      imageUrl: '/assets/runtime/ui/tutorial-ai-tutor/r02/tutorial-ai-tutor-logo_1x.webp',
      sourceDimensions: [96, 96],
      pageDimensions: [78, 77],
      displayScale: 1,
      paddingPixels: 2,
    });
    expect(resolveTutorialAiTutorLogo('2x')).toMatchObject({
      resolution: '2x',
      pixelScale: 2,
      imageUrl: '/assets/runtime/ui/tutorial-ai-tutor/r02/tutorial-ai-tutor-logo_2x.webp',
      sourceDimensions: [192, 192],
      pageDimensions: [167, 149],
      displayScale: 0.5,
      paddingPixels: 4,
    });

    const plan = createTutorialAiTutorLogoPreloadPlan('2x');
    expect(plan).toMatchObject({
      key: 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r02::2x',
      binaryKey: 'llm.presentation::tutorial-tutor/logo::tutorial-tutor-r02::2x::bytes',
      displayScale: 0.5,
    });
  });

  it('hash-locks exact alpha trims while preserving both logical source canvases', async () => {
    const report = JSON.parse(tutorialLogoReportRaw) as TutorialLogoReport;
    for (const representation of TUTORIAL_AI_TUTOR_LOGO_PACKAGE.representations) {
      const imageBytes = readFileSync(new URL(`../../../public${representation.imageUrl}`, import.meta.url));
      const atlas = representation.atlasData;
      const frame = atlas.frames[representation.frameName];
      const reportRecord = report.files.find(({ resolution }) => resolution === representation.resolution);

      expect(reportRecord).toBeDefined();
      expect(reportRecord).toMatchObject({
        source: `public/assets/runtime/ui/tutorial-ai-tutor/r01/tutorial-ai-tutor-logo_${representation.resolution}.png`,
        target: `public${representation.imageUrl}`,
        sourceSize: representation.sourceDimensions,
        trim: [representation.trim.x, representation.trim.y, representation.trim.w, representation.trim.h],
        pageSize: representation.pageDimensions,
        imageSha256: representation.imageSha256,
        atlasData: representation.atlasData,
      });
      expect(frame).toBeDefined();
      expect(frame).toMatchObject({
        rotated: false,
        trimmed: true,
        sourceSize: {
          w: representation.sourceDimensions[0],
          h: representation.sourceDimensions[1],
        },
        spriteSourceSize: representation.trim,
      });
      expect(frame!.frame).toMatchObject({
        x: representation.paddingPixels,
        y: representation.paddingPixels,
        w: representation.trim.w,
        h: representation.trim.h,
      });
      expect(atlas.meta).toMatchObject({
        image: representation.imageUrl.split('/').at(-1),
        format: 'RGBA8888',
        size: { w: representation.pageDimensions[0], h: representation.pageDimensions[1] },
        scale: '1',
      });
      expect(readLosslessWebpDimensions(imageBytes)).toEqual(representation.pageDimensions);
      await expect(sha256Hex(imageBytes)).resolves.toBe(representation.imageSha256);
    }
  });
});

function readLosslessWebpDimensions(bytes: Uint8Array): readonly [number, number] {
  if (ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP') {
    throw new Error('Tutorial AI tutor logo is not a WebP image.');
  }
  if (ascii(bytes, 12, 16) !== 'VP8L' || bytes[20] !== 0x2f) {
    throw new Error('Tutorial AI tutor logo must use lossless WebP.');
  }
  const bits = (bytes[21]! | (bytes[22]! << 8) | (bytes[23]! << 16) | (bytes[24]! << 24)) >>> 0;
  return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}
