import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json?raw';
import researchManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json?raw';
import oneXAtlasRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-runtime-atlas-r03_1x.atlas.json?raw';
import twoXAtlasRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-runtime-atlas-r03_2x.atlas.json?raw';
import thumbnailManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-thumbnails-r02.manifest.json?raw';
import thumbnailAtlasRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-thumbnail-atlas-r02.atlas.json?raw';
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
  it('ships its manifest as deterministic compact JSON with one trailing newline', () => {
    expect(manifestRaw.endsWith('\n')).toBe(true);
    expect(manifestRaw.slice(0, -1)).not.toContain('\n');
  });

  it('keeps every shipping r03 JSON free of review-only and machine-local paths', () => {
    const shippingJsonTexts = [
      manifestRaw,
      researchManifestRaw,
      oneXAtlasRaw,
      twoXAtlasRaw,
      thumbnailManifestRaw,
      thumbnailAtlasRaw,
    ];

    expect(manifestRaw).not.toContain('identityReviewRender');
    for (const jsonText of shippingJsonTexts) {
      expect(jsonText).not.toMatch(/[A-Za-z]:[\\/]/);
      expect(jsonText).not.toContain('../LLM_Corpora_Docs');
    }
  });

  it('selects the immutable r03 atlas package', async () => {
    expect(CHARACTER_APPEARANCE_POOL_MANIFEST_URL).toBe('/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json');
    expect(CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY).toBe('llm.character-appearance-pool::manifest::r03');
    expect(CHARACTER_APPEARANCE_POOL_REGISTRY_KEY).toBe('llm.character-appearance-pool::runtime::r03');
    await expect(assertTextSha256(
      manifestRaw,
      CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256,
      'character appearance pool r03 manifest',
    )).resolves.toBeUndefined();
  });

  it('accepts only the runtime-approved thumbnail-governed Bridge Bay revision', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);

    expect(parsed).toMatchObject({
      packageRevision: 'character-appearance-pool-r03',
      identityAuthority: {
        stableAssetId: 'character/appearance-thumbnails',
        packageRevision: 'character-thumbnails-r02',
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
    const candidate = JSON.parse(manifestRaw) as Record<string, unknown>;
    candidate.status = 'candidate';
    candidate.runtimeAccepted = false;
    expect(() => parseCharacterAppearancePoolPackage(candidate)).toThrow(/runtime-accepted/);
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
    wrongIdentity.profiles[0]!.frames[0]!.representations[0]!.frameName = 'wrong-profile/sit-work/back/00';
    expect(() => parseCharacterAppearancePoolPackage(wrongIdentity)).toThrow(/Invalid r03 appearance atlas representation/);
  });

  it('parses one founder and ten researcher appearances with the requested gender count', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    expect(parsed.profiles).toHaveLength(11);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance')).toHaveLength(10);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'female')).toHaveLength(3);
    expect(parsed.profiles.filter((profile) => profile.role === 'researcher-appearance' && profile.gender === 'male')).toHaveLength(7);
  });

  it('resolves semantic frames while issuing one shared atlas request per resolution', () => {
    const parsed = parseCharacterAppearancePoolPackage(manifest);
    const clip = resolveCharacterAppearanceSitWorkClip(parsed, 'founder-kang-dohyeon', 'back', '1x');
    const plan = createCharacterAppearancePoolPreloadPlan(parsed, '2x');
    expect(clip.frames).toHaveLength(8);
    expect(clip.frames.every((frame) => frame.key === parsed.atlases[0]!.textureKey)).toBe(true);
    expect(clip.frames.map((frame) => frame.frame)).toEqual(Array.from(
      { length: 8 },
      (_, index) => `founder-kang-dohyeon/sit-work/back/${String(index).padStart(2, '0')}`,
    ));
    expect(plan.atlases).toHaveLength(1);
    expect(plan.atlases[0]!.imageUrl).toMatch(/\.webp$/);
    expect(plan.frames).toHaveLength(88);
    expect(new Set(plan.frames.map((frame) => frame.key))).toEqual(new Set([plan.atlases[0]!.key]));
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

    expect(plan.atlases).toHaveLength(1);
    expect(plan.frames).toHaveLength(8);
    expect(new Set(plan.frames.map((frame) => frame.profileId))).toEqual(
      new Set(parsed.profiles.filter((profile) => profile.role === 'founder').map((profile) => profile.id)),
    );
  });
});
