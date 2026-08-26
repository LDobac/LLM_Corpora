import { describe, expect, it } from 'vitest';
import appearanceManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json?raw';
import acceptedManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json?raw';
import atlasOneXRaw from '../../../public/assets/runtime/character/appearance-pool/r03/character-runtime-atlas-r03_1x.atlas.json?raw';
import {
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL,
  CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY,
  createCharacterAppearanceResearchSeatAnimationConfig,
  createCharacterAppearanceResearchSeatPreloadPlan,
  parseCharacterAppearanceResearchSeatPackage,
  resolveCharacterAppearanceResearchSeatClip,
  resolveCharacterAppearanceResearchSeatPresentation,
} from './CharacterAppearanceResearchSeatPackage';
import { CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS } from './CharacterAppearancePoolPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';

const acceptedManifest = JSON.parse(acceptedManifestRaw) as ManifestFixture;
const FIRST_PROFILE_ID = CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS[0]!;

describe('CharacterAppearanceResearchSeatPackage', () => {
  it('ships the research manifest and shared atlas metadata as compact JSON', () => {
    for (const raw of [appearanceManifestRaw, acceptedManifestRaw, atlasOneXRaw]) {
      expect(raw.endsWith('\n')).toBe(true);
      expect(raw.slice(0, -1)).not.toContain('\n');
    }
  });

  it('parses and hash-locks the immutable r03 atlas package', async () => {
    const parsed = parseCharacterAppearanceResearchSeatPackage(makeManifest());

    expect(parsed.profiles).toHaveLength(10);
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL).toBe('/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json');
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY).toBe('llm.character-appearance-pool::research-seat-clips::r03');
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY).toBe('llm.character-appearance-pool::research-seat-runtime::r03');
    await expect(assertTextSha256(
      acceptedManifestRaw,
      CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256,
      'character appearance research-seat r03 manifest',
    )).resolves.toBeUndefined();
  });

  it('issues one shared atlas request for all 160 selected-resolution frames', () => {
    const parsed = parseCharacterAppearanceResearchSeatPackage(makeManifest());
    const plan = createCharacterAppearanceResearchSeatPreloadPlan(parsed, '1x');
    const clip = resolveCharacterAppearanceResearchSeatClip(parsed, FIRST_PROFILE_ID, 'o000', '1x');
    const animation = createCharacterAppearanceResearchSeatAnimationConfig(clip, '1x');

    expect(plan.atlases).toHaveLength(1);
    expect(plan.atlases[0]!.imageUrl).toMatch(/\.webp$/);
    expect(plan.frames).toHaveLength(160);
    expect(new Set(plan.frames.map((frame) => frame.key))).toEqual(new Set([plan.atlases[0]!.key]));
    expect(clip).toMatchObject({ direction: 'right', workstationForwardWorldDirection: [1, 0] });
    expect(animation).toMatchObject({
      frameRate: 8,
      repeat: -1,
      frames: expect.arrayContaining([expect.objectContaining({
        key: plan.atlases[0]!.key,
        frame: expect.stringContaining(FIRST_PROFILE_ID),
      })]),
    });
  });

  it('aliases byte-identical back and o000 frames while preserving the original canvas', () => {
    const appearance = JSON.parse(appearanceManifestRaw) as ManifestFixture;
    const research = makeManifest();
    const atlas = JSON.parse(atlasOneXRaw) as {
      frames: Record<string, {
        frame: { x: number; y: number; w: number; h: number };
        trimmed: boolean;
        spriteSourceSize: { x: number; y: number; w: number; h: number };
        sourceSize: { w: number; h: number };
      }>;
    };
    const backName = appearance.profiles[1]!.frames[0]!.representations[0]!.frameName;
    const o000Name = research.profiles[0]!.clips[0]!.frames[0]!.representations[0]!.frameName;
    const back = atlas.frames[backName]!;
    const o000 = atlas.frames[o000Name]!;

    expect(back.frame).toEqual(o000.frame);
    expect(back.sourceSize).toEqual({ w: 256, h: 205 });
    expect(back.trimmed).toBe(true);
    expect(back.spriteSourceSize).toMatchObject({ w: back.frame.w, h: back.frame.h });
    expect(back.frame.w).toBeLessThan(256);
    expect(back.frame.h).toBeLessThan(205);
    expect(Object.keys(atlas.frames)).toHaveLength(248);
    expect(new Set(Object.values(atlas.frames).map(({ frame }) => `${frame.x}:${frame.y}:${frame.w}:${frame.h}`)).size).toBe(168);
  });

  it('rejects candidate packages and packages without the accepted Bridge Bay authority', () => {
    expect(() => parseCharacterAppearanceResearchSeatPackage(makeManifest({
      status: 'candidate', runtimeAccepted: false,
    }))).toThrow(/runtime-accepted/i);
    expect(() => parseCharacterAppearanceResearchSeatPackage(makeManifest({
      workstationAuthority: {
        ...acceptedManifest.workstationAuthority,
        stableAssetId: 'furniture/other-seat',
      },
    }))).toThrow(/Bridge Bay authority/i);
  });

  it('requires the exact station and actor semantic socket sets', () => {
    const missingStationSocket = makeManifest();
    delete missingStationSocket.orientations.o000.stationSockets1x['seat-surface'];
    expect(() => parseCharacterAppearanceResearchSeatPackage(missingStationSocket)).toThrow(/station 1x sockets.*seat-surface/i);

    const missingActorSocket = makeManifest();
    delete missingActorSocket.profiles[0]!.clips[0]!.frames[0]!.actorSockets1x['pelvis-seat'];
    expect(() => parseCharacterAppearanceResearchSeatPackage(missingActorSocket)).toThrow(/actor frame 1x sockets.*pelvis-seat/i);
  });

  it('binds each semantic frame to its shared atlas and unique resolution', () => {
    const duplicatedResolution = makeManifest();
    const rows = duplicatedResolution.profiles[0]!.clips[0]!.frames[0]!.representations;
    rows[1] = { ...rows[0]! };
    expect(() => parseCharacterAppearanceResearchSeatPackage(duplicatedResolution)).toThrow(/exactly one 1x and one 2x/);

    const wrongFrame = makeManifest();
    wrongFrame.profiles[0]!.clips[0]!.frames[0]!.representations[0]!.frameName = 'wrong/frame';
    expect(() => parseCharacterAppearanceResearchSeatPackage(wrongFrame)).toThrow(/Invalid research-seat atlas representation/);
  });

  it('rejects mismatched direction vectors and legacy screen positioning fields', () => {
    const mismatchedDirection = makeManifest();
    mismatchedDirection.orientations.o090.workstationForwardWorldDirection = [1, 0];
    expect(() => parseCharacterAppearanceResearchSeatPackage(mismatchedDirection)).toThrow(/o090.*left/i);

    const legacyOffset = makeManifest() as ManifestFixture & { offset1x?: unknown };
    legacyOffset.offset1x = { x: 2, y: 13 };
    expect(() => parseCharacterAppearanceResearchSeatPackage(legacyOffset)).toThrow(/legacy.*offset1x/i);
  });

  it('aligns the actor pelvis to the station seat surface at both resolutions', () => {
    const runtimePackage = parseCharacterAppearanceResearchSeatPackage(makeManifest());
    const oneXClip = resolveCharacterAppearanceResearchSeatClip(runtimePackage, FIRST_PROFILE_ID, 'o000', '1x');
    const twoXClip = resolveCharacterAppearanceResearchSeatClip(runtimePackage, FIRST_PROFILE_ID, 'o000', '2x');
    const station = { x: 320, y: 180 };
    const seat = oneXClip.stationSockets1x['seat-surface'];
    const origin = oneXClip.stationDisplayOrigin1x;
    const pelvis = oneXClip.frames[0]!.actorSockets1x['pelvis-seat'];
    const depth = oneXClip.frames[0]!.actorSockets1x['actor-depth'];
    const expectedWorld = { x: station.x + seat[0] - origin[0], y: station.y + seat[1] - origin[1] };

    expect(resolveCharacterAppearanceResearchSeatPresentation(oneXClip, station, '1x')).toEqual({
      direction: 'right',
      state: 'work',
      worldPosition: expectedWorld,
      worldDepthAnchor: { x: expectedWorld.x + depth[0] - pelvis[0], y: expectedWorld.y + depth[1] - pelvis[1] },
      nativeDisplayOrigin: pelvis,
      displayScale: 1,
    });
    expect(resolveCharacterAppearanceResearchSeatPresentation(twoXClip, station, '2x')).toMatchObject({
      worldPosition: expectedWorld,
      nativeDisplayOrigin: pelvis.map((value) => value * 2),
      displayScale: 0.5,
    });
  });
});

interface ManifestFixture {
  schemaVersion: number;
  packageRevision: string;
  sourcePackageRevision: string;
  status: string;
  runtimeAccepted: boolean;
  workstationAuthority: Record<string, unknown>;
  orientations: Record<'o000' | 'o090', {
    workstationForwardWorldDirection: number[];
    stationSockets1x: Record<string, unknown>;
  }>;
  profiles: Array<{
    frames: Array<{ representations: Array<{ frameName: string }> }>;
    clips: Array<{ frames: Array<{
      actorSockets1x: Record<string, unknown>;
      representations: Array<Record<string, unknown> & { frameName: string }>;
    }> }>;
  }>;
}

function makeManifest(overrides: Record<string, unknown> = {}): ManifestFixture {
  return { ...structuredClone(acceptedManifest), ...overrides } as ManifestFixture;
}
