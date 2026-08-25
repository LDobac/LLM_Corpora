import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.manifest.json?raw';
import appearanceManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.manifest.json?raw';
import researchSeatManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.research-seat-clips.json?raw';
import {
  CHARACTER_THUMBNAIL_MANIFEST_SHA256,
  CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY,
  createCharacterThumbnailPreloadPlan,
  parseCharacterThumbnailPackage,
  resolveCharacterThumbnail,
} from './CharacterThumbnailPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';

describe('CharacterThumbnailPackage', () => {
  it('parses one founder and ten researcher profile thumbnails', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);

    expect(parsed.thumbnails).toHaveLength(11);
    expect(parsed.thumbnails.filter((thumbnail) => thumbnail.role === 'founder')).toHaveLength(1);
    expect(parsed.thumbnails.filter((thumbnail) => thumbnail.role === 'researcher-appearance')).toHaveLength(10);
    expect(new Set(parsed.thumbnails.map((thumbnail) => thumbnail.profileId)).size).toBe(11);
    expect(CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY).toBe('llm.character-thumbnails::runtime::r01');
  });

  it('preloads every image with integrity bytes and resolves by appearance profile ID', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const plan = createCharacterThumbnailPreloadPlan(parsed);
    const seoYuna = resolveCharacterThumbnail(parsed, 'researcher-seo-yuna');

    expect(plan.images).toHaveLength(11);
    expect(plan.images.every((image) => image.binaryKey === `${image.key}::bytes`)).toBe(true);
    expect(seoYuna).toMatchObject({
      profileId: 'researcher-seo-yuna',
      displayName: '서윤아',
      dimensions: [1254, 1254],
      textureKey: 'llm.character-thumbnail::researcher-seo-yuna::r01',
    });
  });

  it('fails closed for an unknown appearance profile', () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    expect(() => resolveCharacterThumbnail(parsed, 'unknown-profile')).toThrow(/Unknown character thumbnail/);
  });

  it('hash-locks the manifest and matches the appearance roster', async () => {
    const parsed = parseCharacterThumbnailPackage(JSON.parse(manifestRaw) as unknown);
    const appearanceManifest = JSON.parse(appearanceManifestRaw) as {
      workstationAuthority: unknown;
      profiles: Array<{ id: string; displayName: string; role: string }>;
    };
    const researchSeatManifest = JSON.parse(researchSeatManifestRaw) as {
      workstationAuthority: unknown;
      profiles: Array<{ profileId: string }>;
    };

    await expect(assertTextSha256(
      manifestRaw,
      CHARACTER_THUMBNAIL_MANIFEST_SHA256,
      'character thumbnail manifest',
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
