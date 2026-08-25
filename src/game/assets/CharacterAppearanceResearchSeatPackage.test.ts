import { describe, expect, it } from 'vitest';
import acceptedManifestRaw from '../../../public/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.research-seat-clips.json?raw';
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
import {
  WORKSTATION_ACTOR_SOCKET_NAMES,
  WORKSTATION_STATION_SOCKET_NAMES,
  type WorkstationActorSocketName,
  type WorkstationStationSocketName,
} from './WorkstationAttachment';

describe('CharacterAppearanceResearchSeatPackage', () => {
  it('parses and hash-locks the generated accepted r02 package', async () => {
    const parsed = parseCharacterAppearanceResearchSeatPackage(JSON.parse(acceptedManifestRaw) as unknown);

    expect(parsed.profiles).toHaveLength(10);
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL).toBe('/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.research-seat-clips.json');
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY).toBe('llm.character-appearance-pool::research-seat-clips::r02');
    expect(CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY).toBe('llm.character-appearance-pool::research-seat-runtime::r02');
    await expect(assertTextSha256(
      acceptedManifestRaw,
      CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256,
      'character appearance research-seat r02 manifest',
    )).resolves.toBeUndefined();
  });

  it('accepts only the runtime-approved r02 Bridge Bay semantic attachment contract', () => {
    const parsed = parseCharacterAppearanceResearchSeatPackage(makeManifest());

    expect(parsed.profiles).toHaveLength(10);
    expect(parsed.workstationAuthority).toEqual({
      stableAssetId: 'furniture/research-seat',
      packageRevision: 'bridge-bay-r02p01',
      candidateKey: 'furniture/research-seat.bridge-bay-r02p01',
      sourceBlendSha256: HASH,
    });
    expect(createCharacterAppearanceResearchSeatPreloadPlan(parsed, '1x').images).toHaveLength(160);
    expect(resolveCharacterAppearanceResearchSeatClip(parsed, FIRST_PROFILE_ID, 'o000', '1x')).toMatchObject({
      direction: 'right', workstationForwardWorldDirection: [1, 0],
      frames: expect.arrayContaining([expect.objectContaining({ frameIndex: 0 })]),
    });
    expect(resolveCharacterAppearanceResearchSeatClip(parsed, FIRST_PROFILE_ID, 'o090', '2x')).toMatchObject({
      direction: 'left', workstationForwardWorldDirection: [-1, 0],
    });
    expect(createCharacterAppearanceResearchSeatAnimationConfig(
      resolveCharacterAppearanceResearchSeatClip(parsed, FIRST_PROFILE_ID, 'o000', '1x'), '1x',
    )).toMatchObject({ frameRate: 8, repeat: -1, frames: expect.arrayContaining([expect.objectContaining({ key: expect.stringContaining(FIRST_PROFILE_ID) })]) });
  });

  it('rejects candidate packages and packages without the accepted Bridge Bay authority', () => {
    expect(() => parseCharacterAppearanceResearchSeatPackage(makeManifest({
      status: 'candidate', runtimeAccepted: false,
    }))).toThrow(/runtime-accepted/i);
    expect(() => parseCharacterAppearanceResearchSeatPackage(makeManifest({
      workstationAuthority: {
        stableAssetId: 'furniture/other-seat', packageRevision: 'bridge-bay-r02p01',
        candidateKey: 'furniture/research-seat.bridge-bay-r02p01', sourceBlendSha256: HASH,
      },
    }))).toThrow(/Bridge Bay authority/i);
  });

  it('requires the exact station and actor semantic socket sets', () => {
    const missingStationSocket = makeManifest();
    delete (missingStationSocket.orientations.o000.stationSockets1x as Record<string, unknown>)['seat-surface'];
    expect(() => parseCharacterAppearanceResearchSeatPackage(missingStationSocket)).toThrow(/station 1x sockets.*seat-surface/i);

    const missingActorSocket = makeManifest();
    delete (missingActorSocket.profiles[0]!.clips[0]!.frames[0]!.actorSockets1x as Record<string, unknown>)['pelvis-seat'];
    expect(() => parseCharacterAppearanceResearchSeatPackage(missingActorSocket)).toThrow(/actor frame 1x sockets.*pelvis-seat/i);
  });

  it('binds each representation to its profile, orientation, frame, and unique resolution', () => {
    const duplicatedResolution = makeManifest();
    const rows = duplicatedResolution.profiles[0]!.clips[0]!.frames[0]!.representations;
    rows[1] = { ...rows[0] };
    expect(() => parseCharacterAppearanceResearchSeatPackage(duplicatedResolution)).toThrow(/exactly one 1x and one 2x/);

    const wrongProfileKey = makeManifest();
    wrongProfileKey.profiles[0]!.clips[0]!.frames[0]!.representations[0]!.textureKey = wrongProfileKey.profiles[0]!.clips[0]!.frames[0]!.representations[0]!.textureKey.replace(FIRST_PROFILE_ID, 'wrong-profile');
    expect(() => parseCharacterAppearanceResearchSeatPackage(wrongProfileKey)).toThrow(/Invalid research-seat representation/);
  });

  it('rejects mismatched direction vectors and legacy screen positioning fields', () => {
    const mismatchedDirection = makeManifest();
    mismatchedDirection.orientations.o090.workstationForwardWorldDirection = [1, 0];
    expect(() => parseCharacterAppearanceResearchSeatPackage(mismatchedDirection)).toThrow(/o090.*left/i);

    const legacyOffset = makeManifest() as ReturnType<typeof makeManifest> & { offset1x?: unknown };
    legacyOffset.offset1x = { x: 2, y: 13 };
    expect(() => parseCharacterAppearanceResearchSeatPackage(legacyOffset)).toThrow(/legacy.*offset1x/i);
  });

  it('aligns the actor pelvis to the station seat surface at both resolutions and derives depth from actor-depth', () => {
    const runtimePackage = parseCharacterAppearanceResearchSeatPackage(makeManifest());
    const oneXClip = resolveCharacterAppearanceResearchSeatClip(runtimePackage, FIRST_PROFILE_ID, 'o000', '1x');
    const twoXClip = resolveCharacterAppearanceResearchSeatClip(runtimePackage, FIRST_PROFILE_ID, 'o000', '2x');

    expect(resolveCharacterAppearanceResearchSeatPresentation(oneXClip, { x: 320, y: 180 }, '1x')).toEqual({
      direction: 'right', state: 'work', worldPosition: { x: 322, y: 173 },
      worldDepthAnchor: { x: 325, y: 185 }, nativeDisplayOrigin: [121, 96], displayScale: 1,
    });
    expect(resolveCharacterAppearanceResearchSeatPresentation(twoXClip, { x: 320, y: 180 }, '2x')).toEqual({
      direction: 'right', state: 'work', worldPosition: { x: 322, y: 173 },
      worldDepthAnchor: { x: 325, y: 185 }, nativeDisplayOrigin: [242, 192], displayScale: 0.5,
    });
  });
});

const HASH = 'A'.repeat(64);
const FIRST_PROFILE_ID = CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS[0]!;

function makeManifest(overrides: Record<string, unknown> = {}) {
  const orientations = {
    o000: makeOrientation('o000', 'right', [1, 0]),
    o090: makeOrientation('o090', 'left', [-1, 0]),
  };
  const profiles = CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS.map((profileId, profileIndex) => ({
    profileId,
    clips: [makeClip(profileIndex, 'o000', 'right'), makeClip(profileIndex, 'o090', 'left')],
  }));
  return {
    schemaVersion: 2, packageRevision: 'character-appearance-pool-r02', status: 'runtime-accepted', runtimeAccepted: true,
    state: 'work', semanticName: 'sit-work', actorOnly: true, furnitureMutationAllowed: false,
    workstationAuthority: {
      stableAssetId: 'furniture/research-seat', packageRevision: 'bridge-bay-r02p01',
      candidateKey: 'furniture/research-seat.bridge-bay-r02p01', sourceBlendSha256: HASH,
    },
    orientations, profiles, ...overrides,
  };
}

function makeOrientation(
  orientation: 'o000' | 'o090', direction: 'right' | 'left',
  workstationForwardWorldDirection: [number, number],
) {
  const stationSockets1x = Object.fromEntries(WORKSTATION_STATION_SOCKET_NAMES.map((name, index) => (
    [name, [128 + index, 118 + index]]
  ))) as Record<WorkstationStationSocketName, [number, number]>;
  stationSockets1x['seat-surface'] = [130, 111];
  return { orientation, direction, workstationForwardWorldDirection, stationDisplayOrigin1x: [128, 118] as [number, number], stationSockets1x };
}

function makeClip(profileIndex: number, orientation: 'o000' | 'o090', direction: 'right' | 'left') {
  return {
    orientation, direction,
    frames: Array.from({ length: 8 }, (_, frameIndex) => ({
      frameIndex, actorSockets1x: makeActorSockets(), representations: [
        makeRepresentation(profileIndex, orientation, frameIndex, '1x'),
        makeRepresentation(profileIndex, orientation, frameIndex, '2x'),
      ],
    })),
  };
}

function makeActorSockets() {
  const actorSockets1x = Object.fromEntries(WORKSTATION_ACTOR_SOCKET_NAMES.map((name, index) => (
    [name, [120 + index, 95 + index]]
  ))) as Record<WorkstationActorSocketName, [number, number]>;
  actorSockets1x['pelvis-seat'] = [121, 96];
  actorSockets1x['actor-depth'] = [124, 108];
  return actorSockets1x;
}

function makeRepresentation(
  profileIndex: number, orientation: 'o000' | 'o090', frameIndex: number, resolution: '1x' | '2x',
) {
  const pixelScale = resolution === '1x' ? 1 : 2;
  return {
    resolution, pixelScale,
    textureKey: `llm.visual::character/appearance-pool::character-appearance-pool-r02::${CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS[profileIndex]}::sit-work::${orientation}::${orientation === 'o000' ? 'right' : 'left'}::${String(frameIndex).padStart(2, '0')}::${resolution}`,
    publicUrl: `/assets/runtime/character/appearance-pool/r02/${CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS[profileIndex]}_sit-work-${orientation}-${orientation === 'o000' ? 'right' : 'left'}_${String(frameIndex).padStart(2, '0')}_${resolution}.png`,
    sha256: HASH, dimensions: [256 * pixelScale, 205 * pixelScale],
  };
}
