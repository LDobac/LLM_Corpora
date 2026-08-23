import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const CHARACTER_APPEARANCE_POOL_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.manifest.json';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_CACHE_KEY = 'llm.character-appearance-pool::manifest::r01';
export const CHARACTER_APPEARANCE_POOL_MANIFEST_SHA256 = 'C7FFB94488BBFBB102DF1BE2C646A8512BA902222298B62BB59B8A8E08CEC9BD';
export const CHARACTER_APPEARANCE_POOL_REGISTRY_KEY = 'llm.character-appearance-pool::runtime::r01';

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
  readonly actorSockets1x: Readonly<Record<string, readonly [number, number]>>;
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

export interface CharacterAppearancePoolPackage {
  readonly packageRevision: 'character-appearance-pool-r01';
  readonly profiles: readonly CharacterAppearanceProfile[];
}

export interface CharacterAppearancePreloadImage extends CharacterAppearanceRepresentation {
  readonly profileId: string;
  readonly frameIndex: number;
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
  readonly displayScale: 1 | 0.5;
}

const SHA256 = /^[A-F0-9]{64}$/;

export function parseCharacterAppearancePoolPackage(value: unknown): CharacterAppearancePoolPackage {
  const root = record(value, 'character appearance manifest');
  if (root.packageRevision !== 'character-appearance-pool-r01') throw new Error('Unsupported character appearance package revision.');
  const clip = record(root.clipContract, 'clipContract');
  if (clip.state !== 'work' || clip.semanticName !== 'sit-work' || clip.frameCount !== 8 || clip.actorOnly !== true || clip.furnitureMutationAllowed !== false) {
    throw new Error('Character appearance package must contain actor-only eight-frame sit-work clips.');
  }
  if (!Array.isArray(root.profiles) || root.profiles.length !== 11) throw new Error('Character appearance package must contain eleven profiles.');
  const profiles = root.profiles.map((value, index) => parseProfile(value, index));
  if (new Set(profiles.map((profile) => profile.id)).size !== 11) throw new Error('Character appearance profile IDs must be unique.');
  const founders = profiles.filter((profile) => profile.role === 'founder');
  const researchers = profiles.filter((profile) => profile.role === 'researcher-appearance');
  if (founders.length !== 1 || researchers.length !== 10) throw new Error('Character appearance roles must contain one founder and ten researchers.');
  if (researchers.filter((profile) => profile.gender === 'female').length !== 3 || researchers.filter((profile) => profile.gender === 'male').length !== 7) {
    throw new Error('Researcher appearance gender pool must contain three female and seven male profiles.');
  }
  return { packageRevision: 'character-appearance-pool-r01', profiles };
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

function parseProfile(value: unknown, index: number): CharacterAppearanceProfile {
  const profile = record(value, `profiles[${index}]`);
  if (typeof profile.id !== 'string' || profile.id.trim() === '') throw new Error(`Invalid profiles[${index}].id.`);
  if (typeof profile.displayName !== 'string' || profile.displayName.trim() === '') throw new Error(`Invalid profiles[${index}].displayName.`);
  if (profile.role !== 'founder' && profile.role !== 'researcher-appearance') throw new Error(`Invalid profiles[${index}].role.`);
  if (profile.gender !== 'female' && profile.gender !== 'male') throw new Error(`Invalid profiles[${index}].gender.`);
  if (profile.direction !== 'back') throw new Error(`Invalid profiles[${index}].direction.`);
  if (!Array.isArray(profile.frames) || profile.frames.length !== 8) throw new Error(`Invalid profiles[${index}].frames.`);
  const frames = profile.frames.map((frame, frameIndex) => parseFrame(frame, index, frameIndex));
  return { id: profile.id, displayName: profile.displayName, role: profile.role, gender: profile.gender, direction: 'back', frames };
}

function parseFrame(value: unknown, profileIndex: number, frameIndex: number): CharacterAppearanceFrame {
  const frame = record(value, `profiles[${profileIndex}].frames[${frameIndex}]`);
  if (frame.frameIndex !== frameIndex) throw new Error('Character appearance frames must be contiguous.');
  const sockets = record(frame.actorSockets1x, 'actorSockets1x');
  const actorSockets1x = Object.fromEntries(Object.entries(sockets).map(([name, point]) => [name, pair(point, `socket ${name}`)]));
  if (!Array.isArray(frame.representations) || frame.representations.length !== 2) throw new Error('Character appearance frame needs 1x and 2x representations.');
  const representations = frame.representations.map(parseRepresentation);
  return { frameIndex, actorSockets1x, representations };
}

function parseRepresentation(value: unknown): CharacterAppearanceRepresentation {
  const representation = record(value, 'representation');
  if (representation.resolution !== '1x' && representation.resolution !== '2x') throw new Error('Invalid appearance resolution.');
  const pixelScale = representation.resolution === '1x' ? 1 : 2;
  if (representation.pixelScale !== pixelScale || typeof representation.textureKey !== 'string' || typeof representation.publicUrl !== 'string' || typeof representation.sha256 !== 'string' || !SHA256.test(representation.sha256)) throw new Error('Invalid appearance representation.');
  const dimensions = pair(representation.dimensions, 'dimensions');
  if (dimensions[0] !== 256 * pixelScale || dimensions[1] !== 205 * pixelScale) throw new Error('Invalid appearance dimensions.');
  return { resolution: representation.resolution, pixelScale, textureKey: representation.textureKey, publicUrl: representation.publicUrl, sha256: representation.sha256, dimensions };
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function pair(value: unknown, label: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || value.some((entry) => typeof entry !== 'number' || !Number.isFinite(entry))) throw new Error(`${label} must be a finite pair.`);
  return [value[0] as number, value[1] as number];
}
