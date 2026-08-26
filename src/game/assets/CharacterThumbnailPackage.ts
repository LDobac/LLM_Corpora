export const CHARACTER_THUMBNAIL_MANIFEST_URL = '/assets/runtime/character/appearance-pool/r03/character-thumbnails-r02.manifest.json';
export const CHARACTER_THUMBNAIL_MANIFEST_CACHE_KEY = 'llm.character-thumbnails::manifest::r02';
export const CHARACTER_THUMBNAIL_MANIFEST_SHA256 = 'AD6FDCCA99CABAC1C4B5CB1C740E2C0A0F281267C2EE570DF2034D5F576A5547';
export const CHARACTER_THUMBNAIL_PACKAGE_REGISTRY_KEY = 'llm.character-thumbnails::runtime::r02';

export interface CharacterThumbnailAtlas {
  readonly textureKey: string;
  readonly imageUrl: string;
  readonly imageSha256: string;
  readonly atlasUrl: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [1044, 784];
}

export interface CharacterThumbnailAtlasPreload extends CharacterThumbnailAtlas {
  readonly key: string;
  readonly imageBinaryKey: string;
  readonly atlasTextKey: string;
}

export interface CharacterThumbnail {
  readonly profileId: string;
  readonly displayName: string;
  readonly role: 'founder' | 'researcher-appearance';
  readonly textureKey: string;
  readonly frameName: string;
  readonly sourceImageSha256: string;
  readonly dimensions: readonly [256, 256];
}

export interface CharacterThumbnailPackage {
  readonly packageRevision: 'character-thumbnails-r02';
  readonly atlas: CharacterThumbnailAtlas;
  readonly thumbnails: readonly CharacterThumbnail[];
}

export interface CharacterThumbnailPreloadPlan {
  readonly atlases: readonly [CharacterThumbnailAtlasPreload];
}

const SHA256 = /^[A-F0-9]{64}$/;
const ATLAS_TEXTURE_KEY = 'llm.character-thumbnail::character-thumbnail-atlas-r02';
const ATLAS_BASE_URL = '/assets/runtime/character/appearance-pool/r03/character-thumbnail-atlas-r02';

export function parseCharacterThumbnailPackage(value: unknown): CharacterThumbnailPackage {
  const root = record(value, 'character thumbnail manifest');
  if (root.schemaVersion !== '2.0.0'
    || root.recordType !== 'character-thumbnail-runtime-atlas-package'
    || root.packageRevision !== 'character-thumbnails-r02'
    || root.sourcePackageRevision !== 'character-thumbnails-r01'
    || root.status !== 'runtime-ready'
    || root.runtimeAccepted !== true
    || root.stableAssetId !== 'character/appearance-thumbnails'
    || root.sourceAppearancePackageRevision !== 'character-appearance-pool-r01'
    || root.runtimeAppearancePackageRevision !== 'character-appearance-pool-r03'
    || root.framing !== 'front-head-and-shoulders'
    || root.background !== 'warm-cream'
    || root.resampling !== 'Pillow-LANCZOS-256x256') {
    throw new Error('Unsupported character thumbnail r02 atlas package contract.');
  }
  const atlas = parseAtlas(root.atlas);
  if (!Array.isArray(root.thumbnails) || root.thumbnails.length !== 11) {
    throw new Error('Character thumbnail package must contain eleven atlas frames.');
  }
  const thumbnails = root.thumbnails.map((thumbnail, index) => parseThumbnail(thumbnail, index, atlas));
  if (new Set(thumbnails.map((thumbnail) => thumbnail.profileId)).size !== thumbnails.length) {
    throw new Error('Character thumbnail profile IDs must be unique.');
  }
  if (new Set(thumbnails.map((thumbnail) => thumbnail.frameName)).size !== thumbnails.length) {
    throw new Error('Character thumbnail atlas frame names must be unique.');
  }
  if (thumbnails.filter((thumbnail) => thumbnail.role === 'founder').length !== 1
    || thumbnails.filter((thumbnail) => thumbnail.role === 'researcher-appearance').length !== 10) {
    throw new Error('Character thumbnails must contain one founder and ten researcher appearances.');
  }
  return { packageRevision: 'character-thumbnails-r02', atlas, thumbnails };
}

export function createCharacterThumbnailPreloadPlan(
  runtimePackage: CharacterThumbnailPackage,
): CharacterThumbnailPreloadPlan {
  const atlas = runtimePackage.atlas;
  return {
    atlases: [{
      ...atlas,
      key: atlas.textureKey,
      imageBinaryKey: `${atlas.textureKey}::image-bytes`,
      atlasTextKey: `${atlas.textureKey}::atlas-json`,
    }],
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

function parseAtlas(value: unknown): CharacterThumbnailAtlas {
  const atlas = record(value, 'character thumbnail atlas');
  if (atlas.resolution !== '1x'
    || atlas.pixelScale !== 1
    || atlas.textureKey !== ATLAS_TEXTURE_KEY
    || atlas.imageUrl !== `${ATLAS_BASE_URL}.webp`
    || typeof atlas.imageSha256 !== 'string'
    || !SHA256.test(atlas.imageSha256)
    || atlas.atlasUrl !== `${ATLAS_BASE_URL}.atlas.json`
    || typeof atlas.atlasSha256 !== 'string'
    || !SHA256.test(atlas.atlasSha256)
    || !Array.isArray(atlas.dimensions)
    || atlas.dimensions.length !== 2
    || atlas.dimensions[0] !== 1044
    || atlas.dimensions[1] !== 784
    || atlas.format !== 'phaser-json-hash'
    || atlas.imageFormat !== 'webp'
    || atlas.alphaTrimmed !== true
    || atlas.edgeExtrusionPixels !== 1
    || atlas.paddingPixels !== 2
    || !Array.isArray(atlas.frameDimensions)
    || atlas.frameDimensions[0] !== 256
    || atlas.frameDimensions[1] !== 256) {
    throw new Error('Invalid immutable character thumbnail r02 WebP atlas.');
  }
  return {
    textureKey: ATLAS_TEXTURE_KEY,
    imageUrl: `${ATLAS_BASE_URL}.webp`,
    imageSha256: atlas.imageSha256,
    atlasUrl: `${ATLAS_BASE_URL}.atlas.json`,
    atlasSha256: atlas.atlasSha256,
    dimensions: [1044, 784],
  };
}

function parseThumbnail(value: unknown, index: number, atlas: CharacterThumbnailAtlas): CharacterThumbnail {
  const thumbnail = record(value, `thumbnails[${index}]`);
  if (typeof thumbnail.profileId !== 'string' || thumbnail.profileId.trim() === '') {
    throw new Error(`Invalid thumbnails[${index}].profileId.`);
  }
  if (typeof thumbnail.displayName !== 'string' || thumbnail.displayName.trim() === '') {
    throw new Error(`Invalid thumbnails[${index}].displayName.`);
  }
  if (thumbnail.role !== 'founder' && thumbnail.role !== 'researcher-appearance') {
    throw new Error(`Invalid thumbnails[${index}].role.`);
  }
  if (thumbnail.textureKey !== atlas.textureKey) throw new Error(`Invalid thumbnails[${index}].textureKey.`);
  if (thumbnail.frameName !== `profile/${thumbnail.profileId}`) {
    throw new Error(`Invalid thumbnails[${index}].frameName.`);
  }
  if (typeof thumbnail.sourceImageSha256 !== 'string' || !SHA256.test(thumbnail.sourceImageSha256)) {
    throw new Error(`Invalid thumbnails[${index}].sourceImageSha256.`);
  }
  if (!Array.isArray(thumbnail.dimensions)
    || thumbnail.dimensions.length !== 2
    || thumbnail.dimensions[0] !== 256
    || thumbnail.dimensions[1] !== 256) {
    throw new Error(`Invalid thumbnails[${index}].dimensions.`);
  }
  return {
    profileId: thumbnail.profileId,
    displayName: thumbnail.displayName,
    role: thumbnail.role,
    textureKey: thumbnail.textureKey,
    frameName: thumbnail.frameName,
    sourceImageSha256: thumbnail.sourceImageSha256,
    dimensions: [256, 256],
  };
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}
