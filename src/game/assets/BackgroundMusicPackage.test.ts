import { describe, expect, it } from 'vitest';
import licenseText from '../../../public/assets/runtime/audio/third-party/singularity/oga-2023-06-23/LICENSE-AUDIO?raw';
import upstreamManifestText from '../../../public/assets/runtime/audio/third-party/singularity/oga-2023-06-23/upstream-manifest.json?raw';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  BACKGROUND_MUSIC_PACKAGE,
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
      version: 'oga-2023-06-23',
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
      key: 'bgm.singularity.oga-2023-06-23.calm',
      urls: [
        '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/singularity-calm.ogg',
        '/assets/runtime/audio/third-party/singularity/oga-2023-06-23/singularity-calm.mp3',
      ],
      instances: 1,
    }]);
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
