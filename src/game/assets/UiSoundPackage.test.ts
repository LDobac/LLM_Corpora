import { describe, expect, it } from 'vitest';
import licenseText from '../../../public/assets/runtime/audio/third-party/uisfx/v0.4.0/LICENSE-AUDIO?raw';
import runtimeManifestText from '../../../public/assets/runtime/audio/third-party/uisfx/v0.4.0/runtime-manifest-r01.json?raw';
import { sha256Hex } from './RuntimeAssetIntegrity';
import {
  UI_SOUND_PACKAGE,
  createUiSoundPreloadPlan,
  type UiSoundDefinition,
} from './UiSoundPackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('UI sound package tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };

describe('UI sound package', () => {
  it('maps stable game cues while retaining Zen as the primary UI SFX pack', () => {
    expect(UI_SOUND_PACKAGE).toMatchObject({
      library: 'UI SFX',
      version: '0.4.0',
      revision: 'c80bb9f',
      pack: 'zen',
      license: 'CC0-1.0',
    });
    expect(UI_SOUND_PACKAGE.definitions.map(({ cue, semanticCue }) => [cue, semanticCue])).toEqual([
      ['activate', 'press'],
      ['navigate', 'select'],
      ['warning', 'warning'],
      ['fixed-cost-warning', 'warning'],
      ['furniture-delete', 'delete'],
      ['placement-check', 'check'],
      ['save-slot-expand', 'expand'],
      ['research-complete', 'complete'],
      ['model-service-checkout', 'checkout'],
    ]);
    expect(licenseText).toContain('CC0 1.0 Universal Public Domain Dedication');
  });

  it('keeps the shared warning on Zen and gives fixed-cost warnings a louder Minimal cue', () => {
    const sharedWarning = UI_SOUND_PACKAGE.definitions.find(({ cue }) => cue === 'warning');
    const fixedCostWarning = UI_SOUND_PACKAGE.definitions.find(
      ({ cue }) => cue === 'fixed-cost-warning',
    );

    expect(sharedWarning).toMatchObject({
      pack: 'zen',
      key: 'ui-sfx.v0.4.0.zen.warning',
      volume: 0.22,
    });
    expect(sharedWarning?.sources.ogg.url).toContain('/zen/warning.ogg');
    expect(sharedWarning?.sources.mp3.url).toContain('/zen/warning.mp3');

    expect(fixedCostWarning).toMatchObject({
      cue: 'fixed-cost-warning',
      semanticCue: 'warning',
      pack: 'minimal',
      key: 'ui-sfx.v0.4.0.minimal.fixed-cost-warning',
      volume: 0.33,
      cooldownMs: 500,
    });
    expect(fixedCostWarning?.sources.ogg.url).toContain('/minimal/warning.ogg');
    expect(fixedCostWarning?.sources.mp3.url).toContain('/minimal/warning.mp3');
  });

  it('provides unique cache keys with Ogg-first and MP3 fallback sources', () => {
    const plan = createUiSoundPreloadPlan();

    expect(new Set(plan.map(({ key }) => key)).size).toBe(plan.length);
    for (const item of plan) {
      expect(item.urls).toEqual([
        expect.stringMatching(/\.ogg$/),
        expect.stringMatching(/\.mp3$/),
      ]);
      expect(item.instances).toBeGreaterThan(1);
    }
  });

  it('locks selected files and playback metadata to the upstream v0.4.0 manifest', async () => {
    const upstream = JSON.parse(runtimeManifestText) as {
      readonly version: string;
      readonly license: { readonly audio: string };
      readonly upstream: {
        readonly manifestSha256: string;
        readonly libraryAssetCount: number;
      };
      readonly assets: readonly {
        readonly pack: string;
        readonly cue: string;
        readonly loop: boolean;
        readonly defaultVolume: number;
        readonly files: Readonly<Record<'ogg' | 'mp3', { readonly path: string; readonly bytes: number }>>;
      }[];
    };
    expect(upstream.version).toBe(UI_SOUND_PACKAGE.version);
    expect(upstream.license.audio).toBe(UI_SOUND_PACKAGE.license);
    expect(upstream.upstream).toEqual({
      manifestSha256: '92474AED14675BA62383706EB5F15A2AB048DAACEA166E96F0611FA0BF0ED9CA',
      sourceCommit: 'cabc0d00eff37770cb5759d36795c33a53ffbdb2',
      libraryAssetCount: 936,
    });
    expect(upstream.assets.map(({ pack, cue }) => `${pack}/${cue}`).sort()).toEqual(
      [...new Set(UI_SOUND_PACKAGE.definitions.map(({ pack, semanticCue }) => `${pack}/${semanticCue}`))].sort(),
    );

    for (const definition of UI_SOUND_PACKAGE.definitions) {
      const source = upstream.assets.find(
        ({ pack, cue }) => pack === definition.pack && cue === definition.semanticCue,
      );
      expect(source).toBeDefined();
      expect(source).toMatchObject({ loop: false });
      expect(definition.volume).toBe(
        definition.cue === 'fixed-cost-warning'
          ? source!.defaultVolume * 1.5
          : source!.defaultVolume,
      );
      await expectDefinitionFilesToMatch(definition, source!.files);
    }
  });
});

async function expectDefinitionFilesToMatch(
  definition: UiSoundDefinition,
  files: Readonly<Record<'ogg' | 'mp3', { readonly path: string; readonly bytes: number }>>,
): Promise<void> {
  for (const format of ['ogg', 'mp3'] as const) {
    const publicUrl = definition.sources[format].url;
    const bytes = readFileSync(new URL(`../../../public${publicUrl}`, import.meta.url));
    expect(files[format].path).toBe(
      `sounds/${definition.pack}/${definition.semanticCue}.${format}`,
    );
    expect(publicUrl.endsWith(`/${definition.pack}/${definition.semanticCue}.${format}`)).toBe(true);
    expect(bytes.byteLength).toBe(files[format].bytes);
    await expect(sha256Hex(bytes)).resolves.toBe(definition.sources[format].sha256);
  }
}
