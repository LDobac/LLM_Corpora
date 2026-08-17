import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import type { CharacterAppearanceDirection, CharacterAppearancePreloadImage, CharacterAppearanceRepresentation } from './CharacterAppearancePoolPackage';

export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r01/character-appearance-pool-r01.research-seat-clips.json';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_CACHE_KEY = 'llm.character-appearance-pool::research-seat-clips::r01';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_MANIFEST_SHA256 = '582703607636F9271834AF000F230F6E10DEB3A87A5D0CD0F339BFA628D9D2EF';
export const CHARACTER_APPEARANCE_RESEARCH_SEAT_REGISTRY_KEY = 'llm.character-appearance-pool::research-seat-runtime::r01';

export interface CharacterAppearanceResearchSeatClip {
  readonly orientation: 'o000' | 'o090';
  readonly direction: Extract<CharacterAppearanceDirection, 'right' | 'left'>;
  readonly frames: readonly { readonly frameIndex: number; readonly representations: readonly CharacterAppearanceRepresentation[] }[];
}

export interface CharacterAppearanceResearchSeatPackage {
  readonly profiles: readonly { readonly profileId: string; readonly clips: readonly CharacterAppearanceResearchSeatClip[] }[];
}

export function parseCharacterAppearanceResearchSeatPackage(value: unknown): CharacterAppearanceResearchSeatPackage {
  const root = object(value, 'research-seat appearance clips');
  if (root.schemaVersion !== 1 || root.packageRevision !== 'character-appearance-pool-r01' || root.state !== 'work' || root.semanticName !== 'sit-work' || root.actorOnly !== true || root.furnitureMutationAllowed !== false) throw new Error('Invalid research-seat appearance clip contract.');
  if (!Array.isArray(root.profiles) || root.profiles.length !== 10) throw new Error('Research-seat appearance clips require ten profiles.');
  const profiles = root.profiles.map((value, profileIndex) => {
    const profile = object(value, `profiles[${profileIndex}]`);
    if (typeof profile.profileId !== 'string' || !Array.isArray(profile.clips) || profile.clips.length !== 2) throw new Error('Invalid research-seat appearance profile.');
    const clips = profile.clips.map((value, clipIndex) => parseClip(value, profileIndex, clipIndex));
    if (clips[0]?.orientation !== 'o000' || clips[0].direction !== 'right' || clips[1]?.orientation !== 'o090' || clips[1].direction !== 'left') throw new Error('Research-seat appearance orientations must be o000/right and o090/left.');
    return { profileId: profile.profileId, clips };
  });
  if (new Set(profiles.map(({ profileId }) => profileId)).size !== 10) throw new Error('Research-seat appearance profile IDs must be unique.');
  return { profiles };
}

export function createCharacterAppearanceResearchSeatPreloadPlan(runtimePackage: CharacterAppearanceResearchSeatPackage, resolution: RuntimeAssetResolution): { readonly images: readonly CharacterAppearancePreloadImage[] } {
  return { images: runtimePackage.profiles.flatMap((profile) => profile.clips.flatMap((clip) => clip.frames.map((frame) => {
    const representation = frame.representations.find((candidate) => candidate.resolution === resolution);
    if (representation === undefined) throw new Error(`Missing ${resolution} research-seat frame.`);
    return { ...representation, profileId: profile.profileId, frameIndex: frame.frameIndex, key: representation.textureKey, url: representation.publicUrl, binaryKey: `${representation.textureKey}::bytes`, displayScale: representation.pixelScale === 1 ? 1 : 0.5 };
  })))};
}

export function resolveCharacterAppearanceResearchSeatClip(runtimePackage: CharacterAppearanceResearchSeatPackage, profileId: string, orientation: 'o000' | 'o090', resolution: RuntimeAssetResolution) {
  const profile = runtimePackage.profiles.find((candidate) => candidate.profileId === profileId);
  const clip = profile?.clips.find((candidate) => candidate.orientation === orientation);
  if (profile === undefined || clip === undefined) throw new Error(`Missing ${orientation} sit-work appearance '${profileId}'.`);
  const images = createCharacterAppearanceResearchSeatPreloadPlan({ profiles: [{ profileId, clips: [clip] }] }, resolution).images;
  return { ...clip, profileId, frames: images };
}

export function createCharacterAppearanceResearchSeatAnimationConfig(
  clip: ReturnType<typeof resolveCharacterAppearanceResearchSeatClip>,
  resolution: RuntimeAssetResolution,
) {
  return {
    key: `office-character-appearance::${clip.profileId}::sit-work::${clip.orientation}::${resolution}`,
    frames: clip.frames.map((frame) => ({ key: frame.key })),
    frameRate: 8,
    repeat: -1,
  } as const;
}

function parseClip(value: unknown, profileIndex: number, clipIndex: number): CharacterAppearanceResearchSeatClip {
  const clip = object(value, `profiles[${profileIndex}].clips[${clipIndex}]`);
  if ((clip.orientation !== 'o000' && clip.orientation !== 'o090') || (clip.direction !== 'right' && clip.direction !== 'left') || !Array.isArray(clip.frames) || clip.frames.length !== 8) throw new Error('Invalid research-seat appearance clip.');
  const frames = clip.frames.map((value, frameIndex) => {
    const frame = object(value, 'research-seat frame');
    if (frame.frameIndex !== frameIndex || !Array.isArray(frame.representations) || frame.representations.length !== 2) throw new Error('Invalid research-seat appearance frame.');
    return { frameIndex, representations: frame.representations.map(parseRepresentation) };
  });
  return { orientation: clip.orientation, direction: clip.direction, frames };
}

function parseRepresentation(value: unknown): CharacterAppearanceRepresentation {
  const row = object(value, 'research-seat representation');
  if ((row.resolution !== '1x' && row.resolution !== '2x') || typeof row.textureKey !== 'string' || typeof row.publicUrl !== 'string' || typeof row.sha256 !== 'string' || !/^[A-F0-9]{64}$/.test(row.sha256)) throw new Error('Invalid research-seat representation.');
  const pixelScale = row.resolution === '1x' ? 1 : 2;
  if (row.pixelScale !== pixelScale || !Array.isArray(row.dimensions) || row.dimensions[0] !== 256 * pixelScale || row.dimensions[1] !== 205 * pixelScale) throw new Error('Invalid research-seat representation dimensions.');
  return { resolution: row.resolution, pixelScale, textureKey: row.textureKey, publicUrl: row.publicUrl, sha256: row.sha256, dimensions: [256 * pixelScale, 205 * pixelScale] };
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
