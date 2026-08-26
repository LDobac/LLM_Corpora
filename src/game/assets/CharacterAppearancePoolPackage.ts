import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  WORKSTATION_ACTOR_SOCKET_NAMES,
  type WorkstationActorSocketName,
  type WorkstationPoint1x,
} from './WorkstationAttachment';

export const CHARACTER_APPEARANCE_POOL_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.manifest.json';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY = 'llm.character-appearance-pool::manifest::r03';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256 = '7E725AE05DF45F2F1FA9502E494C8ABF81E0338A07A40104AD8A598DF5073829';
export const CHARACTER_APPEARANCE_POOL_REGISTRY_KEY = 'llm.character-appearance-pool::runtime::r03';

export type CharacterAppearanceDirection = 'back' | 'right' | 'left';

export interface CharacterAppearanceRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly frameName: string;
  readonly dimensions: readonly [number, number];
}

export interface CharacterRuntimeAtlas {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly imageUrl: string;
  readonly imageSha256: string;
  readonly atlasUrl: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
}

export interface CharacterRuntimeAtlasPreload extends CharacterRuntimeAtlas {
  readonly key: string;
  readonly imageBinaryKey: string;
  readonly atlasTextKey: string;
}

export interface CharacterAppearanceFrame {
  readonly frameIndex: number;
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
  readonly representations: readonly CharacterAppearanceRepresentation[];
}

export interface CharacterAppearanceProfile {
  readonly id: string;
  readonly displayName: string;
  readonly role: 'founder' | 'researcher-appearance';
  readonly gender: 'female' | 'male';
  readonly direction: 'back';
  readonly frames: readonly CharacterAppearanceFrame[];
}

export const CHARACTER_APPEARANCE_PROFILE_CONTRACT = Object.freeze([
  { id: 'founder-kang-dohyeon', displayName: '강도현', role: 'founder', gender: 'male' },
  { id: 'researcher-seo-yuna', displayName: '서윤아', role: 'researcher-appearance', gender: 'female' },
  { id: 'researcher-han-jimin', displayName: '한지민', role: 'researcher-appearance', gender: 'female' },
  { id: 'researcher-oh-minseo', displayName: '오민서', role: 'researcher-appearance', gender: 'female' },
  { id: 'researcher-kim-taeo', displayName: '김태오', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-park-junho', displayName: '박준호', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-lee-doyun', displayName: '이도윤', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-choi-hyunwoo', displayName: '최현우', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-kang-minjae', displayName: '강민재', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-lim-sion', displayName: '임시온', role: 'researcher-appearance', gender: 'male' },
  { id: 'researcher-bae-jihun', displayName: '배지훈', role: 'researcher-appearance', gender: 'male' },
] as const satisfies readonly Pick<CharacterAppearanceProfile, 'id' | 'displayName' | 'role' | 'gender'>[]);

export const CHARACTER_RESEARCHER_APPEARANCE_PROFILE_IDS = Object.freeze(
  CHARACTER_APPEARANCE_PROFILE_CONTRACT
    .filter(({ role }) => role === 'researcher-appearance')
    .map(({ id }) => id),
);

export interface CharacterAppearancePoolPackage {
  readonly packageRevision: 'character-appearance-pool-r03';
  readonly identityAuthority: {
    readonly stableAssetId: 'character/appearance-thumbnails';
    readonly packageRevision: 'character-thumbnails-r02';
    readonly sourceFormAuthority: 'approved Character C';
    readonly sourceImageSha256: string;
  };
  readonly workstationAuthority: {
    readonly stableAssetId: 'furniture/research-seat';
    readonly packageRevision: 'bridge-bay-r02p01';
    readonly candidateKey: 'furniture/research-seat.bridge-bay-r02p01';
    readonly sourceBlendSha256: string;
  };
  readonly founderWorkstationAuthority: {
    readonly stableAssetId: 'equipment/personal-pc-desk';
    readonly packageRevision: 'personal-pc-desk-r03';
    readonly sourceBlendSha256: string;
    readonly stationSocketSource: 'personal-pc-desk-r03.manifest.json#workstationAttachmentProfile.payload.fixedStationSocketsWorldBU';
  };
  readonly atlases: readonly CharacterRuntimeAtlas[];
  readonly profiles: readonly CharacterAppearanceProfile[];
}

export interface CharacterAppearancePreloadImage extends CharacterAppearanceRepresentation {
  readonly profileId: string;
  readonly frameIndex: number;
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
  readonly key: string;
  readonly frame: string;
  readonly displayScale: 1 | 0.5;
}

export interface CharacterAppearancePreloadPlan {
  readonly atlases: readonly CharacterRuntimeAtlasPreload[];
  readonly frames: readonly CharacterAppearancePreloadImage[];
}

export interface CharacterAppearanceSitWorkPresentation {
  readonly direction: 'back';
  readonly state: 'work';
  readonly worldPosition: { readonly x: number; readonly y: number };
  readonly worldDepthAnchor: { readonly x: number; readonly y: number };
  readonly nativeDisplayOrigin: WorkstationPoint1x;
  readonly displayScale: 1 | 0.5;
}

const SHA256 = /^[A-F0-9]{64}$/;

export function parseCharacterAppearancePoolPackage(value: unknown): CharacterAppearancePoolPackage {
  const root = record(value, 'character appearance manifest');
  if (root.schemaVersion !== 3
    || root.packageRevision !== 'character-appearance-pool-r03'
    || root.sourcePackageRevision !== 'character-appearance-pool-r02'
    || root.status !== 'runtime-accepted'
    || root.runtimeAccepted !== true) {
    throw new Error('Character appearance package must be the runtime-accepted r02 revision.');
  }
  const identityAuthority = parseIdentityAuthority(root.identityAuthority);
  const workstationAuthority = parseWorkstationAuthority(root.workstationAuthority);
  const founderWorkstationAuthority = parseFounderWorkstationAuthority(root.founderWorkstationAuthority);
  const atlases = parseCharacterRuntimeAtlases(root.atlases);
  const clip = record(root.clipContract, 'clipContract');
  if (clip.state !== 'work' || clip.semanticName !== 'sit-work' || clip.frameCount !== 8 || clip.actorOnly !== true || clip.furnitureMutationAllowed !== false) {
    throw new Error('Character appearance package must contain actor-only eight-frame sit-work clips.');
  }
  if (!Array.isArray(root.profiles) || root.profiles.length !== 11) throw new Error('Character appearance package must contain eleven profiles.');
  const profiles = root.profiles.map((value, index) => parseProfile(
    value,
    index,
    CHARACTER_APPEARANCE_PROFILE_CONTRACT[index]!,
    atlases,
  ));
  if (new Set(profiles.map((profile) => profile.id)).size !== 11) throw new Error('Character appearance profile IDs must be unique.');
  const founders = profiles.filter((profile) => profile.role === 'founder');
  const researchers = profiles.filter((profile) => profile.role === 'researcher-appearance');
  if (founders.length !== 1 || researchers.length !== 10) throw new Error('Character appearance roles must contain one founder and ten researchers.');
  if (researchers.filter((profile) => profile.gender === 'female').length !== 3 || researchers.filter((profile) => profile.gender === 'male').length !== 7) {
    throw new Error('Researcher appearance gender pool must contain three female and seven male profiles.');
  }
  return {
    packageRevision: 'character-appearance-pool-r03',
    identityAuthority,
    workstationAuthority,
    founderWorkstationAuthority,
    atlases,
    profiles,
  };
}

export function createCharacterAppearancePoolPreloadPlan(
  runtimePackage: CharacterAppearancePoolPackage,
  resolution: RuntimeAssetResolution,
): CharacterAppearancePreloadPlan {
  const atlas = resolveCharacterRuntimeAtlasPreload(runtimePackage.atlases, resolution);
  return {
    atlases: [atlas],
    frames: runtimePackage.profiles.flatMap((profile) => profile.frames.map((frame) => {
      const representation = frame.representations.find((candidate) => candidate.resolution === resolution);
      if (representation === undefined) throw new Error(`Missing ${resolution} frame for appearance '${profile.id}'.`);
      return {
        ...representation,
        profileId: profile.id,
        frameIndex: frame.frameIndex,
        actorSockets1x: frame.actorSockets1x,
        key: representation.textureKey,
        frame: representation.frameName,
        displayScale: representation.pixelScale === 1 ? 1 : 0.5,
      };
    })),
  };
}

export function createCharacterAppearanceRolePreloadPlan(
  runtimePackage: CharacterAppearancePoolPackage,
  role: CharacterAppearanceProfile['role'],
  resolution: RuntimeAssetResolution,
): CharacterAppearancePreloadPlan {
  return createCharacterAppearancePoolPreloadPlan({
    ...runtimePackage,
    profiles: runtimePackage.profiles.filter((profile) => profile.role === role),
  }, resolution);
}

export function resolveCharacterAppearanceSitWorkClip(
  runtimePackage: CharacterAppearancePoolPackage,
  profileId: string,
  direction: 'back',
  resolution: RuntimeAssetResolution,
): { readonly profile: CharacterAppearanceProfile; readonly direction: 'back'; readonly frames: readonly CharacterAppearancePreloadImage[] } {
  const profile = runtimePackage.profiles.find((candidate) => candidate.id === profileId);
  if (profile === undefined) throw new Error(`Unknown character appearance '${profileId}'.`);
  if (direction !== profile.direction) throw new Error(`Appearance '${profileId}' does not provide direction '${direction}'.`);
  const frames = createCharacterAppearancePoolPreloadPlan({ ...runtimePackage, profiles: [profile] }, resolution).frames;
  return { profile, direction, frames };
}

export function resolveCharacterAppearanceSitWorkPresentation(
  clip: ReturnType<typeof resolveCharacterAppearanceSitWorkClip>,
  station: {
    readonly stationWorldPosition: { readonly x: number; readonly y: number };
    readonly stationDisplayOrigin1x: WorkstationPoint1x;
    readonly stationSeatSurface1x: WorkstationPoint1x;
  },
  resolution: RuntimeAssetResolution,
): CharacterAppearanceSitWorkPresentation {
  const frame = clip.frames[0];
  if (frame === undefined) throw new Error('Character sit-work clip requires at least one frame.');
  const actorPelvis = frame.actorSockets1x['pelvis-seat'];
  const actorDepth = frame.actorSockets1x['actor-depth'];
  const worldPosition = {
    x: station.stationWorldPosition.x + station.stationSeatSurface1x[0] - station.stationDisplayOrigin1x[0],
    y: station.stationWorldPosition.y + station.stationSeatSurface1x[1] - station.stationDisplayOrigin1x[1],
  };
  const pixelScale = resolution === '1x' ? 1 : 2;
  return {
    direction: 'back',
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

function parseProfile(
  value: unknown,
  index: number,
  expected: typeof CHARACTER_APPEARANCE_PROFILE_CONTRACT[number],
  atlases: readonly CharacterRuntimeAtlas[],
): CharacterAppearanceProfile {
  const profile = record(value, `profiles[${index}]`);
  if (profile.id !== expected.id
    || profile.displayName !== expected.displayName
    || profile.role !== expected.role
    || profile.gender !== expected.gender) {
    throw new Error(`profiles[${index}] must match the approved thumbnail/content identity '${expected.id}'.`);
  }
  if (profile.direction !== 'back') throw new Error(`Invalid profiles[${index}].direction.`);
  if (!Array.isArray(profile.frames) || profile.frames.length !== 8) throw new Error(`Invalid profiles[${index}].frames.`);
  const frames = profile.frames.map((frame, frameIndex) => parseFrame(frame, index, frameIndex, expected.id, atlases));
  assertStablePlacementSockets(frames, `profiles[${index}]`);
  return { ...expected, direction: 'back', frames };
}

function parseFrame(
  value: unknown,
  profileIndex: number,
  frameIndex: number,
  profileId: string,
  atlases: readonly CharacterRuntimeAtlas[],
): CharacterAppearanceFrame {
  const frame = record(value, `profiles[${profileIndex}].frames[${frameIndex}]`);
  if (frame.frameIndex !== frameIndex) throw new Error('Character appearance frames must be contiguous.');
  const sockets = record(frame.actorSockets1x, 'actorSockets1x');
  assertExactKeys(sockets, WORKSTATION_ACTOR_SOCKET_NAMES, 'actorSockets1x');
  const actorSockets1x = Object.fromEntries(
    WORKSTATION_ACTOR_SOCKET_NAMES.map((name) => [name, pair(sockets[name], `socket ${name}`)]),
  ) as unknown as Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
  if (!Array.isArray(frame.representations) || frame.representations.length !== 2) throw new Error('Character appearance frame needs 1x and 2x representations.');
  const representations = frame.representations.map((representation) => parseRepresentation(
    representation,
    profileId,
    frameIndex,
    atlases,
  ));
  assertResolutionPair(representations, `profiles[${profileIndex}].frames[${frameIndex}]`);
  return { frameIndex, actorSockets1x, representations };
}

function parseRepresentation(
  value: unknown,
  profileId: string,
  frameIndex: number,
  atlases: readonly CharacterRuntimeAtlas[],
): CharacterAppearanceRepresentation {
  const representation = record(value, 'representation');
  if (representation.resolution !== '1x' && representation.resolution !== '2x') throw new Error('Invalid appearance resolution.');
  const pixelScale = representation.resolution === '1x' ? 1 : 2;
  const frameId = String(frameIndex).padStart(2, '0');
  const atlas = atlases.find((candidate) => candidate.resolution === representation.resolution);
  const expectedFrameName = `${profileId}/sit-work/back/${frameId}`;
  if (atlas === undefined
    || representation.pixelScale !== pixelScale
    || representation.textureKey !== atlas.textureKey
    || representation.frameName !== expectedFrameName) {
    throw new Error('Invalid r03 appearance atlas representation.');
  }
  const dimensions = pair(representation.dimensions, 'dimensions');
  if (dimensions[0] !== 256 * pixelScale || dimensions[1] !== 205 * pixelScale) throw new Error('Invalid appearance dimensions.');
  return {
    resolution: representation.resolution,
    pixelScale,
    textureKey: atlas.textureKey,
    frameName: expectedFrameName,
    dimensions,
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

export function parseCharacterRuntimeAtlases(value: unknown): readonly CharacterRuntimeAtlas[] {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error('Character runtime package must contain exactly one 1x and one 2x atlas.');
  }
  const atlases = value.map((entry, index) => parseCharacterRuntimeAtlas(entry, index));
  const resolutions = atlases.map(({ resolution }) => resolution).sort();
  if (resolutions[0] !== '1x' || resolutions[1] !== '2x') {
    throw new Error('Character runtime atlases must contain exactly one 1x and one 2x representation.');
  }
  return atlases;
}

export function resolveCharacterRuntimeAtlasPreload(
  atlases: readonly CharacterRuntimeAtlas[],
  resolution: RuntimeAssetResolution,
): CharacterRuntimeAtlasPreload {
  const atlas = atlases.find((candidate) => candidate.resolution === resolution);
  if (atlas === undefined) throw new Error(`Missing ${resolution} character runtime atlas.`);
  return {
    ...atlas,
    key: atlas.textureKey,
    imageBinaryKey: `${atlas.textureKey}::image-bytes`,
    atlasTextKey: `${atlas.textureKey}::atlas-json`,
  };
}

function parseCharacterRuntimeAtlas(value: unknown, index: number): CharacterRuntimeAtlas {
  const atlas = record(value, `atlases[${index}]`);
  if (atlas.resolution !== '1x' && atlas.resolution !== '2x') {
    throw new Error(`Invalid atlases[${index}].resolution.`);
  }
  const resolution = atlas.resolution;
  const pixelScale = resolution === '1x' ? 1 : 2;
  const expectedDimensions = resolution === '1x' ? [2044, 468] as const : [4088, 924] as const;
  const expectedTextureKey = `llm.visual::character/appearance-pool::character-runtime-atlas-r03::${resolution}`;
  const expectedBaseUrl = `/assets/runtime/character/appearance-pool/r03/character-runtime-atlas-r03_${resolution}`;
  const dimensions = pair(atlas.dimensions, `atlases[${index}].dimensions`);
  if (atlas.pixelScale !== pixelScale
    || atlas.textureKey !== expectedTextureKey
    || atlas.imageUrl !== `${expectedBaseUrl}.webp`
    || atlas.atlasUrl !== `${expectedBaseUrl}.atlas.json`
    || typeof atlas.imageSha256 !== 'string'
    || !SHA256.test(atlas.imageSha256)
    || typeof atlas.atlasSha256 !== 'string'
    || !SHA256.test(atlas.atlasSha256)
    || dimensions[0] !== expectedDimensions[0]
    || dimensions[1] !== expectedDimensions[1]
    || atlas.format !== 'phaser-json-hash'
    || atlas.alphaTrimmed !== true
    || atlas.edgeExtrusionPixels !== pixelScale
    || atlas.paddingPixels !== 2 * pixelScale) {
    throw new Error(`Invalid immutable r03 character atlas '${resolution}'.`);
  }
  return {
    resolution,
    pixelScale,
    textureKey: expectedTextureKey,
    imageUrl: `${expectedBaseUrl}.webp`,
    imageSha256: atlas.imageSha256,
    atlasUrl: `${expectedBaseUrl}.atlas.json`,
    atlasSha256: atlas.atlasSha256,
    dimensions,
  };
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function parseIdentityAuthority(value: unknown): CharacterAppearancePoolPackage['identityAuthority'] {
  const authority = record(value, 'identityAuthority');
  if (authority.stableAssetId !== 'character/appearance-thumbnails'
    || authority.packageRevision !== 'character-thumbnails-r02'
    || authority.sourceFormAuthority !== 'approved Character C'
    || typeof authority.sourceImageSha256 !== 'string'
    || !SHA256.test(authority.sourceImageSha256)) {
    throw new Error('Character appearance identity must be governed by the approved Character C thumbnail authority.');
  }
  return {
    stableAssetId: 'character/appearance-thumbnails',
    packageRevision: 'character-thumbnails-r02',
    sourceFormAuthority: 'approved Character C',
    sourceImageSha256: authority.sourceImageSha256,
  };
}

function parseWorkstationAuthority(value: unknown): CharacterAppearancePoolPackage['workstationAuthority'] {
  const authority = record(value, 'workstationAuthority');
  if (authority.stableAssetId !== 'furniture/research-seat'
    || authority.packageRevision !== 'bridge-bay-r02p01'
    || authority.candidateKey !== 'furniture/research-seat.bridge-bay-r02p01'
    || typeof authority.sourceBlendSha256 !== 'string'
    || !SHA256.test(authority.sourceBlendSha256)) {
    throw new Error('Character sit-work must use the accepted Bridge Bay r02p01 authority.');
  }
  return {
    stableAssetId: 'furniture/research-seat',
    packageRevision: 'bridge-bay-r02p01',
    candidateKey: 'furniture/research-seat.bridge-bay-r02p01',
    sourceBlendSha256: authority.sourceBlendSha256,
  };
}

function parseFounderWorkstationAuthority(value: unknown): CharacterAppearancePoolPackage['founderWorkstationAuthority'] {
  const authority = record(value, 'founderWorkstationAuthority');
  const stationSocketSource = 'personal-pc-desk-r03.manifest.json#workstationAttachmentProfile.payload.fixedStationSocketsWorldBU';
  if (authority.stableAssetId !== 'equipment/personal-pc-desk'
    || authority.packageRevision !== 'personal-pc-desk-r03'
    || authority.stationSocketSource !== stationSocketSource
    || typeof authority.sourceBlendSha256 !== 'string'
    || !SHA256.test(authority.sourceBlendSha256)) {
    throw new Error('Founder sit-work must use the personal PC r03 semantic station authority.');
  }
  return {
    stableAssetId: 'equipment/personal-pc-desk',
    packageRevision: 'personal-pc-desk-r03',
    sourceBlendSha256: authority.sourceBlendSha256,
    stationSocketSource,
  };
}

function assertExactKeys(
  value: Record<string, unknown>,
  expected: readonly string[],
  label: string,
): void {
  const actual = Object.keys(value).sort();
  const required = [...expected].sort();
  if (actual.length !== required.length || actual.some((key, index) => key !== required[index])) {
    throw new Error(`${label} must contain the exact semantic socket set.`);
  }
}

function assertStablePlacementSockets(
  frames: readonly CharacterAppearanceFrame[],
  label: string,
): void {
  const first = frames[0];
  if (first === undefined) throw new Error(`${label} requires sit-work frames.`);
  for (const frame of frames.slice(1)) {
    for (const socketName of ['pelvis-seat', 'actor-depth'] as const) {
      const expected = first.actorSockets1x[socketName];
      const actual = frame.actorSockets1x[socketName];
      if (expected[0] !== actual[0] || expected[1] !== actual[1]) {
        throw new Error(`${label} ${socketName} must remain stable across sit-work frames.`);
      }
    }
  }
}

function pair(value: unknown, label: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || value.some((entry) => typeof entry !== 'number' || !Number.isFinite(entry))) throw new Error(`${label} must be a finite pair.`);
  return [value[0] as number, value[1] as number];
}
