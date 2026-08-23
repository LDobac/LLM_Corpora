import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY = 'visual-production-package';
export const VISUAL_PRODUCTION_MANIFEST_URL = '/assets/runtime/visual-production/r01/visual-production-r01.manifest.json';
export const VISUAL_PRODUCTION_MANIFEST_CACHE_KEY = 'visual-production::r01::manifest';
export const VISUAL_PRODUCTION_MANIFEST_SHA256 = '8F5077AA365EF9B82A0B3E1F1E39C5A260C0D4D1CA9F7957DD0E37573B154CC6';
export const CANONICAL_VISUAL_AUTHORITY_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';

export const REQUIRED_FACILITY_VISUAL_KEYS = [
  'home',
  'starter-office',
  'expansion-office',
  'data-center',
  'ocean-facility',
  'space-facility',
] as const;

export const REQUIRED_PLACEABLE_VISUAL_KEYS = [
  'basic-rack',
  'expansion-rack',
  'high-density-rack',
  'personal-pc-station',
] as const;

const PRELOADED_PLACEABLE_VISUAL_KEYS = [
  'basic-rack',
  'expansion-rack',
  'high-density-rack',
] as const satisfies readonly (typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number])[];

export const REQUIRED_SERVER_VISUAL_KEYS = [
  'efficient-server',
  'basic-server',
  'compute-server',
  'efficient-server-v2',
  'efficient-server-v3',
  'balanced-server-v2',
  'balanced-server-v3',
  'compute-server-v2',
  'compute-server-v3',
] as const;

export const CHARACTER_ANIMATION_DIRECTIONS = ['front', 'right', 'back', 'left'] as const;
export const CHARACTER_ANIMATION_STATES = ['idle', 'walk', 'sit-idle', 'work'] as const;

export type CharacterAnimationDirection = typeof CHARACTER_ANIMATION_DIRECTIONS[number];
export type CharacterAnimationState = typeof CHARACTER_ANIMATION_STATES[number];
export type PointTuple = readonly [number, number];

export interface VisualProductionRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface FacilityShellManifestEntry {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly footprint: readonly [number, number];
  readonly origin1x: PointTuple;
  readonly representations: readonly VisualProductionRepresentation[];
}

export interface PlaceableShadowManifest {
  readonly enabled: boolean;
  readonly centerPixels1x: PointTuple;
  readonly radiusPixels1x: PointTuple;
  readonly softRadiusPixels1x: number;
  readonly alpha: number;
  readonly color: '#0B1722';
  readonly ringCount: 8;
  readonly bakedIntoBody: false;
}

export interface PlaceableManifestEntry {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly footprint: readonly [number, number];
  readonly orientation: 'o000';
  readonly origin1x: PointTuple;
  readonly hitPolygon1x: readonly PointTuple[];
  readonly depthAnchor1x: PointTuple;
  readonly shadow: PlaceableShadowManifest;
  readonly representations: readonly VisualProductionRepresentation[];
}

export interface ServerAssetManifestEntry {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly representations: readonly VisualProductionRepresentation[];
}

export interface CharacterAnimationManifestEntry {
  readonly direction: CharacterAnimationDirection;
  readonly state: CharacterAnimationState;
  readonly frames: readonly number[];
  readonly fps: 4 | 8;
  readonly repeat: -1;
}

export interface CharacterManifestEntry {
  readonly stableAssetId: string;
  readonly framePixels1x: readonly [number, number];
  readonly columns: number;
  readonly rows: number;
  readonly standingHeight1x: number;
  readonly representations: readonly VisualProductionRepresentation[];
  readonly animations: readonly CharacterAnimationManifestEntry[];
}

export interface VisualProductionManifest {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'visual-production-package';
  readonly packageRevision: 'visual-production-r01';
  readonly status: 'first-pass-integrated';
  readonly authoritySha256: string;
  readonly projection: {
    readonly tileBasis1x: readonly [number, number];
    readonly sourceBasis1x: readonly [PointTuple, PointTuple];
    readonly runtimeBasis1x: readonly [PointTuple, PointTuple];
    readonly characterStandingHeight1x: number;
    readonly bodyShadowBaked: boolean;
  };
  readonly facilityShells: readonly FacilityShellManifestEntry[];
  readonly placeables: readonly PlaceableManifestEntry[];
  readonly serverAssets: readonly ServerAssetManifestEntry[];
  readonly character: CharacterManifestEntry;
}

export interface VisualProductionPackage {
  readonly schemaVersion: '1.0.0';
  readonly packageRevision: 'visual-production-r01';
  readonly status: 'first-pass-integrated';
  readonly authoritySha256: typeof CANONICAL_VISUAL_AUTHORITY_SHA256;
  readonly projection: VisualProductionManifest['projection'];
  readonly facilityShellsByVisualKey: Readonly<Record<string, FacilityShellManifestEntry>>;
  readonly placeablesByVisualKey: Readonly<Record<string, PlaceableManifestEntry>>;
  readonly serverAssetsByVisualKey: Readonly<Record<string, ServerAssetManifestEntry>>;
  readonly character: CharacterManifestEntry;
}

export interface VisualProductionPreloadAsset {
  readonly key: string;
  readonly url: string;
  readonly sha256: string;
  readonly binaryKey: string;
  readonly dimensions: readonly [number, number];
  readonly displayScale: number;
}

export interface VisualProductionPreloadPlan {
  readonly images: readonly VisualProductionPreloadAsset[];
  readonly spriteSheets: readonly (VisualProductionPreloadAsset & {
    readonly frameWidth: number;
    readonly frameHeight: number;
    readonly endFrame: number;
  })[];
}

const EXPECTED_FACILITY_FOOTPRINTS: Readonly<Record<typeof REQUIRED_FACILITY_VISUAL_KEYS[number], readonly [number, number]>> = {
  home: [6, 5],
  'starter-office': [10, 8],
  'expansion-office': [14, 10],
  'data-center': [16, 12],
  'ocean-facility': [20, 14],
  'space-facility': [24, 16],
};

const EXPECTED_PLACEABLE_FOOTPRINTS: Readonly<Record<typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number], readonly [number, number]>> = {
  'basic-rack': [2, 1],
  'expansion-rack': [2, 2],
  'high-density-rack': [2, 2],
  'personal-pc-station': [2, 2],
};

/**
 * Alpha-bounds center X and exclusive bottom Y measured from the immutable,
 * hash-pinned 1x production textures. The manifest does not expose bounds.
 */
export const PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X: Readonly<Record<
  typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number],
  readonly [number, number]
>> = Object.freeze({
  'basic-rack': [128, 158],
  'expansion-rack': [129.5, 156],
  'high-density-rack': [129, 159],
  'personal-pc-station': [126.5, 157],
});

export function resolvePlaceableGroundAttachmentSupport1x(visualKey: string): readonly [number, number] {
  if (!Object.hasOwn(PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X, visualKey)) {
    throw new Error(`Missing ground attachment support for placeable '${visualKey}'.`);
  }
  return PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X[
    visualKey as keyof typeof PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X
  ];
}

const SHA256 = /^[A-F0-9]{64}$/;
const STABLE_ASSET_ID = /^[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+$/;
const TEXTURE_KEY = /^llm\.visual::[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+::visual-production-r01::(?:1x|2x)$/;
const PUBLIC_URL = /^\/assets\/runtime\/visual-production\/r01\/[a-z0-9/_\.-]+\.png$/;

export function parseVisualProductionPackage(value: unknown): VisualProductionPackage {
  const root = object(value, 'visual production manifest');
  exactKeys(root, ['schemaVersion', 'recordType', 'packageRevision', 'status', 'authoritySha256', 'projection', 'facilityShells', 'placeables', 'serverAssets', 'character'], 'visual production manifest');
  literal(root.schemaVersion, '1.0.0', 'schemaVersion');
  literal(root.recordType, 'visual-production-package', 'recordType');
  literal(root.packageRevision, 'visual-production-r01', 'packageRevision');
  literal(root.status, 'first-pass-integrated', 'status');
  literal(root.authoritySha256, CANONICAL_VISUAL_AUTHORITY_SHA256, 'production authoritySha256');
  const projection = parseProjection(root.projection);

  const textureKeys = new Set<string>();
  const publicUrls = new Set<string>();
  const facilityShellsByVisualKey = parseCatalog(
    root.facilityShells,
    REQUIRED_FACILITY_VISUAL_KEYS,
    'facility shell',
    (entry, visualKey) => parseFacilityShell(entry, visualKey, textureKeys, publicUrls),
  );
  const placeablesByVisualKey = parseCatalog(
    root.placeables,
    REQUIRED_PLACEABLE_VISUAL_KEYS,
    'placeable',
    (entry, visualKey) => parsePlaceable(entry, visualKey, textureKeys, publicUrls),
  );
  const serverAssetsByVisualKey = parseCatalog(
    root.serverAssets,
    REQUIRED_SERVER_VISUAL_KEYS,
    'server asset',
    (entry, visualKey) => parseServerAsset(entry, visualKey, textureKeys, publicUrls),
  );
  const character = parseCharacter(root.character, textureKeys, publicUrls);

  return {
    schemaVersion: '1.0.0',
    packageRevision: 'visual-production-r01',
    status: 'first-pass-integrated',
    authoritySha256: CANONICAL_VISUAL_AUTHORITY_SHA256,
    projection,
    facilityShellsByVisualKey,
    placeablesByVisualKey,
    serverAssetsByVisualKey,
    character,
  };
}

export function createVisualProductionPreloadPlan(
  runtimePackage: VisualProductionPackage,
  resolution: RuntimeAssetResolution,
): VisualProductionPreloadPlan {
  const images = [
    ...PRELOADED_PLACEABLE_VISUAL_KEYS.map((visualKey) => runtimePackage.placeablesByVisualKey[visualKey]),
    ...Object.values(runtimePackage.serverAssetsByVisualKey),
  ].map((asset) => preloadAsset(resolveRepresentation(asset.representations, resolution)));
  const characterRepresentation = resolveRepresentation(runtimePackage.character.representations, resolution);
  const frameScale = characterRepresentation.pixelScale;
  const spriteSheets = [{
    ...preloadAsset(characterRepresentation),
    frameWidth: runtimePackage.character.framePixels1x[0] * frameScale,
    frameHeight: runtimePackage.character.framePixels1x[1] * frameScale,
    endFrame: runtimePackage.character.columns * runtimePackage.character.rows - 1,
  }];
  return { images, spriteSheets };
}

export function assertVisualProductionTextureDimensions(
  plan: VisualProductionPreloadPlan,
  getDimensions: (textureKey: string) => readonly [number, number] | undefined,
): void {
  for (const asset of [...plan.images, ...plan.spriteSheets]) {
    const actual = getDimensions(asset.key);
    if (actual === undefined) throw new Error(`Missing loaded visual-production texture '${asset.key}'.`);
    if (!sameTuple(actual, asset.dimensions)) {
      throw new Error(`${asset.key} dimensions ${actual[0]}x${actual[1]} do not match the manifest ${asset.dimensions[0]}x${asset.dimensions[1]}.`);
    }
  }
}

export function resolveFacilityShellProjection(runtimePackage: VisualProductionPackage, visualKey: string, resolution: RuntimeAssetResolution) {
  return resolveProjection(runtimePackage.facilityShellsByVisualKey, visualKey, resolution, 'facility shell');
}

export function resolvePlaceableProjection(runtimePackage: VisualProductionPackage, visualKey: string, resolution: RuntimeAssetResolution) {
  return resolveProjection(runtimePackage.placeablesByVisualKey, visualKey, resolution, 'placeable');
}

export function resolveServerAssetProjection(runtimePackage: VisualProductionPackage, visualKey: string, resolution: RuntimeAssetResolution) {
  return resolveProjection(runtimePackage.serverAssetsByVisualKey, visualKey, resolution, 'server asset');
}

export function resolveCharacterProjection(runtimePackage: VisualProductionPackage, resolution: RuntimeAssetResolution) {
  const representation = resolveRepresentation(runtimePackage.character.representations, resolution);
  return { asset: runtimePackage.character, representation, displayScale: 1 / representation.pixelScale };
}

function parseProjection(value: unknown): VisualProductionManifest['projection'] {
  const record = object(value, 'projection');
  exactKeys(record, ['tileBasis1x', 'sourceBasis1x', 'runtimeBasis1x', 'characterStandingHeight1x', 'bodyShadowBaked'], 'projection');
  const tileBasis1x = positiveIntegerTuple(record.tileBasis1x, 'projection.tileBasis1x');
  if (!sameTuple(tileBasis1x, [64, 32])) throw new Error('Visual production projection must preserve the 64x32 tile basis.');
  const sourceBasis1x = basis(record.sourceBasis1x, 'projection.sourceBasis1x');
  const runtimeBasis1x = basis(record.runtimeBasis1x, 'projection.runtimeBasis1x');
  if (JSON.stringify(sourceBasis1x) !== '[[32,-16],[-32,-16]]' || JSON.stringify(runtimeBasis1x) !== '[[32,16],[-32,16]]') {
    throw new Error('Visual production source/runtime basis does not match the accepted projection.');
  }
  const characterStandingHeight1x = integer(record.characterStandingHeight1x, 'projection.characterStandingHeight1x');
  if (characterStandingHeight1x !== 80) throw new Error('Character standing height must remain 80px at 1x.');
  literal(record.bodyShadowBaked, false, 'projection.bodyShadowBaked');
  return { tileBasis1x, sourceBasis1x, runtimeBasis1x, characterStandingHeight1x, bodyShadowBaked: false };
}

function parseFacilityShell(
  value: unknown,
  expectedVisualKey: typeof REQUIRED_FACILITY_VISUAL_KEYS[number],
  textureKeys: Set<string>,
  publicUrls: Set<string>,
): FacilityShellManifestEntry {
  const record = object(value, `facility shell '${expectedVisualKey}'`);
  exactKeys(record, ['visualKey', 'stableAssetId', 'footprint', 'origin1x', 'representations'], `facility shell '${expectedVisualKey}'`);
  literal(record.visualKey, expectedVisualKey, 'facility shell visualKey');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'facility shell stableAssetId');
  const footprint = positiveIntegerTuple(record.footprint, 'facility shell footprint');
  if (!sameTuple(footprint, EXPECTED_FACILITY_FOOTPRINTS[expectedVisualKey])) throw new Error(`Facility '${expectedVisualKey}' footprint does not match game content.`);
  const origin1x = point(record.origin1x, 'facility shell origin1x');
  const representations = parseRepresentations(record.representations, stableAssetId, textureKeys, publicUrls);
  const canvas1x = requireOneXDimensions(representations);
  assertPointInsideCanvas(origin1x, canvas1x, 'facility shell origin1x');
  return {
    visualKey: expectedVisualKey,
    stableAssetId,
    footprint,
    origin1x,
    representations,
  };
}

function parsePlaceable(
  value: unknown,
  expectedVisualKey: typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number],
  textureKeys: Set<string>,
  publicUrls: Set<string>,
): PlaceableManifestEntry {
  const record = object(value, `placeable '${expectedVisualKey}'`);
  exactKeys(record, ['visualKey', 'stableAssetId', 'footprint', 'orientation', 'origin1x', 'hitPolygon1x', 'depthAnchor1x', 'shadow', 'representations'], `placeable '${expectedVisualKey}'`);
  literal(record.visualKey, expectedVisualKey, 'placeable visualKey');
  literal(record.orientation, 'o000', 'placeable orientation');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'placeable stableAssetId');
  const footprint = positiveIntegerTuple(record.footprint, 'placeable footprint');
  if (!sameTuple(footprint, EXPECTED_PLACEABLE_FOOTPRINTS[expectedVisualKey])) throw new Error(`Placeable '${expectedVisualKey}' footprint does not match game content.`);
  const origin1x = point(record.origin1x, 'placeable origin1x');
  const hitPolygon1x = points(record.hitPolygon1x, 3, 'placeable hitPolygon1x');
  const depthAnchor1x = point(record.depthAnchor1x, 'placeable depthAnchor1x');
  const shadow = parseShadow(record.shadow);
  const representations = parseRepresentations(record.representations, stableAssetId, textureKeys, publicUrls);
  const canvas1x = requireOneXDimensions(representations);
  if (!sameTuple(canvas1x, [256, 205])) throw new Error(`Placeable '${expectedVisualKey}' must use the 256x205 1x canvas.`);
  assertPointInsideCanvas(origin1x, canvas1x, 'placeable origin1x');
  assertPointInsideCanvas(depthAnchor1x, canvas1x, 'placeable depthAnchor1x');
  for (const pointValue of hitPolygon1x) assertPointInsideCanvas(pointValue, canvas1x, 'placeable hitPolygon1x');
  assertPointInsideCanvas(shadow.centerPixels1x, canvas1x, 'placeable shadow centerPixels1x');
  return {
    visualKey: expectedVisualKey,
    stableAssetId,
    footprint,
    orientation: 'o000',
    origin1x,
    hitPolygon1x,
    depthAnchor1x,
    shadow,
    representations,
  };
}

function parseShadow(value: unknown): PlaceableShadowManifest {
  const record = object(value, 'placeable shadow');
  exactKeys(record, ['enabled', 'centerPixels1x', 'radiusPixels1x', 'softRadiusPixels1x', 'alpha', 'color', 'ringCount', 'bakedIntoBody'], 'placeable shadow');
  if (typeof record.enabled !== 'boolean') throw new Error('placeable shadow.enabled must be boolean.');
  const alpha = finiteNumber(record.alpha, 'placeable shadow.alpha');
  if (alpha < 0 || alpha > 1) throw new Error('placeable shadow.alpha must be between zero and one.');
  const softRadiusPixels1x = finiteNumber(record.softRadiusPixels1x, 'placeable shadow.softRadiusPixels1x');
  if (softRadiusPixels1x < 0) throw new Error('placeable shadow soft radius cannot be negative.');
  literal(record.color, '#0B1722', 'placeable shadow.color');
  literal(record.ringCount, 8, 'placeable shadow.ringCount');
  if (record.bakedIntoBody !== false) throw new Error('Body shadow cannot be baked into a visual-production PNG.');
  const radiusPixels1x = point(record.radiusPixels1x, 'placeable shadow.radiusPixels1x');
  if (radiusPixels1x[0] <= 0 || radiusPixels1x[1] <= 0) throw new Error('placeable shadow radiusPixels1x values must be positive.');
  return {
    enabled: record.enabled,
    centerPixels1x: point(record.centerPixels1x, 'placeable shadow.centerPixels1x'),
    radiusPixels1x,
    softRadiusPixels1x,
    alpha,
    color: '#0B1722',
    ringCount: 8,
    bakedIntoBody: false,
  };
}

function parseServerAsset(
  value: unknown,
  expectedVisualKey: typeof REQUIRED_SERVER_VISUAL_KEYS[number],
  textureKeys: Set<string>,
  publicUrls: Set<string>,
): ServerAssetManifestEntry {
  const record = object(value, `server asset '${expectedVisualKey}'`);
  exactKeys(record, ['visualKey', 'stableAssetId', 'representations'], `server asset '${expectedVisualKey}'`);
  literal(record.visualKey, expectedVisualKey, 'server asset visualKey');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'server asset stableAssetId');
  const representations = parseRepresentations(record.representations, stableAssetId, textureKeys, publicUrls);
  if (!sameTuple(requireOneXDimensions(representations), [128, 64])) throw new Error(`Server asset '${expectedVisualKey}' must use the 128x64 1x canvas.`);
  return {
    visualKey: expectedVisualKey,
    stableAssetId,
    representations,
  };
}

function parseCharacter(value: unknown, textureKeys: Set<string>, publicUrls: Set<string>): CharacterManifestEntry {
  const record = object(value, 'character');
  exactKeys(record, ['stableAssetId', 'framePixels1x', 'columns', 'rows', 'standingHeight1x', 'representations', 'animations'], 'character');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'character stableAssetId');
  const framePixels1x = positiveIntegerTuple(record.framePixels1x, 'character.framePixels1x');
  if (!sameTuple(framePixels1x, [128, 128])) throw new Error('Character frames must be 128x128px at 1x.');
  const columns = integer(record.columns, 'character.columns');
  const rows = integer(record.rows, 'character.rows');
  if (columns !== 12 || rows !== 8) throw new Error('Character sheet must use the accepted 12x8, 96-frame layout.');
  const standingHeight1x = integer(record.standingHeight1x, 'character.standingHeight1x');
  if (standingHeight1x !== 80) throw new Error('Character standing height must be 80px at 1x.');
  const representations = parseRepresentations(record.representations, stableAssetId, textureKeys, publicUrls);
  for (const representation of representations) {
    const expected = [framePixels1x[0] * columns * representation.pixelScale, framePixels1x[1] * rows * representation.pixelScale];
    if (!sameTuple(representation.dimensions, expected)) throw new Error(`Character ${representation.resolution} sheet dimensions do not match its frame grid.`);
  }
  const animations = parseAnimations(record.animations, columns * rows);
  return { stableAssetId, framePixels1x, columns, rows, standingHeight1x, representations, animations };
}

function parseAnimations(value: unknown, frameCapacity: number): readonly CharacterAnimationManifestEntry[] {
  const values = array(value, 'character.animations');
  const byKey = new Map<string, CharacterAnimationManifestEntry>();
  const allFrames: number[] = [];
  for (const [index, entryValue] of values.entries()) {
    const record = object(entryValue, `character.animations[${index}]`);
    exactKeys(record, ['direction', 'state', 'frames', 'fps', 'repeat'], `character.animations[${index}]`);
    const direction = oneOf(record.direction, CHARACTER_ANIMATION_DIRECTIONS, 'character animation direction');
    const state = oneOf(record.state, CHARACTER_ANIMATION_STATES, 'character animation state');
    const key = `${direction}:${state}`;
    if (byKey.has(key)) throw new Error(`Duplicate character animation '${key}'.`);
    const frames = array(record.frames, `${key}.frames`).map((frame, frameIndex) => integer(frame, `${key}.frames[${frameIndex}]`));
    const expectedCount = state === 'idle' || state === 'sit-idle' ? 4 : 8;
    if (frames.length !== expectedCount) throw new Error(`${key} must contain exactly ${expectedCount} frames.`);
    const fps = integer(record.fps, `${key}.fps`);
    if (fps !== expectedCount) throw new Error(`${key} fps must be ${expectedCount}.`);
    literal(record.repeat, -1, `${key}.repeat`);
    const animation = { direction, state, frames, fps: fps as 4 | 8, repeat: -1 as const };
    byKey.set(key, animation);
    allFrames.push(...frames);
  }
  for (const direction of CHARACTER_ANIMATION_DIRECTIONS) {
    for (const state of CHARACTER_ANIMATION_STATES) {
      if (!byKey.has(`${direction}:${state}`)) throw new Error(`Character package is missing ${direction} ${state}.`);
    }
  }
  if (byKey.size !== CHARACTER_ANIMATION_DIRECTIONS.length * CHARACTER_ANIMATION_STATES.length) throw new Error('Character package must provide exactly sixteen animations.');
  if (allFrames.length !== frameCapacity || new Set(allFrames).size !== frameCapacity || [...allFrames].sort((a, b) => a - b).some((frame, index) => frame !== index)) {
    throw new Error('Character animations must cover every 0..95 frame exactly once.');
  }
  return [...byKey.values()];
}

function parseRepresentations(value: unknown, stableId: string, textureKeys: Set<string>, publicUrls: Set<string>): readonly VisualProductionRepresentation[] {
  const values = array(value, `${stableId}.representations`);
  if (values.length !== 2) throw new Error(`${stableId} must provide exactly 1x and 2x representations.`);
  const representations = values.map((entry, index) => {
    const record = object(entry, `${stableId}.representations[${index}]`);
    exactKeys(record, ['resolution', 'pixelScale', 'textureKey', 'publicUrl', 'sha256', 'dimensions'], `${stableId}.representations[${index}]`);
    const resolution = oneOf(record.resolution, ['1x', '2x'] as const, 'representation.resolution');
    const pixelScale = integer(record.pixelScale, 'representation.pixelScale');
    const expectedScale = resolution === '1x' ? 1 : 2;
    if (pixelScale !== expectedScale) throw new Error(`${stableId} ${resolution} pixelScale must be ${expectedScale}.`);
    const textureKey = nonEmptyString(record.textureKey, 'representation.textureKey');
    if (textureKeys.has(textureKey)) throw new Error(`Runtime texture key collision '${textureKey}'.`);
    if (!TEXTURE_KEY.test(textureKey) || textureKey !== `llm.visual::${stableId}::visual-production-r01::${resolution}`) throw new Error(`Invalid visual-production texture key '${textureKey}'.`);
    textureKeys.add(textureKey);
    const publicUrl = nonEmptyString(record.publicUrl, 'representation.publicUrl');
    if (!PUBLIC_URL.test(publicUrl) || publicUrl.includes('..') || publicUrl.includes('master')) throw new Error(`Invalid runtime public URL '${publicUrl}'.`);
    if (publicUrls.has(publicUrl)) throw new Error(`Runtime public URL collision '${publicUrl}'.`);
    publicUrls.add(publicUrl);
    const hash = nonEmptyString(record.sha256, 'representation.sha256');
    if (!SHA256.test(hash)) throw new Error('representation.sha256 must be uppercase SHA-256.');
    return {
      resolution,
      pixelScale: pixelScale as 1 | 2,
      textureKey,
      publicUrl,
      sha256: hash,
      dimensions: positiveIntegerTuple(record.dimensions, 'representation.dimensions'),
    };
  });
  const oneX = representations.find((representation) => representation.resolution === '1x');
  const twoX = representations.find((representation) => representation.resolution === '2x');
  if (oneX === undefined || twoX === undefined) throw new Error(`${stableId} must provide both 1x and 2x representations.`);
  if (twoX.dimensions[0] !== oneX.dimensions[0] * 2 || twoX.dimensions[1] !== oneX.dimensions[1] * 2) throw new Error(`${stableId} 2x dimensions must be exactly double its 1x dimensions.`);
  return representations;
}

function parseCatalog<K extends string, T>(
  value: unknown,
  expectedKeys: readonly K[],
  label: string,
  parse: (entry: unknown, visualKey: K) => T,
): Readonly<Record<K, T>> {
  const entries = array(value, `${label}s`);
  const rawByVisualKey = new Map<string, unknown>();
  for (const [index, entry] of entries.entries()) {
    const visualKey = nonEmptyString(object(entry, `${label}[${index}]`).visualKey, `${label}[${index}].visualKey`);
    if (rawByVisualKey.has(visualKey)) throw new Error(`Duplicate ${label} visualKey '${visualKey}'.`);
    rawByVisualKey.set(visualKey, entry);
  }
  for (const key of rawByVisualKey.keys()) if (!expectedKeys.includes(key as K)) throw new Error(`Unexpected ${label} '${key}'.`);
  const result = {} as Record<K, T>;
  for (const key of expectedKeys) {
    const entry = rawByVisualKey.get(key);
    if (entry === undefined) throw new Error(`Required ${label} '${key}' is missing.`);
    result[key] = parse(entry, key);
  }
  return result;
}

function resolveProjection<T extends { readonly representations: readonly VisualProductionRepresentation[] }>(
  catalog: Readonly<Record<string, T>>,
  visualKey: string,
  resolution: RuntimeAssetResolution,
  label: string,
) {
  const asset = catalog[visualKey];
  if (asset === undefined) throw new Error(`No visual-production ${label} for '${visualKey}'.`);
  const representation = resolveRepresentation(asset.representations, resolution);
  return { asset, representation, displayScale: 1 / representation.pixelScale };
}

function requireOneXDimensions(representations: readonly VisualProductionRepresentation[]): readonly [number, number] {
  const representation = representations.find((candidate) => candidate.resolution === '1x');
  if (representation === undefined) throw new Error('Missing 1x visual-production representation.');
  return representation.dimensions;
}

function assertPointInsideCanvas(pointValue: PointTuple, canvas: readonly [number, number], label: string): void {
  if (pointValue[0] < 0 || pointValue[1] < 0 || pointValue[0] > canvas[0] || pointValue[1] > canvas[1]) {
    throw new Error(`${label} must stay inside the ${canvas[0]}x${canvas[1]} canvas.`);
  }
}

function resolveRepresentation(representations: readonly VisualProductionRepresentation[], resolution: RuntimeAssetResolution): VisualProductionRepresentation {
  const representation = representations.find((candidate) => candidate.resolution === resolution);
  if (representation === undefined) throw new Error(`Missing ${resolution} visual-production representation.`);
  return representation;
}

function preloadAsset(representation: VisualProductionRepresentation): VisualProductionPreloadAsset {
  return {
    key: representation.textureKey,
    url: representation.publicUrl,
    sha256: representation.sha256,
    binaryKey: `${representation.textureKey}::sha256`,
    dimensions: representation.dimensions,
    displayScale: 1 / representation.pixelScale,
  };
}

function exactKeys(record: Record<string, unknown>, allowed: readonly string[], label: string): void {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(record)) if (!allowedSet.has(key)) throw new Error(`${label} has unknown field '${key}'.`);
  for (const key of allowed) if (!(key in record)) throw new Error(`${label} is missing required field '${key}'.`);
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function nonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function parseStableAssetId(value: unknown, label: string): string {
  const result = nonEmptyString(value, label);
  if (!STABLE_ASSET_ID.test(result)) throw new Error(`${label} is invalid.`);
  return result;
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function integer(value: unknown, label: string): number {
  const result = finiteNumber(value, label);
  if (!Number.isInteger(result)) throw new Error(`${label} must be an integer.`);
  return result;
}

function point(value: unknown, label: string): PointTuple {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain exactly two values.`);
  return [finiteNumber(values[0], `${label}[0]`), finiteNumber(values[1], `${label}[1]`)];
}

function positiveIntegerTuple(value: unknown, label: string): readonly [number, number] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain exactly two values.`);
  const result = [integer(values[0], `${label}[0]`), integer(values[1], `${label}[1]`)] as const;
  if (result[0] < 1 || result[1] < 1) throw new Error(`${label} values must be positive.`);
  return result;
}

function points(value: unknown, minimum: number, label: string): readonly PointTuple[] {
  const values = array(value, label);
  if (values.length < minimum) throw new Error(`${label} must contain at least ${minimum} points.`);
  return values.map((entry, index) => point(entry, `${label}[${index}]`));
}

function basis(value: unknown, label: string): readonly [PointTuple, PointTuple] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain two vectors.`);
  return [point(values[0], `${label}[0]`), point(values[1], `${label}[1]`)];
}

function sameTuple(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

function oneOf<const T extends readonly string[]>(value: unknown, allowed: T, label: string): T[number] {
  const result = nonEmptyString(value, label);
  if (!allowed.includes(result as T[number])) throw new Error(`${label} '${result}' is unsupported.`);
  return result as T[number];
}

function literal<T>(value: unknown, expected: T, label: string): asserts value is T {
  if (value !== expected) throw new Error(`${label} must be '${String(expected)}'.`);
}
