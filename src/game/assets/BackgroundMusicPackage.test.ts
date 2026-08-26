import { describe, expect, it } from 'vitest';
import licenseText from '../../../public/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/LICENSE-AUDIO?raw';
import upstreamManifestText from '../../../public/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/upstream-manifest.json?raw';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  BACKGROUND_MUSIC_PACKAGE,
  BackgroundMusicBackgroundLoadGate,
  createBackgroundMusicBackgroundLoadPlan,
  createBackgroundMusicPreloadPlan,
} from './BackgroundMusicPackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Background music package tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };

describe('background music package', () => {
  it('locks the approved calm Singularity track and CC0 provenance', () => {
    expect(BACKGROUND_MUSIC_PACKAGE).toMatchObject({
      id: 'singularity',
      title: 'Singularity',
      variant: 'Calm',
      author: 'Vitalezzz',
      version: 'oga-2023-06-23-runtime-r02',
      license: 'CC0-1.0',
      sourceUrl: 'https://opengameart.org/content/singularity-0',
      authoredVolume: 0.3,
      loop: true,
    });
    expect(licenseText).toContain('Creative Commons CC0 1.0 Universal');
    expect(licenseText).toContain('Vitalezzz');
    expect(licenseText).toContain('https://opengameart.org/content/singularity-0');
  });

  it('preloads Ogg first with MP3 fallback as one retained instance', () => {
    expect(createBackgroundMusicPreloadPlan()).toEqual([{
      key: 'bgm.singularity.oga-2023-06-23.runtime-r02.calm',
      urls: [
        '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/singularity-calm.ogg',
        '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/singularity-calm.mp3',
      ],
      instances: 1,
    }]);
  });

  it('selects one supported source for deferred integrity-checked loading', () => {
    expect(createBackgroundMusicBackgroundLoadPlan({ ogg: true, mp3: true })).toEqual({
      key: 'bgm.singularity.oga-2023-06-23.runtime-r02.calm',
      binaryKey: 'integrity.bgm.singularity.oga-2023-06-23.runtime-r02.calm',
      url: '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/singularity-calm.ogg',
      sha256: 'E5F8E3477582C1AC5E0399D637A2145F602DCD05C6B437F88EFB1829EB8CB444',
      mimeType: 'audio/ogg',
      instances: 1,
    });
    expect(createBackgroundMusicBackgroundLoadPlan({ ogg: false, mp3: true })).toEqual({
      key: 'bgm.singularity.oga-2023-06-23.runtime-r02.calm',
      binaryKey: 'integrity.bgm.singularity.oga-2023-06-23.runtime-r02.calm',
      url: '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/runtime-r02/singularity-calm.mp3',
      sha256: '63AA5AE31F1F08D40BF72D367480E6EE2572351F22D9ACB5937D70F74E8FC131',
      mimeType: 'audio/mpeg',
      instances: 1,
    });
  });

  it('fails closed when the browser supports neither approved source', () => {
    expect(() => createBackgroundMusicBackgroundLoadPlan({ ogg: false, mp3: false }))
      .toThrow('does not support an approved Ogg or MP3 source');
  });

  it('allows exactly one background request and stays fail-closed after an error', () => {
    const failed = new BackgroundMusicBackgroundLoadGate();
    expect(failed.begin()).toBe(true);
    expect(failed.begin()).toBe(false);
    expect(failed.fail()).toBe(true);
    expect(failed.begin()).toBe(false);
    expect(failed.complete()).toBe(false);
    expect(failed.state).toBe('failed');

    const ready = new BackgroundMusicBackgroundLoadGate();
    expect(ready.begin()).toBe(true);
    expect(ready.complete()).toBe(true);
    expect(ready.begin()).toBe(false);
    expect(ready.state).toBe('ready');
  });

  it('matches the preserved manifest and both runtime files byte-for-byte', async () => {
    const manifest = JSON.parse(upstreamManifestText) as {
      readonly assetId: string;
      readonly title: string;
      readonly variant: string;
      readonly author: string;
      readonly license: { readonly spdx: string };
      readonly playback: { readonly loop: boolean; readonly authoredVolume: number };
      readonly runtime: Readonly<Record<'ogg' | 'mp3', {
        readonly path: string;
        readonly bytes: number;
        readonly sha256: string;
      }>>;
    };

    expect(manifest).toMatchObject({
      assetId: BACKGROUND_MUSIC_PACKAGE.id,
      title: BACKGROUND_MUSIC_PACKAGE.title,
      variant: BACKGROUND_MUSIC_PACKAGE.variant,
      author: BACKGROUND_MUSIC_PACKAGE.author,
      license: { spdx: BACKGROUND_MUSIC_PACKAGE.license },
      playback: {
        loop: BACKGROUND_MUSIC_PACKAGE.loop,
        authoredVolume: BACKGROUND_MUSIC_PACKAGE.authoredVolume,
      },
    });

    for (const format of ['ogg', 'mp3'] as const) {
      const source = BACKGROUND_MUSIC_PACKAGE.sources[format];
      const bytes = readFileSync(new URL(`../../../public${source.url}`, import.meta.url));
      expect(source.url.endsWith(`/${manifest.runtime[format].path}`)).toBe(true);
      expect(bytes.byteLength).toBe(manifest.runtime[format].bytes);
      await expect(sha256Hex(bytes)).resolves.toBe(manifest.runtime[format].sha256);
      expect(source.sha256).toBe(manifest.runtime[format].sha256);
    }
  });
});
