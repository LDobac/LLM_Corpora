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
      packageRevision: 'startup-splash-r02',
      sourceAssetId: 'marketing/store-thumbnail',
      sourceRevision: 'r04',
      textureKey: 'llm.presentation::startup-splash::startup-splash-r02',
      publicUrl: '/assets/runtime/ui/startup-splash/r02/llm-corpora-startup-splash-r02.webp',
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

  it('allows the pre-preload scene pack request URL to follow the deployment base', () => {
    expect(createStartupSplashScenePack((url) => `./${url.slice(1)}`)).toEqual({
      files: [{
        type: 'image',
        key: STARTUP_SPLASH_PACKAGE.textureKey,
        url: './assets/runtime/ui/startup-splash/r02/llm-corpora-startup-splash-r02.webp',
      }],
    });
    expect(STARTUP_SPLASH_PACKAGE.publicUrl)
      .toBe('/assets/runtime/ui/startup-splash/r02/llm-corpora-startup-splash-r02.webp');
  });

  it('hash-locks the optimized 16:9 WebP accepted for startup splash use', async () => {
    const bytes = readFileSync(new URL(`../../../public${STARTUP_SPLASH_PACKAGE.publicUrl}`, import.meta.url));

    expect(bytes.byteLength).toBe(STARTUP_SPLASH_PACKAGE.bytes);
    expect(bytes.byteLength).toBeLessThanOrEqual(10 * 1024 * 1024);
    expect(new TextDecoder('latin1').decode(bytes.slice(0, 4))).toBe('RIFF');
    expect(new TextDecoder('latin1').decode(bytes.slice(8, 12))).toBe('WEBP');
    expect(STARTUP_SPLASH_PACKAGE.dimensions[0] / STARTUP_SPLASH_PACKAGE.dimensions[1]).toBe(16 / 9);
    await expect(sha256Hex(bytes)).resolves.toBe(STARTUP_SPLASH_PACKAGE.sha256);
  });

  it('rejects a missing or dimensionally changed loaded texture', () => {
    expect(() => assertStartupSplashTextureDimensions(() => [1920, 1080])).not.toThrow();
    expect(() => assertStartupSplashTextureDimensions(() => undefined)).toThrow(/missing/i);
    expect(() => assertStartupSplashTextureDimensions(() => [1280, 720])).toThrow(/dimensions/i);
  });
});
