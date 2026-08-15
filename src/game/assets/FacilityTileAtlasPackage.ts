import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const FACILITY_TILE_ATLAS_MANIFEST_URL = '/assets/runtime/facility-tile-atlas/r01/facility-tile-atlas-r01.manifest.json';
export const FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY = 'llm.facility-tile-atlas::manifest::facility-tile-atlas-r01';
export const FACILITY_TILE_ATLAS_MANIFEST_SHA256 = '59EA3A3A8A7EE3E6E193A5979374C08858DB0C3DBFA8AB97107F841B06D8C39B';
export const FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY = 'facility-tile-atlas-runtime-package';

export const FACILITY_TILE_FRAME_NAMES = [
  'floor-a',
  'floor-b',
  'floor-cable',
  'rear-wall-x',
  'rear-wall-y',
  'rear-corner',
  'front-plinth-x',
  'front-plinth-y',
  'front-corner',
] as const;

export const FACILITY_TILE_VISUAL_KEYS = [
  'home',
  'starter-office',
  'expansion-office',
  'data-center',
  'ocean-facility',
  'space-facility',
] as const;

export type FacilityTileFrameName = typeof FACILITY_TILE_FRAME_NAMES[number];
export type FacilityTileVisualKey = typeof FACILITY_TILE_VISUAL_KEYS[number];

export interface FacilityTileAtlasFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FacilityTileAtlasRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly imageUrl: string;
  readonly atlasUrl: string;
  readonly imageSha256: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
  readonly frames: Readonly<Record<FacilityTileFrameName, FacilityTileAtlasFrame>>;
}

export interface FacilityTileAtlasAsset {
  readonly visualKey: FacilityTileVisualKey;
  readonly stableAssetId: `facility-atlas/${FacilityTileVisualKey}`;
  readonly representations: readonly [FacilityTileAtlasRepresentation, FacilityTileAtlasRepresentation];
}

export interface FacilityTileAtlasPackage {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'facility-tile-atlas-runtime-package';
  readonly packageRevision: 'facility-tile-atlas-r01';
  readonly status: 'first-pass-integrated';
  readonly authoritySha256: string;
  readonly projection: {
    readonly tileBasis1x: readonly [64, 32];
    readonly sourceBasis1x: readonly [readonly [32, -16], readonly [-32, -16]];
    readonly runtimeBasis1x: readonly [readonly [32, 16], readonly [-32, 16]];
    readonly framePixels1x: readonly [160, 160];
    readonly origin1x: readonly [number, number];
    readonly bodyShadowBaked: false;
  };
  readonly atlases: readonly FacilityTileAtlasAsset[];
  readonly atlasesByVisualKey: Readonly<Record<FacilityTileVisualKey, FacilityTileAtlasAsset>>;
}

export interface FacilityTileAtlasPreloadEntry {
  readonly key: string;
  readonly imageUrl: string;
  readonly atlasUrl: string;
  readonly imageBinaryKey: string;
  readonly atlasTextKey: string;
  readonly imageSha256: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
  readonly frames: Readonly<Record<FacilityTileFrameName, FacilityTileAtlasFrame>>;
}

export interface FacilityTileAtlasPreloadPlan {
  readonly atlases: readonly FacilityTileAtlasPreloadEntry[];
}

export interface LoadedFacilityTileAtlasTexture {
  readonly dimensions: readonly [number, number];
  readonly frames: Readonly<Record<string, FacilityTileAtlasFrame | undefined>>;
}

export function parseFacilityTileAtlasPackage(value: unknown): FacilityTileAtlasPackage {
  const root = object(value, 'facility tile atlas manifest');
  exactKeys(root, ['schemaVersion', 'recordType', 'packageRevision', 'status', 'authoritySha256', 'projection', 'atlases'], 'facility tile atlas manifest');
  literal(root.schemaVersion, '1.0.0', 'schemaVersion');
  literal(root.recordType, 'facility-tile-atlas-runtime-package', 'recordType');
  literal(root.packageRevision, 'facility-tile-atlas-r01', 'packageRevision');
  literal(root.status, 'first-pass-integrated', 'status');
  const authoritySha256 = sha256(root.authoritySha256, 'authoritySha256');
  const projection = parseProjection(root.projection);
  if (!Array.isArray(root.atlases)) throw new Error('Facility tile atlases must be an array.');
  const parsed = root.atlases.map((entry, index) => parseAtlas(entry, projection.framePixels1x, `atlases[${index}]`));
  const atlasesByVisualKey = Object.fromEntries(parsed.map((entry) => [entry.visualKey, entry])) as Record<FacilityTileVisualKey, FacilityTileAtlasAsset>;
  if (parsed.length !== FACILITY_TILE_VISUAL_KEYS.length
    || FACILITY_TILE_VISUAL_KEYS.some((visualKey) => atlasesByVisualKey[visualKey] === undefined)) {
    throw new Error(`Facility tile atlas package must contain exactly: ${FACILITY_TILE_VISUAL_KEYS.join(', ')}.`);
  }
  if (new Set(parsed.map((entry) => entry.visualKey)).size !== parsed.length) throw new Error('Facility tile atlas visual keys must be unique.');
  return {
    schemaVersion: '1.0.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r01',
    status: 'first-pass-integrated',
    authoritySha256,
    projection,
    atlases: Object.freeze(parsed),
    atlasesByVisualKey: Object.freeze(atlasesByVisualKey),
  };
}

export function createFacilityTileAtlasPreloadPlan(
  runtimePackage: FacilityTileAtlasPackage,
  resolution: RuntimeAssetResolution,
): FacilityTileAtlasPreloadPlan {
  return {
    atlases: FACILITY_TILE_VISUAL_KEYS.map((visualKey) => {
      const representation = resolveRepresentation(runtimePackage.atlasesByVisualKey[visualKey], resolution);
      return {
        key: representation.textureKey,
        imageUrl: representation.imageUrl,
        atlasUrl: representation.atlasUrl,
        imageBinaryKey: `${representation.textureKey}::integrity-image`,
        atlasTextKey: `${representation.textureKey}::integrity-atlas`,
        imageSha256: representation.imageSha256,
        atlasSha256: representation.atlasSha256,
        dimensions: representation.dimensions,
        frames: representation.frames,
      };
    }),
  };
}

export function assertFacilityTileAtlasTextureContract(
  plan: FacilityTileAtlasPreloadPlan,
  getTexture: (textureKey: string) => LoadedFacilityTileAtlasTexture | undefined,
): void {
  for (const atlas of plan.atlases) {
    const texture = getTexture(atlas.key);
    if (texture === undefined) throw new Error(`Missing loaded facility tile atlas texture '${atlas.key}'.`);
    if (!sameTuple(texture.dimensions, atlas.dimensions)) {
      throw new Error(`${atlas.key} dimensions ${texture.dimensions[0]}x${texture.dimensions[1]} do not match the manifest ${atlas.dimensions[0]}x${atlas.dimensions[1]}.`);
    }
    for (const frameName of FACILITY_TILE_FRAME_NAMES) {
      const actual = texture.frames[frameName];
      if (actual === undefined) throw new Error(`${atlas.key} is missing required '${frameName}' frame.`);
      const expected = atlas.frames[frameName];
      if (actual.x !== expected.x || actual.y !== expected.y || actual.width !== expected.width || actual.height !== expected.height) {
        throw new Error(`${atlas.key} '${frameName}' frame does not match the accepted manifest.`);
      }
    }
  }
}

export function resolveFacilityTileAtlasProjection(
  runtimePackage: FacilityTileAtlasPackage,
  visualKey: string,
  resolution: RuntimeAssetResolution,
) {
  const asset = runtimePackage.atlasesByVisualKey[visualKey as FacilityTileVisualKey];
  if (asset === undefined) throw new Error(`Unknown facility tile atlas '${visualKey}'.`);
  const representation = resolveRepresentation(asset, resolution);
  return {
    asset,
    representation,
    displayScale: 1 / representation.pixelScale,
    nativeDisplayOrigin: [
      runtimePackage.projection.origin1x[0] * representation.pixelScale,
      runtimePackage.projection.origin1x[1] * representation.pixelScale,
    ] as const,
  };
}

function parseProjection(value: unknown): FacilityTileAtlasPackage['projection'] {
  const record = object(value, 'facility tile atlas projection');
  exactKeys(record, ['tileBasis1x', 'sourceBasis1x', 'runtimeBasis1x', 'framePixels1x', 'origin1x', 'bodyShadowBaked'], 'facility tile atlas projection');
  const tileBasis1x = integerTuple(record.tileBasis1x, 'tileBasis1x');
  if (!sameTuple(tileBasis1x, [64, 32])) throw new Error('Facility tile atlas tile basis must be 64x32.');
  const sourceBasis1x = basis(record.sourceBasis1x, 'source basis');
  const runtimeBasis1x = basis(record.runtimeBasis1x, 'runtime basis');
  if (JSON.stringify(sourceBasis1x) !== '[[32,-16],[-32,-16]]') throw new Error('Facility tile atlas source basis is invalid.');
  if (JSON.stringify(runtimeBasis1x) !== '[[32,16],[-32,16]]') throw new Error('Facility tile atlas runtime basis is invalid.');
  const framePixels1x = integerTuple(record.framePixels1x, 'framePixels1x');
  if (!sameTuple(framePixels1x, [160, 160])) throw new Error('Facility tile atlas frames must use the 160x160 1x canvas.');
  const origin1x = point(record.origin1x, 'origin1x');
  if (origin1x[0] < 0 || origin1x[0] > 160 || origin1x[1] < 0 || origin1x[1] > 160) throw new Error('Facility tile atlas origin must lie inside its frame.');
  literal(record.bodyShadowBaked, false, 'bodyShadowBaked');
  return {
    tileBasis1x: [64, 32],
    sourceBasis1x: [[32, -16], [-32, -16]],
    runtimeBasis1x: [[32, 16], [-32, 16]],
    framePixels1x: [160, 160],
    origin1x,
    bodyShadowBaked: false,
  };
}

function parseAtlas(value: unknown, framePixels1x: readonly [number, number], context: string): FacilityTileAtlasAsset {
  const record = object(value, context);
  exactKeys(record, ['visualKey', 'stableAssetId', 'representations'], context);
  if (typeof record.visualKey !== 'string' || !FACILITY_TILE_VISUAL_KEYS.includes(record.visualKey as FacilityTileVisualKey)) throw new Error(`${context} has an unknown visualKey.`);
  const visualKey = record.visualKey as FacilityTileVisualKey;
  literal(record.stableAssetId, `facility-atlas/${visualKey}`, `${context}.stableAssetId`);
  if (!Array.isArray(record.representations) || record.representations.length !== 2) throw new Error(`${context} must provide 1x and 2x representations.`);
  const representations = record.representations.map((entry, index) => parseRepresentation(entry, framePixels1x, `${context}.representations[${index}]`));
  const oneX = representations.find((entry) => entry.resolution === '1x');
  const twoX = representations.find((entry) => entry.resolution === '2x');
  if (oneX === undefined || twoX === undefined) throw new Error(`${context} must provide unique 1x and 2x representations.`);
  for (const frameName of FACILITY_TILE_FRAME_NAMES) {
    const first = oneX.frames[frameName];
    const second = twoX.frames[frameName];
    if (second.x !== first.x * 2 || second.y !== first.y * 2 || second.width !== first.width * 2 || second.height !== first.height * 2) {
      throw new Error(`${context} frame dimensions drift between 1x and 2x for '${frameName}'.`);
    }
  }
  return { visualKey, stableAssetId: `facility-atlas/${visualKey}`, representations: [oneX, twoX] };
}

function parseRepresentation(value: unknown, framePixels1x: readonly [number, number], context: string): FacilityTileAtlasRepresentation {
  const record = object(value, context);
  exactKeys(record, ['resolution', 'pixelScale', 'textureKey', 'imageUrl', 'atlasUrl', 'imageSha256', 'atlasSha256', 'dimensions', 'frames'], context);
  if (record.resolution !== '1x' && record.resolution !== '2x') throw new Error(`${context}.resolution must be 1x or 2x.`);
  const resolution = record.resolution;
  const pixelScale = resolution === '1x' ? 1 : 2;
  literal(record.pixelScale, pixelScale, `${context}.pixelScale`);
  const textureKey = nonEmptyString(record.textureKey, `${context}.textureKey`);
  const imageUrl = publicUrl(record.imageUrl, '.png', `${context}.imageUrl`);
  const atlasUrl = publicUrl(record.atlasUrl, '.atlas.json', `${context}.atlasUrl`);
  const imageSha256 = sha256(record.imageSha256, `${context}.imageSha256`);
  const atlasSha256 = sha256(record.atlasSha256, `${context}.atlasSha256`);
  const dimensions = integerTuple(record.dimensions, `${context}.dimensions`);
  const framesRecord = object(record.frames, `${context}.frames`);
  exactKeys(framesRecord, [...FACILITY_TILE_FRAME_NAMES], `${context}.frames`);
  const frames = Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName) => {
    const frameRecord = object(framesRecord[frameName], `${context}.frames.${frameName}`);
    exactKeys(frameRecord, ['x', 'y', 'width', 'height'], `${context}.frames.${frameName}`);
    const frame = {
      x: nonNegativeInteger(frameRecord.x, `${context}.frames.${frameName}.x`),
      y: nonNegativeInteger(frameRecord.y, `${context}.frames.${frameName}.y`),
      width: positiveInteger(frameRecord.width, `${context}.frames.${frameName}.width`),
      height: positiveInteger(frameRecord.height, `${context}.frames.${frameName}.height`),
    };
    if (frame.width !== framePixels1x[0] * pixelScale || frame.height !== framePixels1x[1] * pixelScale) throw new Error(`${context} frame dimensions must match its pixel scale.`);
    if (frame.x + frame.width > dimensions[0] || frame.y + frame.height > dimensions[1]) throw new Error(`${context} frame '${frameName}' exceeds atlas dimensions.`);
    return [frameName, frame];
  })) as Record<FacilityTileFrameName, FacilityTileAtlasFrame>;
  return { resolution, pixelScale, textureKey, imageUrl, atlasUrl, imageSha256, atlasSha256, dimensions, frames };
}

function resolveRepresentation(asset: FacilityTileAtlasAsset, resolution: RuntimeAssetResolution): FacilityTileAtlasRepresentation {
  const representation = asset.representations.find((candidate) => candidate.resolution === resolution);
  if (representation === undefined) throw new Error(`Missing ${resolution} representation for '${asset.visualKey}'.`);
  return representation;
}

function object(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${context} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], context: string): void {
  const actual = Object.keys(record).sort();
  const wanted = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) throw new Error(`${context} keys must be exactly ${wanted.join(', ')}.`);
}

function literal<T extends string | number | boolean>(value: unknown, expected: T, context: string): asserts value is T {
  if (value !== expected) throw new Error(`${context} must be ${String(expected)}.`);
}

function nonEmptyString(value: unknown, context: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${context} must be a non-empty string.`);
  return value;
}

function publicUrl(value: unknown, suffix: string, context: string): string {
  const url = nonEmptyString(value, context);
  if (!url.startsWith('/assets/runtime/') || !url.endsWith(suffix)) throw new Error(`${context} must be a public runtime ${suffix} URL.`);
  return url;
}

function sha256(value: unknown, context: string): string {
  const digest = nonEmptyString(value, context);
  if (!/^[0-9A-F]{64}$/.test(digest)) throw new Error(`${context} must be an uppercase SHA-256 digest.`);
  return digest;
}

function positiveInteger(value: unknown, context: string): number {
  if (!Number.isInteger(value) || (value as number) <= 0) throw new Error(`${context} must be a positive integer.`);
  return value as number;
}

function nonNegativeInteger(value: unknown, context: string): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw new Error(`${context} must be a non-negative integer.`);
  return value as number;
}

function integerTuple(value: unknown, context: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${context} must be a two-value tuple.`);
  return [positiveInteger(value[0], `${context}[0]`), positiveInteger(value[1], `${context}[1]`)];
}

function point(value: unknown, context: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || value.some((entry) => typeof entry !== 'number' || !Number.isFinite(entry))) throw new Error(`${context} must be a finite point.`);
  return [value[0] as number, value[1] as number];
}

function basis(value: unknown, context: string): readonly [readonly [number, number], readonly [number, number]] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${context} must contain two vectors.`);
  return [signedIntegerTuple(value[0], `${context}[0]`), signedIntegerTuple(value[1], `${context}[1]`)];
}

function signedIntegerTuple(value: unknown, context: string): readonly [number, number] {
  if (!Array.isArray(value) || value.length !== 2 || value.some((entry) => !Number.isInteger(entry))) throw new Error(`${context} must contain two integers.`);
  return [value[0] as number, value[1] as number];
}

function sameTuple(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
