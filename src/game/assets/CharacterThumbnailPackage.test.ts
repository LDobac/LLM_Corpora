import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-thumbnails-r02.manifest.json?raw';
import atlasRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-thumbnail-atlas-r02.atlas.json?raw';
import appearanceManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json?raw';
import researchSeatManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json?raw';
import {
  CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY,
  CHARACTER_THUMBNAIL_MANIFEST_SHA256,
  CHARACTER_THUMBNAIL_MANIFEST_URL,
  CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY,
  createCharacterThumbnailPreloadPlan,
  parseCharacterThumbnailPackage,
  resolveCharacterThumbnail,
} from './CharacterThumbnailPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';

describe('CharacterThumbnailPackage', () => {
  it('ships the thumbnail and roster JSON documents compactly with one trailing newline', () => {
    for (const raw of [manifestRaw, atlasRaw, appearanceManifestRaw, researchSeatManifestRaw]) {
      expect(raw.endsWith('\n')).toBe(true);
      expect(raw.slice(0, -1)).not.toContain('\n');
    }
  });

  it('parses one founder and ten researcher frames from the r02 WebP atlas', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);

    expect(parsed.thumbnails).toHaveLength(11);
    expect(parsed.thumbnails.filter((thumbnail) => thumbnail.role === 'founder')).toHaveLength(1);
    expect(parsed.thumbnails.filter((thumbnail) => thumbnail.role === 'researcher-appearance')).toHaveLength(10);
    expect(new Set(parsed.thumbnails.map((thumbnail) => thumbnail.profileId)).size).toBe(11);
    expect(new Set(parsed.thumbnails.map((thumbnail) => thumbnail.textureKey)).size).toBe(1);
    expect(new Set(parsed.thumbnails.map((thumbnail) => thumbnail.frameName)).size).toBe(11);
    expect(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY).toBe('llm.character-thumbnails::runtime::r02');
  });

  it('issues one atlas request and resolves a unique 256px frame by profile ID', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const plan = createCharacterThumbnailPreloadPlan(parsed);
    const seoYuna = resolveCharacterThumbnail(parsed, 'researcher-seo-yuna');

    expect(plan.atlases).toHaveLength(1);
    expect(plan.atlases[0]).toMatchObject({
      imageUrl: expect.stringMatching(/\.webp$/),
      atlasUrl: expect.stringMatching(/\.atlas\.json$/),
    });
    expect(seoYuna).toMatchObject({
      profileId: 'researcher-seo-yuna',
      displayName: '서윤아',
      dimensions: [256, 256],
      textureKey: plan.atlases[0]!.key,
      frameName: 'profile/researcher-seo-yuna',
    });
  });

  it('pins eleven fixed atlas frames without exposing the 1254px source canvases', () => {
    const atlas = JSON.parse(atlasRaw) as {
      frames: Record<string, {
        frame: { w: number; h: number };
        trimmed: boolean;
        sourceSize: { w: number; h: number };
      }>;
      meta: { image: string; size: { w: number; h: number } };
    };

    expect(Object.keys(atlas.frames)).toHaveLength(11);
    expect(Object.values(atlas.frames).every(({ frame, trimmed, sourceSize }) => (
      frame.w === 256 && frame.h === 256 && !trimmed && sourceSize.w === 256 && sourceSize.h === 256
    ))).toBe(true);
    expect(atlas.meta).toEqual({
      app: 'tools/runtime-assets/build_character_runtime_atlases.py',
      version: '1.0.0',
      image: 'character-thumbnail-atlas-r02.webp',
      format: 'WEBP',
      size: { w: 1044, h: 784 },
      scale: '1',
    });
  });

  it('fails closed for an unknown appearance profile', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    expect(() => resolveCharacterThumbnail(parsed, 'unknown-profile')).toThrow(/Unknown character thumbnail/);
  });

  it('hash-locks the manifest and matches the r03 appearance roster', async () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const appearanceManifest = JSON.parse(appearanceManifestRaw) as {
      workstationAuthority: unknown;
      profiles: Array<{ id: string; displayName: string; role: string }>;
    };
    const researchSeatManifest = JSON.parse(researchSeatManifestRaw) as {
      workstationAuthority: unknown;
      profiles: Array<{ profileId: string }>;
    };

    expect(CHARACTER_THUMBNAIL_MANIFEST_URL).toBe('/assets/runtime/character/appearance-pool/r03/character-thumbnails-r02.manifest.json');
    expect(CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY).toBe('llm.character-thumbnails::manifest::r02');
    await expect(assertTextSha256(
      manifestRaw,
      CHARACTER_THUMBNAIL_MANIFEST_SHA256,
      'character thumbnail r02 manifest',
    )).resolves.toBeUndefined();
    expect(parsed.thumbnails.map(({ profileId, displayName }) => ({ profileId, displayName }))).toEqual(
      appearanceManifest.profiles.map(({ id, displayName }) => ({ profileId: id, displayName })),
    );
    expect(researchSeatManifest.profiles.map(({ profileId }) => profileId).sort()).toEqual(
      appearanceManifest.profiles
        .filter(({ role }) => role === 'researcher-appearance')
        .map(({ id }) => id)
        .sort(),
    );
    expect(researchSeatManifest.workstationAuthority).toEqual(appearanceManifest.workstationAuthority);
  });
});
