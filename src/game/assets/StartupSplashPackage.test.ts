import { describe, expect, it } from 'vitest';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  STARTUP_SPLASH_PACKAGE,
  assertStartupSplashTextureDimensions,
  createStartupSplashIntegrityPreloadPlan,
  createStartupSplashScenePack,
} from './StartupSplashPackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Startup splash package tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };

describe('startup splash package', () => {
  it('keeps the reviewed marketing image as a separately scoped runtime splash identity', () => {
    expect(STARTUP_SPLASH_PACKAGE).toMatchObject({
      stableAssetId: 'ui/startup-splash',
      packageRevision: 'startup-splash-r01',
      sourceAssetId: 'marketing/store-thumbnail',
      sourceRevision: 'r04',
      textureKey: 'llm.presentation::startup-splash::startup-splash-r01',
      publicUrl: '/assets/runtime/ui/startup-splash/r01/llm-corpora-startup-splash-r01.jpg',
      dimensions: [1920, 1080],
      logicalDimensions: [1280, 720],
    });
  });

  it('loads the display texture through the pre-preload scene pack and its bytes through the bulk loader', () => {
    expect(createStartupSplashScenePack()).toEqual({
      files: [{
        type: 'image',
        key: STARTUP_SPLASH_PACKAGE.textureKey,
        url: STARTUP_SPLASH_PACKAGE.publicUrl,
      }],
    });
    expect(createStartupSplashIntegrityPreloadPlan()).toEqual({
      binaryKey: `${STARTUP_SPLASH_PACKAGE.textureKey}::bytes`,
      url: STARTUP_SPLASH_PACKAGE.publicUrl,
      sha256: STARTUP_SPLASH_PACKAGE.sha256,
    });
  });

  it('hash-locks the exact 16:9 JPEG accepted for startup splash use', async () => {
    const bytes = readFileSync(new URL(`../../../public${STARTUP_SPLASH_PACKAGE.publicUrl}`, import.meta.url));

    expect(bytes.byteLength).toBe(STARTUP_SPLASH_PACKAGE.bytes);
    expect(bytes.byteLength).toBeLessThanOrEqual(10 * 1024 * 1024);
    expect(readJpegDimensions(bytes)).toEqual(STARTUP_SPLASH_PACKAGE.dimensions);
    expect(STARTUP_SPLASH_PACKAGE.dimensions[0] / STARTUP_SPLASH_PACKAGE.dimensions[1]).toBe(16 / 9);
    await expect(sha256Hex(bytes)).resolves.toBe(STARTUP_SPLASH_PACKAGE.sha256);
  });

  it('rejects a missing or dimensionally changed loaded texture', () => {
    expect(() => assertStartupSplashTextureDimensions(() => [1920, 1080])).not.toThrow();
    expect(() => assertStartupSplashTextureDimensions(() => undefined)).toThrow(/missing/i);
    expect(() => assertStartupSplashTextureDimensions(() => [1280, 720])).toThrow(/dimensions/i);
  });
});

function readJpegDimensions(bytes: Uint8Array): readonly [number, number] {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Startup splash is not a JPEG.');
  for (let offset = 2; offset + 9 < bytes.length;) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1]!;
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    if (length < 2 || offset + length + 2 > bytes.length) throw new Error('Startup splash JPEG is truncated.');
    if (isStartOfFrame(marker)) {
      return [
        (bytes[offset + 7]! << 8) | bytes[offset + 8]!,
        (bytes[offset + 5]! << 8) | bytes[offset + 6]!,
      ];
    }
    offset += length + 2;
  }
  throw new Error('Startup splash JPEG dimensions were not found.');
}

function isStartOfFrame(marker: number): boolean {
  return (marker >= 0xc0 && marker <= 0xc3)
    || (marker >= 0xc5 && marker <= 0xc7)
    || (marker >= 0xc9 && marker <= 0xcb)
    || (marker >= 0xcd && marker <= 0xcf);
}
