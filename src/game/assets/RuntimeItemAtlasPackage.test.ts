import { describe, expect, it } from 'vitest';
import manifestText from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import {
  RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
  RUNTIME_ITEM_ATLAS_MANIFEST_URL,
  createRuntimeItemAtlasPreloadPlan,
  parseRuntimeItemAtlasPackage,
  resolveRuntimeItemAtlasFrame,
} from './RuntimeItemAtlasPackage';

const manifest = JSON.parse(manifestText) as unknown;

describe('shared runtime item atlas package', () => {
  it('exposes a URL-free normalized source-authority overlay', () => {
    expect(RUNTIME_ITEM_ATLAS_MANIFEST_URL).toBe(
      '/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json',
    );
    expect(RUNTIME_ITEM_ATLAS_MANIFEST_SHA256).toBe(
      'BD37B70D524C1F7852F6887613347055886159244A58823CFD801484B33A847C',
    );
    const runtimePackage = parseRuntimeItemAtlasPackage(manifest);
    expect(runtimePackage).toMatchObject({
      packageRevision: 'runtime-item-atlas-r01',
      status: 'runtime-derived-source-authority-overlay',
      optimization: {
        logicalFrameCountPerResolution: 96,
        logicalPadding1x: 2,
        dedupeIdentity: 'exact-trimmed-rgba-and-trim-offset',
      },
    });
    expect(runtimePackage.semanticCatalog.visualProduction).toMatchObject({
      status: 'first-pass-integrated',
      authoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
    });
  });

  it('loads only deduplicated lossless WebP pages for the selected resolution', () => {
    const runtimePackage = parseRuntimeItemAtlasPackage(manifest);
    const oneX = createRuntimeItemAtlasPreloadPlan(runtimePackage, '1x');
    const twoX = createRuntimeItemAtlasPreloadPlan(runtimePackage, '2x');
    expect(oneX.atlases).toHaveLength(1);
    expect(twoX.atlases).toHaveLength(1);
    expect(Object.keys(oneX.atlases[0]!.frames)).toHaveLength(96);
    expect(oneX.atlases[0]).toMatchObject({
      dimensions: [2027, 256],
      paddingPixels: 2,
      imageUrl: expect.stringMatching(/\.webp$/),
    });
    expect(twoX.atlases[0]).toMatchObject({
      dimensions: [2042, 880],
      paddingPixels: 4,
      imageUrl: expect.stringMatching(/\.webp$/),
    });
  });

  it('resolves the exact predecessor source key to a unique texture/frame tuple', () => {
    const runtimePackage = parseRuntimeItemAtlasPackage(manifest);
    const sourceKey = 'llm.asset::furniture/research-seat::bridge-bay-r02p01::o000::1x';
    expect(resolveRuntimeItemAtlasFrame(runtimePackage, sourceKey, '1x')).toMatchObject({
      textureKey: 'llm.runtime::item-atlas::runtime-item-atlas-r01::1x::page-00',
      frameName: sourceKey,
      sourceTextureKey: sourceKey,
      sourceSize: [256, 205],
      displayScale: 1,
    });
    expect(() => resolveRuntimeItemAtlasFrame(runtimePackage, sourceKey, '2x')).toThrow(/missing.*2x/i);
  });

  it('rejects missing frames, detached provenance, and cross-offset aliases', () => {
    const missing = structuredClone(manifest) as any;
    missing.resolutions[0].frames.pop();
    expect(() => parseRuntimeItemAtlasPackage(missing)).toThrow(/96 unique/i);

    const detached = structuredClone(manifest) as any;
    detached.resolutions[0].frames[0].sourceManifestSha256 = 'A'.repeat(64);
    expect(() => parseRuntimeItemAtlasPackage(detached)).toThrow(/detached/i);

    const alias = structuredClone(manifest) as any;
    const first = alias.resolutions[0].frames[0];
    const second = alias.resolutions[0].frames[1];
    second.pageIndex = first.pageIndex;
    second.textureKey = first.textureKey;
    second.frame = { ...first.frame };
    second.spriteSourceSize = { ...first.spriteSourceSize };
    second.sourceSize = [...first.sourceSize];
    second.trimmed = first.trimmed;
    alias.resolutions[0].uniqueTrimmedRectCount -= 1;
    expect(() => parseRuntimeItemAtlasPackage(alias)).toThrow(/aliases.*pixels|trim offsets/i);
  });

  it('contains no plain predecessor runtime URL or base64 authority snapshot', () => {
    const withoutDerivedUrls = manifestText.replaceAll(
      /\/assets\/runtime\/item-atlas\/r01\/[^"]+/g,
      '',
    );
    expect(withoutDerivedUrls).not.toMatch(/\/assets\/runtime\//);
    expect(manifestText).not.toContain('jsonBase64');
    expect(manifestText).not.toMatch(/C:\\\\|C:\/Workspace/);
    expect(manifestText).toContain('LLM_Corpora_Docs/assets/');
    expect(manifestText.endsWith('\n')).toBe(true);
    expect(manifestText.slice(0, -1)).not.toContain('\n');
  });
});
