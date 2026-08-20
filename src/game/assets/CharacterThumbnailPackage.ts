export const CHARACTER_THUMBNAIL_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r01/character-thumbnails-r01.manifest.json';
export const CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY = 'llm.character-thumbnails::manifest::r01';
export const CHARACTER_THUMBNAIL_MANIFEST_SHA256 = '4A2937C4F7A16484FDC81526FC159FA01867B6CFD9A5E595C9BC48FB65BCD73C';
export const CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY = 'llm.character-thumbnails::runtime::r01';

export interface CharacterThumbnail {
  readonly profileId: string;
  readonly displayName: string;
  readonly role: 'founder' | 'researcher-appearance';
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [1254, 1254];
}

export interface CharacterThumbnailPackage {
  readonly packageRevision: 'character-thumbnails-r01';
  readonly thumbnails: readonly CharacterThumbnail[];
}

export interface CharacterThumbnailPreloadImage extends CharacterThumbnail {
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
}

const SHA256 = /^[A-F0-9]{64}$/;

export function parseCharacterThumbnailPackage(value: unknown): CharacterThumbnailPackage {
  const root = record(value, 'character thumbnail manifest');
  if (root.schemaVersion !== '1.0.0'
    || root.recordType !== 'character-thumbnail-runtime-package'
    || root.packageRevision !== 'character-thumbnails-r01'
    || root.status !== 'runtime-ready'
    || root.runtimeAccepted !== true
    || root.stableAssetId !== 'character/appearance-thumbnails'
    || root.sourceAppearancePackageRevision !== 'character-appearance-pool-r01'
    || root.framing !== 'front-head-and-shoulders'
    || root.background !== 'warm-cream') {
    throw new Error('Unsupported character thumbnail package contract.');
  }
  if (!Array.isArray(root.thumbnails) || root.thumbnails.length !== 11) {
    throw new Error('Character thumbnail package must contain eleven images.');
  }
  const thumbnails = root.thumbnails.map(parseThumbnail);
  if (new Set(thumbnails.map((thumbnail) => thumbnail.profileId)).size !== thumbnails.length) {
    throw new Error('Character thumbnail profile IDs must be unique.');
  }
  if (new Set(thumbnails.map((thumbnail) => thumbnail.textureKey)).size !== thumbnails.length) {
    throw new Error('Character thumbnail texture keys must be unique.');
  }
  if (thumbnails.filter((thumbnail) => thumbnail.role === 'founder').length !== 1
    || thumbnails.filter((thumbnail) => thumbnail.role === 'researcher-appearance').length !== 10) {
    throw new Error('Character thumbnails must contain one founder and ten researcher appearances.');
  }
  return { packageRevision: 'character-thumbnails-r01', thumbnails };
}

export function createCharacterThumbnailPreloadPlan(
  runtimePackage: CharacterThumbnailPackage,
): { readonly images: readonly CharacterThumbnailPreloadImage[] } {
  return {
    images: runtimePackage.thumbnails.map((thumbnail) => ({
      ...thumbnail,
      key: thumbnail.textureKey,
      url: thumbnail.publicUrl,
      binaryKey: `${thumbnail.textureKey}::bytes`,
    })),
  };
}

export function resolveCharacterThumbnail(
  runtimePackage: CharacterThumbnailPackage,
  profileId: string,
): CharacterThumbnail {
  const thumbnail = runtimePackage.thumbnails.find((candidate) => candidate.profileId === profileId);
  if (thumbnail === undefined) throw new Error(`Unknown character thumbnail '${profileId}'.`);
  return thumbnail;
}

function parseThumbnail(value: unknown, index: number): CharacterThumbnail {
  const thumbnail = record(value, `thumbnails[${index}]`);
  if (typeof thumbnail.profileId !== 'string' || thumbnail.profileId.trim() === '') throw new Error(`Invalid thumbnails[${index}].profileId.`);
  if (typeof thumbnail.displayName !== 'string' || thumbnail.displayName.trim() === '') throw new Error(`Invalid thumbnails[${index}].displayName.`);
  if (thumbnail.role !== 'founder' && thumbnail.role !== 'researcher-appearance') throw new Error(`Invalid thumbnails[${index}].role.`);
  if (typeof thumbnail.textureKey !== 'string' || thumbnail.textureKey !== `llm.character-thumbnail::${thumbnail.profileId}::r01`) throw new Error(`Invalid thumbnails[${index}].textureKey.`);
  if (typeof thumbnail.publicUrl !== 'string' || !thumbnail.publicUrl.endsWith(`/${thumbnail.profileId}_profile-r01.png`)) throw new Error(`Invalid thumbnails[${index}].publicUrl.`);
  if (typeof thumbnail.sha256 !== 'string' || !SHA256.test(thumbnail.sha256)) throw new Error(`Invalid thumbnails[${index}].sha256.`);
  if (!Array.isArray(thumbnail.dimensions) || thumbnail.dimensions.length !== 2 || thumbnail.dimensions[0] !== 1254 || thumbnail.dimensions[1] !== 1254) throw new Error(`Invalid thumbnails[${index}].dimensions.`);
  return {
    profileId: thumbnail.profileId,
    displayName: thumbnail.displayName,
    role: thumbnail.role,
    textureKey: thumbnail.textureKey,
    publicUrl: thumbnail.publicUrl,
    sha256: thumbnail.sha256,
    dimensions: [1254, 1254],
  };
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
