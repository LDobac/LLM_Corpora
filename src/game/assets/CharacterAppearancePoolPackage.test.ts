import { describe, expect, it } from 'vitest';
import candidateManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.manifest.json?raw';
import manifestRaw from '../../../public/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.manifest.json?raw';
import {
  CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
  CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY,
  CHARACTER_APPEARANCE_POOL_MANIFEST_URL,
  CHARACTER_APPEARANCE_POOL_REGISTRY_KEY,
  createCharacterAppearancePoolPreloadPlan,
  createCharacterAppearanceRolePreloadPlan,
  parseCharacterAppearancePoolPackage,
  resolveCharacterAppearanceSitWorkPresentation,
  resolveCharacterAppearanceSitWorkClip,
} from './CharacterAppearancePoolPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';

const manifest = JSON.parse(manifestRaw) as unknown;

describe('CharacterAppearancePoolPackage', () => {
  it('hash-locks the exact accepted r02 manifest bytes', async () => {
    expect(CHARACTER_APPEARANCE_POOL_MANIFEST_URL).toBe('/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.manifest.json');
    expect(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY).toBe('llm.character-appearance-pool::manifest::r02');
    expect(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY).toBe('llm.character-appearance-pool::runtime::r02');
    await expect(assertTextSha256(
      manifestRaw,
      CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
      'character appearance pool r02 manifest',
    )).resolves.toBeUndefined();
  });

  it('accepts only the runtime-approved thumbnail-governed Bridge Bay revision', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);

    expect(parsed).toMatchObject({
      packageRevision: 'character-appearance-pool-r02',
      identityAuthority: {
        stableAssetId: 'character/appearance-thumbnails',
        packageRevision: 'character-thumbnails-r01',
      },
      workstationAuthority: {
        stableAssetId: 'furniture/research-seat',
        packageRevision: 'bridge-bay-r02p01',
      },
      founderWorkstationAuthority: {
        stableAssetId: 'equipment/personal-pc-desk',
        packageRevision: 'personal-pc-desk-r03',
      },
    });
    expect(() => parseCharacterAppearancePoolPackage(JSON.parse(candidateManifestRaw) as unknown)).toThrow(/runtime-accepted/);
  });

  it('fails closed when the accepted clip omits a semantic body socket', () => {
    const incomplete = JSON.parse(manifestRaw) as {
      profiles: Array<{ frames: Array<{ actorSockets1x: Record<string, unknown> }> }>;
    };
    delete incomplete.profiles[0]!.frames[0]!.actorSockets1x['palm.L'];

    expect(() => parseCharacterAppearancePoolPackage(incomplete)).toThrow(/exact semantic socket set/);
  });

  it('binds every representation to its exact identity, frame, and resolution', () => {
    const duplicatedResolution = JSON.parse(manifestRaw) as {
      profiles: Array<{ frames: Array<{ representations: Array<Record<string, unknown>> }> }>;
    };
    const rows = duplicatedResolution.profiles[0]!.frames[0]!.representations;
    rows[1] = { ...rows[0] };
    expect(() => parseCharacterAppearancePoolPackage(duplicatedResolution)).toThrow(/exactly one 1x and one 2x/);

    const wrongIdentity = JSON.parse(manifestRaw) as typeof duplicatedResolution;
    wrongIdentity.profiles[0]!.frames[0]!.representations[0]!.textureKey = 'llm.visual::character/appearance-pool::character-appearance-pool-r02::wrong-profile::sit-work::back::00::1x';
    expect(() => parseCharacterAppearancePoolPackage(wrongIdentity)).toThrow(/Invalid r02 appearance representation/);
  });

  it('parses one founder and ten researcher appearances with the requested gender count', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    expect(parsed.profiles).toHaveLength(11);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance')).toHaveLength(10);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'female')).toHaveLength(3);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'male')).toHaveLength(7);
  });

  it('resolves the founder back sit-work clip and preloads every profile frame for one resolution', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    const clip = resolveCharacterAppearanceSitWorkClip(parsed, 'founder-kang-dohyeon', 'back', '1x');
    expect(clip.frames).toHaveLength(8);
    expect(clip.frames.every((frame) => frame.url.includes('founder-kang-dohyeon'))).toBe(true);
    expect(createCharacterAppearancePoolPreloadPlan(parsed, '2x').images).toHaveLength(88);
  });

  it('binds the founder pelvis to the personal-PC seat without a screen offset at either resolution', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    const oneX = resolveCharacterAppearanceSitWorkClip(parsed, 'founder-kang-dohyeon', 'back', '1x');
    const twoX = resolveCharacterAppearanceSitWorkClip(parsed, 'founder-kang-dohyeon', 'back', '2x');
    const frame = oneX.frames[0]!;
    const station = {
      stationWorldPosition: { x: 320, y: 180 },
      stationDisplayOrigin1x: [128, 118] as const,
      stationSeatSurface1x: [130, 111] as const,
    };

    expect(resolveCharacterAppearanceSitWorkPresentation(oneX, station, '1x')).toEqual({
      direction: 'back', state: 'work', worldPosition: { x: 322, y: 173 },
      worldDepthAnchor: {
        x: 322 + frame.actorSockets1x['actor-depth'][0] - frame.actorSockets1x['pelvis-seat'][0],
        y: 173 + frame.actorSockets1x['actor-depth'][1] - frame.actorSockets1x['pelvis-seat'][1],
      },
      nativeDisplayOrigin: frame.actorSockets1x['pelvis-seat'], displayScale: 1,
    });
    expect(resolveCharacterAppearanceSitWorkPresentation(twoX, station, '2x')).toMatchObject({
      worldPosition: { x: 322, y: 173 },
      nativeDisplayOrigin: frame.actorSockets1x['pelvis-seat'].map((value) => value * 2),
      displayScale: 0.5,
    });
  });

  it('selects preload images by semantic appearance role instead of a profile id', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);

    const plan = createCharacterAppearanceRolePreloadPlan(parsed, 'founder', '1x');

    expect(plan.images).toHaveLength(8);
    expect(new Set(plan.images.map((image) => image.profileId))).toEqual(
      new Set(parsed.profiles.filter((profile) => profile.role === 'founder').map((profile) => profile.id)),
    );
  });
});
