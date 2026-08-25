import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  WORKSTATION_ACTOR_SOCKET_NAMES,
  type WorkstationActorSocketName,
  type WorkstationPoint1x,
} from './WorkstationAttachment';

export const CHARACTER_APPEARANCE_POOL_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r02/character-appearance-pool-r02.manifest.json';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY = 'llm.character-appearance-pool::manifest::r02';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256 = '8889459F6CBCD3DFE05B076DAA1207E6BEA093F0BDA892524E42814B6015D8D6';
export const CHARACTER_APPEARANCE_POOL_REGISTRY_KEY = 'llm.character-appearance-pool::runtime::r02';

export type CharacterAppearanceDirection = 'back' | 'right' | 'left';

export interface CharacterAppearanceRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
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
  readonly packageRevision: 'character-appearance-pool-r02';
  readonly identityAuthority: {
    readonly stableAssetId: 'character/appearance-thumbnails';
    readonly packageRevision: 'character-thumbnails-r01';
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
  readonly profiles: readonly CharacterAppearanceProfile[];
}

export interface CharacterAppearancePreloadImage extends CharacterAppearanceRepresentation {
  readonly profileId: string;
  readonly frameIndex: number;
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
  readonly displayScale: 1 | 0.5;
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
  if (root.schemaVersion !== 2
    || root.packageRevision !== 'character-appearance-pool-r02'
    || root.status !== 'runtime-accepted'
    || root.runtimeAccepted !== true) {
    throw new Error('Character appearance package must be the runtime-accepted r02 revision.');
  }
  const identityAuthority = parseIdentityAuthority(root.identityAuthority);
  const workstationAuthority = parseWorkstationAuthority(root.workstationAuthority);
  const founderWorkstationAuthority = parseFounderWorkstationAuthority(root.founderWorkstationAuthority);
  const clip = record(root.clipContract, 'clipContract');
  if (clip.state !== 'work' || clip.semanticName !== 'sit-work' || clip.frameCount !== 8 || clip.actorOnly !== true || clip.furnitureMutationAllowed !== false) {
    throw new Error('Character appearance package must contain actor-only eight-frame sit-work clips.');
  }
  if (!Array.isArray(root.profiles) || root.profiles.length !== 11) throw new Error('Character appearance package must contain eleven profiles.');
  const profiles = root.profiles.map((value, index) => parseProfile(
    value,
    index,
    CHARACTER_APPEARANCE_PROFILE_CONTRACT[index]!,
  ));
  if (new Set(profiles.map((profile) => profile.id)).size !== 11) throw new Error('Character appearance profile IDs must be unique.');
  const founders = profiles.filter((profile) => profile.role === 'founder');
  const researchers = profiles.filter((profile) => profile.role === 'researcher-appearance');
  if (founders.length !== 1 || researchers.length !== 10) throw new Error('Character appearance roles must contain one founder and ten researchers.');
  if (researchers.filter((profile) => profile.gender === 'female').length !== 3 || researchers.filter((profile) => profile.gender === 'male').length !== 7) {
    throw new Error('Researcher appearance gender pool must contain three female and seven male profiles.');
  }
  return {
    packageRevision: 'character-appearance-pool-r02',
    identityAuthority,
    workstationAuthority,
    founderWorkstationAuthority,
    profiles,
  };
}

export function createCharacterAppearancePoolPreloadPlan(
  runtimePackage: CharacterAppearancePoolPackage,
  resolution: RuntimeAssetResolution,
): { readonly images: readonly CharacterAppearancePreloadImage[] } {
  return {
    images: runtimePackage.profiles.flatMap((profile) => profile.frames.map((frame) => {
      const representation = frame.representations.find((candidate) => candidate.resolution === resolution);
      if (representation === undefined) throw new Error(`Missing ${resolution} frame for appearance '${profile.id}'.`);
      return {
        ...representation,
        profileId: profile.id,
        frameIndex: frame.frameIndex,
        actorSockets1x: frame.actorSockets1x,
        key: representation.textureKey,
        url: representation.publicUrl,
        binaryKey: `${representation.textureKey}::bytes`,
        displayScale: representation.pixelScale === 1 ? 1 : 0.5,
      };
    })),
  };
}

export function createCharacterAppearanceRolePreloadPlan(
  runtimePackage: CharacterAppearancePoolPackage,
  role: CharacterAppearanceProfile['role'],
  resolution: RuntimeAssetResolution,
): { readonly images: readonly CharacterAppearancePreloadImage[] } {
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
  const images = createCharacterAppearancePoolPreloadPlan({ ...runtimePackage, profiles: [profile] }, resolution).images;
  return { profile, direction, frames: images };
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
  const frames = profile.frames.map((frame, frameIndex) => parseFrame(frame, index, frameIndex, expected.id));
  assertStablePlacementSockets(frames, `profiles[${index}]`);
  return { ...expected, direction: 'back', frames };
}

function parseFrame(
  value: unknown,
  profileIndex: number,
  frameIndex: number,
  profileId: string,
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
  ));
  assertResolutionPair(representations, `profiles[${profileIndex}].frames[${frameIndex}]`);
  return { frameIndex, actorSockets1x, representations };
}

function parseRepresentation(
  value: unknown,
  profileId: string,
  frameIndex: number,
): CharacterAppearanceRepresentation {
  const representation = record(value, 'representation');
  if (representation.resolution !== '1x' && representation.resolution !== '2x') throw new Error('Invalid appearance resolution.');
  const pixelScale = representation.resolution === '1x' ? 1 : 2;
  const frameId = String(frameIndex).padStart(2, '0');
  const expectedTextureKey = `llm.visual::character/appearance-pool::character-appearance-pool-r02::${profileId}::sit-work::back::${frameId}::${representation.resolution}`;
  const expectedPublicUrl = `/assets/runtime/character/appearance-pool/r02/${profileId}_sit-work-back_${frameId}_${representation.resolution}.png`;
  if (representation.pixelScale !== pixelScale
    || representation.textureKey !== expectedTextureKey
    || representation.publicUrl !== expectedPublicUrl
    || typeof representation.sha256 !== 'string'
    || !SHA256.test(representation.sha256)) {
    throw new Error('Invalid r02 appearance representation.');
  }
  const dimensions = pair(representation.dimensions, 'dimensions');
  if (dimensions[0] !== 256 * pixelScale || dimensions[1] !== 205 * pixelScale) throw new Error('Invalid appearance dimensions.');
  return { resolution: representation.resolution, pixelScale, textureKey: representation.textureKey, publicUrl: representation.publicUrl, sha256: representation.sha256, dimensions };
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

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function parseIdentityAuthority(value: unknown): CharacterAppearancePoolPackage['identityAuthority'] {
  const authority = record(value, 'identityAuthority');
  if (authority.stableAssetId !== 'character/appearance-thumbnails'
    || authority.packageRevision !== 'character-thumbnails-r01'
    || authority.sourceFormAuthority !== 'approved Character C'
    || typeof authority.sourceImageSha256 !== 'string'
    || !SHA256.test(authority.sourceImageSha256)) {
    throw new Error('Character appearance identity must be governed by the approved Character C thumbnail authority.');
  }
  return {
    stableAssetId: 'character/appearance-thumbnails',
    packageRevision: 'character-thumbnails-r01',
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
