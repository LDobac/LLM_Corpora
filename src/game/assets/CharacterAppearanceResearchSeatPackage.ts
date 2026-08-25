import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS,
  type CharacterAppearanceDirection,
  type CharacterAppearancePreloadImage,
  type CharacterAppearanceRepresentation,
} from './CharacterAppearancePoolPackage';
import {
  WORKSTATION_ACTOR_SOCKET_NAMES,
  WORKSTATION_STATION_SOCKET_NAMES,
  deriveApprovedCharacterDirection,
  type WorkstationActorSocketName,
  type WorkstationPoint1x,
  type WorkstationStationSocketName,
} from './WorkstationAttachment';

export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.research-seat-clips.json';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY = 'llm.character-appearance-pool::research-seat-clips::r02';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256 = '4A61527575BC8E8D8ACD3EB7C32B4E5F613B2278D85ED775C7AA3D32D9EBA58D';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY = 'llm.character-appearance-pool::research-seat-runtime::r02';

export interface CharacterAppearanceResearchSeatWorkstationAuthority {
  readonly stableAssetId: 'furniture/research-seat';
  readonly packageRevision: 'bridge-bay-r02p01';
  readonly candidateKey: 'furniture/research-seat.bridge-bay-r02p01';
  readonly sourceBlendSha256: string;
}

export interface CharacterAppearanceResearchSeatOrientationAttachment {
  readonly orientation: 'o000' | 'o090';
  readonly direction: Extract<CharacterAppearanceDirection, 'right' | 'left'>;
  readonly workstationForwardWorldDirection: WorkstationPoint1x;
  readonly stationDisplayOrigin1x: WorkstationPoint1x;
  readonly stationSockets1x: Readonly<Record<WorkstationStationSocketName, WorkstationPoint1x>>;
}

export interface CharacterAppearanceResearchSeatFrame {
  readonly frameIndex: number;
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
  readonly representations: readonly CharacterAppearanceRepresentation[];
}

export interface CharacterAppearanceResearchSeatClip {
  readonly orientation: 'o000' | 'o090';
  readonly direction: Extract<CharacterAppearanceDirection, 'right' | 'left'>;
  readonly frames: readonly CharacterAppearanceResearchSeatFrame[];
}

export interface CharacterAppearanceResearchSeatPackage {
  readonly workstationAuthority: CharacterAppearanceResearchSeatWorkstationAuthority;
  readonly orientations: Readonly<Record<'o000' | 'o090', CharacterAppearanceResearchSeatOrientationAttachment>>;
  readonly profiles: readonly { readonly profileId: string; readonly clips: readonly CharacterAppearanceResearchSeatClip[] }[];
}

export interface ResolvedCharacterAppearanceResearchSeatFrame extends CharacterAppearancePreloadImage {
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
}

export interface ResolvedCharacterAppearanceResearchSeatClip extends CharacterAppearanceResearchSeatOrientationAttachment {
  readonly profileId: string;
  readonly frames: readonly ResolvedCharacterAppearanceResearchSeatFrame[];
}

export interface CharacterAppearanceResearchSeatPresentation {
  readonly direction: Extract<CharacterAppearanceDirection, 'right' | 'left'>;
  readonly state: 'work';
  readonly worldPosition: { readonly x: number; readonly y: number };
  readonly worldDepthAnchor: { readonly x: number; readonly y: number };
  readonly nativeDisplayOrigin: WorkstationPoint1x;
  readonly displayScale: 1 | 0.5;
}

export function parseCharacterAppearanceResearchSeatPackage(value: unknown): CharacterAppearanceResearchSeatPackage {
  const root = object(value, 'research-seat appearance clips');
  rejectLegacyPositioningFields(root, 'research-seat appearance clips');
  if (
    root.schemaVersion !== 2
    || root.packageRevision !== 'character-appearance-pool-r02'
    || root.state !== 'work'
    || root.semanticName !== 'sit-work'
    || root.actorOnly !== true
    || root.furnitureMutationAllowed !== false
  ) {
    throw new Error('Invalid r02 research-seat appearance clip contract.');
  }
  if (root.status !== 'runtime-accepted' || root.runtimeAccepted !== true) {
    throw new Error('Research-seat appearance package must be runtime-accepted.');
  }

  const workstationAuthority = parseWorkstationAuthority(root.workstationAuthority);
  const orientations = parseOrientations(root.orientations);
  if (!Array.isArray(root.profiles) || root.profiles.length !== 10) {
    throw new Error('Research-seat appearance clips require ten profiles.');
  }
  const profiles = root.profiles.map((value, profileIndex) => {
    const profile = object(value, `profiles[${profileIndex}]`);
    rejectLegacyPositioningFields(profile, `profiles[${profileIndex}]`);
    const expectedProfileId = CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS[profileIndex]!;
    if (profile.profileId !== expectedProfileId || !Array.isArray(profile.clips) || profile.clips.length !== 2) {
      throw new Error('Invalid research-seat appearance profile.');
    }
    const clips = profile.clips.map((value, clipIndex) => parseClip(
      value,
      profileIndex,
      clipIndex,
      expectedProfileId,
    ));
    if (
      clips[0]?.orientation !== 'o000'
      || clips[0].direction !== 'right'
      || clips[1]?.orientation !== 'o090'
      || clips[1].direction !== 'left'
    ) {
      throw new Error('Research-seat appearance orientations must be o000/right and o090/left.');
    }
    for (const clip of clips) {
      if (clip.direction !== orientations[clip.orientation].direction) {
        throw new Error(`Research-seat ${clip.orientation} clip direction must match its semantic attachment.`);
      }
      assertStablePlacementSockets(clip);
    }
    return { profileId: expectedProfileId, clips };
  });
  if (new Set(profiles.map(({ profileId }) => profileId)).size !== 10) {
    throw new Error('Research-seat appearance profile IDs must be unique.');
  }
  return { workstationAuthority, orientations, profiles };
}

export function createCharacterAppearanceResearchSeatPreloadPlan(
  runtimePackage: Pick<CharacterAppearanceResearchSeatPackage, 'profiles'>,
  resolution: RuntimeAssetResolution,
): { readonly images: readonly ResolvedCharacterAppearanceResearchSeatFrame[] } {
  return {
    images: runtimePackage.profiles.flatMap((profile) => profile.clips.flatMap((clip) => clip.frames.map((frame) => {
      const representation = frame.representations.find((candidate) => candidate.resolution === resolution);
      if (representation === undefined) throw new Error(`Missing ${resolution} research-seat frame.`);
      return {
        ...representation,
        profileId: profile.profileId,
        frameIndex: frame.frameIndex,
        actorSockets1x: frame.actorSockets1x,
        key: representation.textureKey,
        url: representation.publicUrl,
        binaryKey: `${representation.textureKey}::bytes`,
        displayScale: representation.pixelScale === 1 ? 1 : 0.5,
      };
    }))),
  };
}

export function resolveCharacterAppearanceResearchSeatClip(
  runtimePackage: CharacterAppearanceResearchSeatPackage,
  profileId: string,
  orientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
): ResolvedCharacterAppearanceResearchSeatClip {
  const profile = runtimePackage.profiles.find((candidate) => candidate.profileId === profileId);
  const clip = profile?.clips.find((candidate) => candidate.orientation === orientation);
  if (profile === undefined || clip === undefined) throw new Error(`Missing ${orientation} sit-work appearance '${profileId}'.`);
  const frames = createCharacterAppearanceResearchSeatPreloadPlan({ profiles: [{ profileId, clips: [clip] }] }, resolution).images;
  return { ...runtimePackage.orientations[orientation], profileId, frames };
}

export function resolveCharacterAppearanceResearchSeatPresentation(
  clip: ResolvedCharacterAppearanceResearchSeatClip,
  stationWorldPosition: { readonly x: number; readonly y: number },
  resolution: RuntimeAssetResolution,
): CharacterAppearanceResearchSeatPresentation {
  const frame = clip.frames[0];
  if (frame === undefined) throw new Error('Research-seat appearance clip requires at least one frame.');
  const stationSeat = clip.stationSockets1x['seat-surface'];
  const actorPelvis = frame.actorSockets1x['pelvis-seat'];
  const actorDepth = frame.actorSockets1x['actor-depth'];
  const worldPosition = {
    x: stationWorldPosition.x + stationSeat[0] - clip.stationDisplayOrigin1x[0],
    y: stationWorldPosition.y + stationSeat[1] - clip.stationDisplayOrigin1x[1],
  };
  const pixelScale = resolution === '1x' ? 1 : 2;
  return {
    direction: clip.direction,
    state: 'work',
    worldPosition,
    worldDepthAnchor: {
      x: worldPosition.x + actorDepth[0] - actorPelvis[0],
      y: worldPosition.y + actorDepth[1] - actorPelvis[1],
    },
    nativeDisplayOrigin: [actorPelvis[0] * pixelScale, actorPelvis[1] * pixelScale],
    displayScale: pixelScale === 1 ? 1 : 0.5,
  };
}

export function createCharacterAppearanceResearchSeatAnimationConfig(
  clip: ResolvedCharacterAppearanceResearchSeatClip,
  resolution: RuntimeAssetResolution,
) {
  return {
    key: `office-character-appearance::${clip.profileId}::sit-work::${clip.orientation}::${resolution}`,
    frames: clip.frames.map((frame) => ({ key: frame.key })),
    frameRate: 8,
    repeat: -1,
  } as const;
}

function parseWorkstationAuthority(value: unknown): CharacterAppearanceResearchSeatWorkstationAuthority {
  const authority = object(value, 'research-seat workstation authority');
  if (
    authority.stableAssetId !== 'furniture/research-seat'
    || authority.packageRevision !== 'bridge-bay-r02p01'
    || authority.candidateKey !== 'furniture/research-seat.bridge-bay-r02p01'
    || typeof authority.sourceBlendSha256 !== 'string'
    || !/^[A-F0-9]{64}$/.test(authority.sourceBlendSha256)
  ) {
    throw new Error('Research-seat appearance package does not pin the accepted Bridge Bay authority.');
  }
  return {
    stableAssetId: 'furniture/research-seat',
    packageRevision: 'bridge-bay-r02p01',
    candidateKey: 'furniture/research-seat.bridge-bay-r02p01',
    sourceBlendSha256: authority.sourceBlendSha256,
  };
}

function parseOrientations(value: unknown): CharacterAppearanceResearchSeatPackage['orientations'] {
  const record = object(value, 'research-seat orientations');
  const names = Object.keys(record).sort();
  if (names.length !== 2 || names[0] !== 'o000' || names[1] !== 'o090') {
    throw new Error('Research-seat orientations must contain exactly o000 and o090.');
  }
  return {
    o000: parseOrientation(record.o000, 'o000', 'right', [1, 0]),
    o090: parseOrientation(record.o090, 'o090', 'left', [-1, 0]),
  };
}

function parseOrientation(
  value: unknown,
  orientation: 'o000' | 'o090',
  direction: 'right' | 'left',
  forward: WorkstationPoint1x,
): CharacterAppearanceResearchSeatOrientationAttachment {
  const row = object(value, `research-seat ${orientation} attachment`);
  rejectLegacyPositioningFields(row, `research-seat ${orientation} attachment`);
  const actualForward = point1x(row.workstationForwardWorldDirection, `${orientation} workstation forward direction`);
  if (
    row.orientation !== orientation
    || row.direction !== direction
    || actualForward[0] !== forward[0]
    || actualForward[1] !== forward[1]
    || deriveApprovedCharacterDirection(actualForward) !== direction
  ) {
    throw new Error(`Research-seat ${orientation} semantic attachment must face ${direction}.`);
  }
  return {
    orientation,
    direction,
    workstationForwardWorldDirection: actualForward,
    stationDisplayOrigin1x: point1x(row.stationDisplayOrigin1x, `${orientation} station display origin 1x`),
    stationSockets1x: socketRecord(
      row.stationSockets1x,
      WORKSTATION_STATION_SOCKET_NAMES,
      `${orientation} station 1x sockets`,
    ),
  };
}

function parseClip(
  value: unknown,
  profileIndex: number,
  clipIndex: number,
  profileId: string,
): CharacterAppearanceResearchSeatClip {
  const clip = object(value, `profiles[${profileIndex}].clips[${clipIndex}]`);
  rejectLegacyPositioningFields(clip, `profiles[${profileIndex}].clips[${clipIndex}]`);
  if (
    (clip.orientation !== 'o000' && clip.orientation !== 'o090')
    || (clip.direction !== 'right' && clip.direction !== 'left')
    || !Array.isArray(clip.frames)
    || clip.frames.length !== 8
  ) {
    throw new Error('Invalid research-seat appearance clip.');
  }
  const orientation = clip.orientation as 'o000' | 'o090';
  const direction = clip.direction as 'right' | 'left';
  const frames = clip.frames.map((value, frameIndex) => {
    const frame = object(value, `research-seat frame ${frameIndex}`);
    rejectLegacyPositioningFields(frame, `research-seat frame ${frameIndex}`);
    if (frame.frameIndex !== frameIndex || !Array.isArray(frame.representations) || frame.representations.length !== 2) {
      throw new Error('Invalid research-seat appearance frame.');
    }
    return {
      frameIndex,
      actorSockets1x: socketRecord(
        frame.actorSockets1x,
        WORKSTATION_ACTOR_SOCKET_NAMES,
        `actor frame 1x sockets ${frameIndex}`,
      ),
      representations: frame.representations.map((representation) => parseRepresentation(
        representation,
        profileId,
        orientation,
        direction,
        frameIndex,
      )),
    };
  });
  for (const [frameIndex, frame] of frames.entries()) {
    assertResolutionPair(frame.representations, `profiles[${profileIndex}].clips[${clipIndex}].frames[${frameIndex}]`);
  }
  return { orientation, direction, frames };
}

function parseRepresentation(
  value: unknown,
  profileId: string,
  orientation: 'o000' | 'o090',
  direction: 'right' | 'left',
  frameIndex: number,
): CharacterAppearanceRepresentation {
  const row = object(value, 'research-seat representation');
  const frameId = String(frameIndex).padStart(2, '0');
  const expectedTextureKey = `llm.visual::character/appearance-pool::character-appearance-pool-r02::${profileId}::sit-work::${orientation}::${direction}::${frameId}::${row.resolution}`;
  const expectedPublicUrl = `/assets/runtime/character/appearance-pool/r02/${profileId}_sit-work-${orientation}-${direction}_${frameId}_${row.resolution}.png`;
  if (
    (row.resolution !== '1x' && row.resolution !== '2x')
    || row.textureKey !== expectedTextureKey
    || row.publicUrl !== expectedPublicUrl
    || typeof row.sha256 !== 'string'
    || !/^[A-F0-9]{64}$/.test(row.sha256)
  ) {
    throw new Error('Invalid research-seat representation.');
  }
  const pixelScale = row.resolution === '1x' ? 1 : 2;
  if (
    row.pixelScale !== pixelScale
    || !Array.isArray(row.dimensions)
    || row.dimensions[0] !== 256 * pixelScale
    || row.dimensions[1] !== 205 * pixelScale
  ) {
    throw new Error('Invalid research-seat representation dimensions.');
  }
  return {
    resolution: row.resolution,
    pixelScale,
    textureKey: row.textureKey,
    publicUrl: row.publicUrl,
    sha256: row.sha256,
    dimensions: [256 * pixelScale, 205 * pixelScale],
  };
}

function assertResolutionPair(
  representations: readonly CharacterAppearanceRepresentation[],
  label: string,
): void {
  const resolutions = representations.map(({ resolution }) => resolution).sort();
  if (resolutions[0] !== '1x' || resolutions[1] !== '2x') {
    throw new Error(`${label} must contain exactly one 1x and one 2x representation.`);
  }
}

function socketRecord<TName extends string>(
  value: unknown,
  expectedNames: readonly TName[],
  label: string,
): Readonly<Record<TName, WorkstationPoint1x>> {
  const record = object(value, label);
  const actualNames = Object.keys(record).sort();
  const sortedExpected = [...expectedNames].sort();
  if (actualNames.length !== sortedExpected.length || actualNames.some((name, index) => name !== sortedExpected[index])) {
    const missing = sortedExpected.filter((name) => !actualNames.includes(name));
    throw new Error(`${label} must contain the exact named set; missing: ${missing.join(', ') || 'none'}.`);
  }
  return Object.fromEntries(expectedNames.map((name) => [name, point1x(record[name], `${label} '${name}'`)])) as Readonly<Record<TName, WorkstationPoint1x>>;
}

function point1x(value: unknown, label: string): WorkstationPoint1x {
  if (!Array.isArray(value) || value.length !== 2 || value.some((entry) => typeof entry !== 'number' || !Number.isFinite(entry))) {
    throw new Error(`${label} must be a finite 2D point.`);
  }
  return [value[0] as number, value[1] as number];
}

function assertStablePlacementSockets(clip: CharacterAppearanceResearchSeatClip): void {
  const first = clip.frames[0];
  if (first === undefined) throw new Error('Research-seat appearance clip requires frames.');
  for (const frame of clip.frames.slice(1)) {
    for (const socketName of ['pelvis-seat', 'actor-depth'] as const) {
      const expected = first.actorSockets1x[socketName];
      const actual = frame.actorSockets1x[socketName];
      if (expected[0] !== actual[0] || expected[1] !== actual[1]) {
        throw new Error(`Research-seat ${socketName} must remain stable across animation frames.`);
      }
    }
  }
}

function rejectLegacyPositioningFields(value: Record<string, unknown>, label: string): void {
  for (const field of ['offset1x', 'displayOrigin1x', 'frameGroundLineRatio']) {
    if (field in value) throw new Error(`${label} rejects legacy '${field}' positioning.`);
  }
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
