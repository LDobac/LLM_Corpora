import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  resolveRuntimeItemAtlasFrame,
  type RuntimeItemAtlasPackage,
} from './RuntimeItemAtlasPackage';

export const VISUAL_PRODUCTION_PACKAGE_REGISTRY_KEY = 'visual-production-package';
export const VISUAL_PRODUCTION_MANIFEST_CACHE_KEY = 'visual-production::r01::manifest';
export const VISUAL_PRODUCTION_MANIFEST_SHA256 = '4618C7B2AE2A081D051CDF855CEE15B9EB5A0D67FFD5B1141700F9518A7A259E';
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
export const PLACEABLE_ORIENTATIONS = ['o000', 'o090'] as const;
export const PLACEABLE_ROTATION_POLICIES = ['furniture-orientations', 'fixed-o000'] as const;
export const RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS = [
  'compact-rack',
  'basic-rack',
  'expansion-rack',
  'high-density-rack',
] as const;

export type CharacterAnimationDirection = typeof CHARACTER_ANIMATION_DIRECTIONS[number];
export type CharacterAnimationState = typeof CHARACTER_ANIMATION_STATES[number];
export type PlaceableOrientation = typeof PLACEABLE_ORIENTATIONS[number];
export type PlaceableRotationPolicy = typeof PLACEABLE_ROTATION_POLICIES[number];
export type RackFaceplateProfileRackVisualKey = typeof RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS[number];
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
  readonly rotationPolicy: PlaceableRotationPolicy;
  readonly orientations: readonly PlaceableOrientationManifestEntry[];
}

export interface PlaceableOrientationManifestEntry {
  readonly orientation: PlaceableOrientation;
  readonly origin1x: PointTuple;
  readonly hitPolygon1x: readonly PointTuple[];
  readonly depthAnchor1x: PointTuple;
  readonly visibleBoundsPixels1x: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly shadow: PlaceableShadowManifest;
  readonly representations: readonly VisualProductionRepresentation[];
  readonly mountBays1x?: readonly RackMountBayManifestEntry[];
  readonly foregroundRepresentations?: readonly VisualProductionRepresentation[];
}

export interface RackMountBayManifestEntry {
  readonly bayIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LogicalRectangle1x {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ServerRackFaceplateProfileManifestEntry {
  readonly rackVisualKey: RackFaceplateProfileRackVisualKey;
  readonly mountProfileId: string;
  readonly authoredRequiredU: number;
  readonly referenceBayCapacityU: number;
  readonly referenceBayIndex: number;
  readonly orientation: PlaceableOrientation;
  readonly referenceOccupiedBounds1x: LogicalRectangle1x;
  readonly imageOffsetFromOccupiedBounds1x: PointTuple;
  readonly representations: readonly VisualProductionRepresentation[];
}

export interface ServerAssetManifestEntry {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly representations: readonly VisualProductionRepresentation[];
  readonly rackFaceplateProfiles: readonly ServerRackFaceplateProfileManifestEntry[];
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
  readonly schemaVersion: '1.1.0';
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
  readonly schemaVersion: '1.1.0';
  readonly packageRevision: 'visual-production-r01';
  readonly status: 'first-pass-integrated';
  readonly authoritySha256: typeof CANONICAL_VISUAL_AUTHORITY_SHA256;
  readonly projection: VisualProductionManifest['projection'];
  readonly facilityShellsByVisualKey: Readonly<Record<string, FacilityShellManifestEntry>>;
  readonly placeablesByVisualKey: Readonly<Record<string, PlaceableManifestEntry>>;
  readonly serverAssetsByVisualKey: Readonly<Record<string, ServerAssetManifestEntry>>;
  readonly character: CharacterManifestEntry;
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

const EXPECTED_PLACEABLE_ROTATION_POLICIES: Readonly<Record<
  typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number],
  PlaceableRotationPolicy
>> = {
  'basic-rack': 'furniture-orientations',
  'expansion-rack': 'furniture-orientations',
  'high-density-rack': 'furniture-orientations',
  'personal-pc-station': 'fixed-o000',
};

const EXPECTED_RACK_FACEPLATE_PROFILE_RACKS_BY_SERVER_VISUAL_KEY: Readonly<Record<
  typeof REQUIRED_SERVER_VISUAL_KEYS[number],
  readonly RackFaceplateProfileRackVisualKey[]
>> = {
  'efficient-server': RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS,
  'basic-server': RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS,
  'compute-server': RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS,
  'efficient-server-v2': RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS,
  'efficient-server-v3': ['basic-rack', 'expansion-rack', 'high-density-rack'],
  'balanced-server-v2': ['basic-rack', 'expansion-rack', 'high-density-rack'],
  'balanced-server-v3': ['expansion-rack', 'high-density-rack'],
  'compute-server-v2': ['basic-rack', 'expansion-rack', 'high-density-rack'],
  'compute-server-v3': ['expansion-rack', 'high-density-rack'],
};

const SHA256 = /^[A-F0-9]{64}$/;
const STABLE_ASSET_ID = /^[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+$/;
const TEXTURE_KEY = /^llm\.visual::[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+::visual-production-r01::(?:(?:o000|o090)::)?(?:1x|2x)$/;
const PUBLIC_URL = /^(?:\/assets\/runtime\/visual-production\/r01\/[a-z0-9/_\.-]+\.png|\/assets\/runtime\/item-atlas\/r01\/runtime-item-atlas-r01_(?:1x|2x)_p\d{2}\.webp)$/;

export function parseVisualProductionPackage(value: unknown): VisualProductionPackage {
  const root = object(value, 'visual production manifest');
  exactKeys(root, ['schemaVersion', 'recordType', 'packageRevision', 'status', 'authoritySha256', 'projection', 'facilityShells', 'placeables', 'serverAssets', 'character'], 'visual production manifest');
  literal(root.schemaVersion, '1.1.0', 'schemaVersion');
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
    schemaVersion: '1.1.0',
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

export function createVisualProductionPackageFromItemAtlas(
  itemAtlas: RuntimeItemAtlasPackage,
): VisualProductionPackage {
  const root = object(itemAtlas.semanticCatalog.visualProduction, 'item atlas visual-production semantics');
  exactKeys(root, [
    'schemaVersion', 'packageRevision', 'status', 'authoritySha256', 'projection', 'placeables', 'serverAssets',
  ], 'item atlas visual-production semantics');
  literal(root.schemaVersion, '1.1.0', 'derived visual-production schemaVersion');
  literal(root.packageRevision, 'visual-production-r01', 'derived visual-production packageRevision');
  literal(root.status, 'first-pass-integrated', 'derived visual-production status');
  literal(root.authoritySha256, CANONICAL_VISUAL_AUTHORITY_SHA256, 'derived visual-production authoritySha256');
  const projection = parseProjection(root.projection);
  const textureKeys = new Set<string>();
  const publicUrls = new Set<string>();
  const hydratedPlaceables = hydrateDerivedRepresentations(root.placeables, itemAtlas);
  const placeablesByVisualKey = parseCatalog(
    hydratedPlaceables,
    PRELOADED_PLACEABLE_VISUAL_KEYS,
    'derived placeable',
    (entry, visualKey) => parsePlaceable(entry, visualKey, textureKeys, publicUrls),
  );
  const hydratedServerAssets = hydrateDerivedRepresentations(root.serverAssets, itemAtlas);
  const serverAssetsByVisualKey = parseCatalog(
    hydratedServerAssets,
    REQUIRED_SERVER_VISUAL_KEYS,
    'derived server asset',
    (entry, visualKey) => parseServerAsset(entry, visualKey, textureKeys, publicUrls),
  );
  return {
    schemaVersion: '1.1.0',
    packageRevision: 'visual-production-r01',
    status: 'first-pass-integrated',
    authoritySha256: CANONICAL_VISUAL_AUTHORITY_SHA256,
    projection,
    facilityShellsByVisualKey: {},
    placeablesByVisualKey,
    serverAssetsByVisualKey,
    character: {
      stableAssetId: 'pilot/staff-c',
      framePixels1x: [32, 48],
      columns: 12,
      rows: 8,
      standingHeight1x: projection.characterStandingHeight1x,
      representations: [],
      animations: [],
    },
  };
}

function hydrateDerivedRepresentations(value: unknown, itemAtlas: RuntimeItemAtlasPackage): unknown {
  if (Array.isArray(value)) return value.map((entry) => hydrateDerivedRepresentations(entry, itemAtlas));
  if (typeof value !== 'object' || value === null) return value;
  const record = value as Record<string, unknown>;
  if ('sourceTextureKey' in record || 'sourceSha256' in record || 'sourceSize' in record) {
    exactKeys(record, [
      'resolution', 'pixelScale', 'sourceTextureKey', 'sourceSha256', 'sourceSize',
    ], 'derived visual-production representation');
    const resolution = oneOf(record.resolution, ['1x', '2x'] as const, 'derived representation.resolution');
    const pixelScale = resolution === '1x' ? 1 : 2;
    literal(record.pixelScale, pixelScale, 'derived representation.pixelScale');
    const sourceTextureKey = nonEmptyString(record.sourceTextureKey, 'derived representation.sourceTextureKey');
    const sourceSha256 = nonEmptyString(record.sourceSha256, 'derived representation.sourceSha256');
    const sourceSize = positiveIntegerTuple(record.sourceSize, 'derived representation.sourceSize');
    const runtimeFrame = resolveRuntimeItemAtlasFrame(itemAtlas, sourceTextureKey, resolution);
    if (runtimeFrame.sourceSha256 !== sourceSha256 || !sameTuple(runtimeFrame.sourceSize, sourceSize)) {
      throw new Error(`Derived visual-production frame '${sourceTextureKey}' is detached from source authority.`);
    }
    const atlasFrame = itemAtlas.resolutionsById[resolution].framesBySourceTextureKey[sourceTextureKey];
    const atlasPage = itemAtlas.resolutionsById[resolution].pages
      .find(({ pageIndex }) => pageIndex === atlasFrame?.pageIndex);
    if (atlasPage === undefined) throw new Error(`Derived visual-production frame '${sourceTextureKey}' has no atlas page.`);
    return {
      resolution,
      pixelScale,
      textureKey: sourceTextureKey,
      publicUrl: atlasPage.imageUrl,
      sha256: sourceSha256,
      dimensions: sourceSize,
    };
  }
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => [
    key,
    hydrateDerivedRepresentations(entry, itemAtlas),
  ]));
}

export function resolveFacilityShellProjection(runtimePackage: VisualProductionPackage, visualKey: string, resolution: RuntimeAssetResolution) {
  return resolveProjection(runtimePackage.facilityShellsByVisualKey, visualKey, resolution, 'facility shell');
}

export function resolvePlaceableProjection(
  runtimePackage: VisualProductionPackage,
  visualKey: string,
  orientation: PlaceableOrientation,
  resolution: RuntimeAssetResolution,
  itemAtlas?: RuntimeItemAtlasPackage,
) {
  const asset = runtimePackage.placeablesByVisualKey[visualKey];
  if (asset === undefined) throw new Error(`No visual-production placeable for '${visualKey}'.`);
  const effectiveOrientation = asset.rotationPolicy === 'fixed-o000' ? 'o000' : orientation;
  const orientationEntry = asset.orientations.find((candidate) => candidate.orientation === effectiveOrientation);
  if (orientationEntry === undefined) {
    throw new Error(`Visual-production placeable '${visualKey}' is missing ${effectiveOrientation}.`);
  }
  const representation = resolveRepresentation(orientationEntry.representations, resolution);
  return {
    asset,
    orientation: orientationEntry,
    representation,
    displayScale: 1 / representation.pixelScale,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.textureKey, resolution),
    }),
  };
}

export function resolvePlaceableRackForegroundProjection(
  runtimePackage: VisualProductionPackage,
  visualKey: string,
  orientation: PlaceableOrientation,
  resolution: RuntimeAssetResolution,
  itemAtlas?: RuntimeItemAtlasPackage,
) {
  const projection = resolvePlaceableProjection(runtimePackage, visualKey, orientation, resolution, itemAtlas);
  const representations = requiredRackForegroundRepresentations(projection.orientation, visualKey);
  const representation = resolveRepresentation(representations, resolution);
  return {
    asset: projection.asset,
    orientation: projection.orientation.orientation,
    representation,
    displayScale: 1 / representation.pixelScale,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.textureKey, resolution),
    }),
  };
}

export function resolveServerAssetProjection(
  runtimePackage: VisualProductionPackage,
  visualKey: string,
  resolution: RuntimeAssetResolution,
  itemAtlas?: RuntimeItemAtlasPackage,
) {
  const projection = resolveProjection(runtimePackage.serverAssetsByVisualKey, visualKey, resolution, 'server asset');
  return {
    ...projection,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, projection.representation.textureKey, resolution),
    }),
  };
}

export function resolveServerRackFaceplateProjection(
  runtimePackage: VisualProductionPackage,
  input: {
    readonly serverVisualKey: string;
    readonly rackVisualKey: string;
    readonly orientation: PlaceableOrientation;
    readonly requiredU: number;
    readonly installationBayCapacityU: number;
    readonly resolution: RuntimeAssetResolution;
  },
  itemAtlas?: RuntimeItemAtlasPackage,
) {
  const asset = runtimePackage.serverAssetsByVisualKey[input.serverVisualKey];
  if (asset === undefined) throw new Error(`No visual-production server asset for '${input.serverVisualKey}'.`);
  const directionalRackProfiles = asset.rackFaceplateProfiles.filter((candidate) => (
    candidate.rackVisualKey === input.rackVisualKey
    && candidate.orientation === input.orientation
  ));
  if (directionalRackProfiles.length === 0) {
    throw new Error(`Visual-production server asset '${input.serverVisualKey}' has no ${input.orientation} rack-native profile for '${input.rackVisualKey}'.`);
  }
  const requiredUProfiles = directionalRackProfiles.filter((candidate) => candidate.authoredRequiredU === input.requiredU);
  if (requiredUProfiles.length === 0) {
    throw new Error(`Visual-production server asset '${input.serverVisualKey}' has no rack-native profile matching requiredU ${input.requiredU}.`);
  }
  const profile = requiredUProfiles.find((candidate) => candidate.referenceBayCapacityU === input.installationBayCapacityU);
  if (profile === undefined) {
    throw new Error(`Visual-production server asset '${input.serverVisualKey}' has no rack-native profile matching installation bay capacity ${input.installationBayCapacityU}U.`);
  }
  const representation = resolveRepresentation(profile.representations, input.resolution);
  return {
    asset,
    profile,
    representation,
    displayScale: 1 / representation.pixelScale,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.textureKey, input.resolution),
    }),
  };
}

export function resolveCharacterProjection(runtimePackage: VisualProductionPackage, resolution: RuntimeAssetResolution) {
  if (runtimePackage.character.representations.length === 0) {
    throw new Error('Derived visual-production packages do not carry a staff-c rendering fallback.');
  }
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
  exactKeys(record, ['visualKey', 'stableAssetId', 'footprint', 'rotationPolicy', 'orientations'], `placeable '${expectedVisualKey}'`);
  literal(record.visualKey, expectedVisualKey, 'placeable visualKey');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'placeable stableAssetId');
  const footprint = positiveIntegerTuple(record.footprint, 'placeable footprint');
  if (!sameTuple(footprint, EXPECTED_PLACEABLE_FOOTPRINTS[expectedVisualKey])) throw new Error(`Placeable '${expectedVisualKey}' footprint does not match game content.`);
  const rotationPolicy = oneOf(record.rotationPolicy, PLACEABLE_ROTATION_POLICIES, 'placeable rotationPolicy');
  if (rotationPolicy !== EXPECTED_PLACEABLE_ROTATION_POLICIES[expectedVisualKey]) {
    throw new Error(`Placeable '${expectedVisualKey}' rotation policy does not match its runtime role.`);
  }
  const expectedOrientations = rotationPolicy === 'furniture-orientations' ? PLACEABLE_ORIENTATIONS : ['o000'] as const;
  const orientationValues = array(record.orientations, `placeable '${expectedVisualKey}' orientations`);
  if (orientationValues.length !== expectedOrientations.length) {
    throw new Error(`Placeable '${expectedVisualKey}' must provide ${expectedOrientations.join(' and ')} orientations.`);
  }
  const rawByOrientation = new Map<string, unknown>();
  for (const [index, entry] of orientationValues.entries()) {
    const orientation = nonEmptyString(
      object(entry, `placeable '${expectedVisualKey}' orientations[${index}]`).orientation,
      `placeable '${expectedVisualKey}' orientations[${index}].orientation`,
    );
    if (rawByOrientation.has(orientation)) throw new Error(`Duplicate placeable orientation '${orientation}'.`);
    rawByOrientation.set(orientation, entry);
  }
  for (const orientation of rawByOrientation.keys()) {
    if (!expectedOrientations.includes(orientation as 'o000')) {
      throw new Error(`Placeable '${expectedVisualKey}' has unsupported orientation '${orientation}'.`);
    }
  }
  const orientations = expectedOrientations.map((orientation) => {
    const orientationValue = rawByOrientation.get(orientation);
    if (orientationValue === undefined) throw new Error(`Placeable '${expectedVisualKey}' is missing ${orientation}.`);
    return parsePlaceableOrientation(
      orientationValue,
      expectedVisualKey,
      stableAssetId,
      orientation,
      textureKeys,
      publicUrls,
    );
  });
  return {
    visualKey: expectedVisualKey,
    stableAssetId,
    footprint,
    rotationPolicy,
    orientations,
  };
}

function parsePlaceableOrientation(
  value: unknown,
  visualKey: typeof REQUIRED_PLACEABLE_VISUAL_KEYS[number],
  stableAssetId: string,
  expectedOrientation: PlaceableOrientation,
  textureKeys: Set<string>,
  publicUrls: Set<string>,
): PlaceableOrientationManifestEntry {
  const label = `placeable '${visualKey}' ${expectedOrientation}`;
  const record = object(value, label);
  const isRack = visualKey !== 'personal-pc-station';
  exactKeys(record, isRack
    ? ['orientation', 'origin1x', 'hitPolygon1x', 'depthAnchor1x', 'visibleBoundsPixels1x', 'shadow', 'representations', 'mountBays1x', 'foregroundRepresentations']
    : ['orientation', 'origin1x', 'hitPolygon1x', 'depthAnchor1x', 'visibleBoundsPixels1x', 'shadow', 'representations'], label);
  literal(record.orientation, expectedOrientation, `${label} orientation`);
  const origin1x = point(record.origin1x, `${label} origin1x`);
  const hitPolygon1x = points(record.hitPolygon1x, 3, `${label} hitPolygon1x`);
  const depthAnchor1x = point(record.depthAnchor1x, `${label} depthAnchor1x`);
  const visibleBoundsPixels1x = parseVisibleBounds(record.visibleBoundsPixels1x, `${label} visibleBoundsPixels1x`);
  const shadow = parseShadow(record.shadow);
  const representations = parseRepresentations(
    record.representations,
    stableAssetId,
    textureKeys,
    publicUrls,
    expectedOrientation,
  );
  const canvas1x = requireOneXDimensions(representations);
  if (!sameTuple(canvas1x, [256, 205])) throw new Error(`${label} must use the 256x205 1x canvas.`);
  assertPointInsideCanvas(origin1x, canvas1x, `${label} origin1x`);
  assertPointInsideCanvas(depthAnchor1x, canvas1x, `${label} depthAnchor1x`);
  for (const pointValue of hitPolygon1x) assertPointInsideCanvas(pointValue, canvas1x, `${label} hitPolygon1x`);
  assertPointInsideCanvas(shadow.centerPixels1x, canvas1x, `${label} shadow centerPixels1x`);
  assertVisibleBoundsInsideCanvas(visibleBoundsPixels1x, canvas1x, label);
  const mountBays1x = isRack
    ? parseRackMountBays(record.mountBays1x, origin1x, canvas1x, `${label} mountBays1x`)
    : undefined;
  const foregroundRepresentations = isRack
    ? parseRepresentations(
        record.foregroundRepresentations,
        `${stableAssetId}/foreground-frame`,
        textureKeys,
        publicUrls,
        expectedOrientation,
      )
    : undefined;
  if (foregroundRepresentations !== undefined && !sameTuple(requireOneXDimensions(foregroundRepresentations), canvas1x)) {
    throw new Error(`${label} foreground frame must use the same full canvas as the rack body.`);
  }
  return {
    orientation: expectedOrientation,
    origin1x,
    hitPolygon1x,
    depthAnchor1x,
    visibleBoundsPixels1x,
    shadow,
    representations,
    ...(mountBays1x === undefined ? {} : { mountBays1x }),
    ...(foregroundRepresentations === undefined ? {} : { foregroundRepresentations }),
  };
}

function parseRackMountBays(
  value: unknown,
  origin1x: PointTuple,
  canvas1x: readonly [number, number],
  label: string,
): readonly RackMountBayManifestEntry[] {
  const values = array(value, label);
  if (values.length === 0) throw new Error(`${label} must contain at least one rack mount bay.`);
  return values.map((entry, index) => {
    const record = object(entry, `${label}[${index}]`);
    exactKeys(record, ['bayIndex', 'x', 'y', 'width', 'height'], `${label}[${index}]`);
    const bayIndex = integer(record.bayIndex, `${label}[${index}].bayIndex`);
    if (bayIndex !== index) throw new Error(`${label} bayIndex values must be contiguous from zero.`);
    const result = {
      bayIndex,
      x: finiteNumber(record.x, `${label}[${index}].x`),
      y: finiteNumber(record.y, `${label}[${index}].y`),
      width: finiteNumber(record.width, `${label}[${index}].width`),
      height: finiteNumber(record.height, `${label}[${index}].height`),
    };
    if (result.width <= 0 || result.height <= 0) throw new Error(`${label}[${index}] must have positive dimensions.`);
    const canvasX = origin1x[0] + result.x;
    const canvasY = origin1x[1] + result.y;
    if (canvasX < 0 || canvasY < 0 || canvasX + result.width > canvas1x[0] || canvasY + result.height > canvas1x[1]) {
      throw new Error(`${label}[${index}] must stay inside the rack canvas after applying its world origin.`);
    }
    return result;
  });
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
  exactKeys(record, ['visualKey', 'stableAssetId', 'representations', 'rackFaceplateProfiles'], `server asset '${expectedVisualKey}'`);
  literal(record.visualKey, expectedVisualKey, 'server asset visualKey');
  const stableAssetId = parseStableAssetId(record.stableAssetId, 'server asset stableAssetId');
  const representations = parseRepresentations(record.representations, stableAssetId, textureKeys, publicUrls);
  if (!sameTuple(requireOneXDimensions(representations), [128, 64])) throw new Error(`Server asset '${expectedVisualKey}' must use the 128x64 1x canvas.`);
  const profileValues = array(record.rackFaceplateProfiles, `server asset '${expectedVisualKey}' rackFaceplateProfiles`);
  if (profileValues.length === 0) throw new Error(`Server asset '${expectedVisualKey}' must provide rack-native faceplate profiles.`);
  const profileKeys = new Set<string>();
  const rackFaceplateProfiles = profileValues.map((value, index): ServerRackFaceplateProfileManifestEntry => {
    const label = `server asset '${expectedVisualKey}' rackFaceplateProfiles[${index}]`;
    const profileRecord = object(value, label);
    exactKeys(profileRecord, [
      'rackVisualKey',
      'mountProfileId',
      'authoredRequiredU',
      'referenceBayCapacityU',
      'referenceBayIndex',
      'orientation',
      'referenceOccupiedBounds1x',
      'imageOffsetFromOccupiedBounds1x',
      'representations',
    ], label);
    const rackVisualKey = oneOf(
      profileRecord.rackVisualKey,
      RACK_FACEPLATE_PROFILE_RACK_VISUAL_KEYS,
      `${label}.rackVisualKey`,
    );
    const authoredRequiredU = integer(profileRecord.authoredRequiredU, `${label}.authoredRequiredU`);
    const referenceBayCapacityU = integer(profileRecord.referenceBayCapacityU, `${label}.referenceBayCapacityU`);
    const referenceBayIndex = integer(profileRecord.referenceBayIndex, `${label}.referenceBayIndex`);
    if (authoredRequiredU <= 0) throw new Error(`${label}.authoredRequiredU must be a positive integer.`);
    if (referenceBayCapacityU <= 0) throw new Error(`${label}.referenceBayCapacityU must be a positive integer.`);
    if (authoredRequiredU > referenceBayCapacityU) throw new Error(`${label}.authoredRequiredU cannot exceed its reference bay capacity.`);
    if (referenceBayIndex !== 0) throw new Error(`${label}.referenceBayIndex must be zero for visual-production-r01.`);
    const mountProfileId = nonEmptyString(profileRecord.mountProfileId, `${label}.mountProfileId`);
    const expectedMountProfileId = `${rackVisualKey}::bay-${referenceBayIndex}::${referenceBayCapacityU}u`;
    if (mountProfileId !== expectedMountProfileId) {
      throw new Error(`${label}.mountProfileId must be '${expectedMountProfileId}'.`);
    }
    const orientation = oneOf(profileRecord.orientation, PLACEABLE_ORIENTATIONS, `${label}.orientation`);
    const profileKey = `${rackVisualKey}:${orientation}`;
    if (profileKeys.has(profileKey)) throw new Error(`Duplicate rack faceplate profile '${profileKey}' for server asset '${expectedVisualKey}'.`);
    profileKeys.add(profileKey);
    const referenceOccupiedBounds1x = parseLogicalRectangle(
      profileRecord.referenceOccupiedBounds1x,
      `${label}.referenceOccupiedBounds1x`,
    );
    const imageOffsetFromOccupiedBounds1x = point(
      profileRecord.imageOffsetFromOccupiedBounds1x,
      `${label}.imageOffsetFromOccupiedBounds1x`,
    );
    const profileStableAssetId = `${stableAssetId}/rack-faceplate-profile/${rackVisualKey}`;
    const profileRepresentations = parseRepresentations(
      profileRecord.representations,
      profileStableAssetId,
      textureKeys,
      publicUrls,
      orientation,
    );
    return {
      rackVisualKey,
      mountProfileId,
      authoredRequiredU,
      referenceBayCapacityU,
      referenceBayIndex,
      orientation,
      referenceOccupiedBounds1x,
      imageOffsetFromOccupiedBounds1x,
      representations: profileRepresentations,
    };
  });
  const authoredRequiredUValues = new Set(rackFaceplateProfiles.map((profile) => profile.authoredRequiredU));
  if (authoredRequiredUValues.size !== 1) {
    throw new Error(`Server asset '${expectedVisualKey}' rack faceplate profiles must agree on authoredRequiredU.`);
  }
  const profilesByRack = new Map<RackFaceplateProfileRackVisualKey, ServerRackFaceplateProfileManifestEntry[]>();
  for (const profile of rackFaceplateProfiles) {
    const profiles = profilesByRack.get(profile.rackVisualKey) ?? [];
    profiles.push(profile);
    profilesByRack.set(profile.rackVisualKey, profiles);
  }
  for (const [rackVisualKey, profiles] of profilesByRack) {
    if (profiles.length !== PLACEABLE_ORIENTATIONS.length
      || PLACEABLE_ORIENTATIONS.some((orientation) => !profiles.some((profile) => profile.orientation === orientation))) {
      throw new Error(`Server asset '${expectedVisualKey}' rack profile '${rackVisualKey}' must provide o000 and o090.`);
    }
    if (new Set(profiles.map((profile) => profile.mountProfileId)).size !== 1
      || new Set(profiles.map((profile) => profile.referenceBayCapacityU)).size !== 1
      || new Set(profiles.map((profile) => profile.referenceBayIndex)).size !== 1) {
      throw new Error(`Server asset '${expectedVisualKey}' rack profile '${rackVisualKey}' directions must share one mount profile and reference bay.`);
    }
  }
  const expectedRackVisualKeys = EXPECTED_RACK_FACEPLATE_PROFILE_RACKS_BY_SERVER_VISUAL_KEY[expectedVisualKey];
  const actualRackVisualKeys = new Set(profilesByRack.keys());
  const missingRackVisualKeys = expectedRackVisualKeys.filter((rackVisualKey) => !actualRackVisualKeys.has(rackVisualKey));
  const unexpectedRackVisualKeys = [...actualRackVisualKeys].filter((rackVisualKey) => !expectedRackVisualKeys.includes(rackVisualKey));
  if (missingRackVisualKeys.length !== 0 || unexpectedRackVisualKeys.length !== 0) {
    throw new Error([
      `Server asset '${expectedVisualKey}' rack faceplate profile coverage is incomplete.`,
      `Missing: ${missingRackVisualKeys.join(', ') || 'none'}.`,
      `Unexpected: ${unexpectedRackVisualKeys.join(', ') || 'none'}.`,
    ].join(' '));
  }
  return {
    visualKey: expectedVisualKey,
    stableAssetId,
    representations,
    rackFaceplateProfiles,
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

function parseRepresentations(
  value: unknown,
  stableId: string,
  textureKeys: Set<string>,
  publicUrls: Set<string>,
  orientation?: PlaceableOrientation,
): readonly VisualProductionRepresentation[] {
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
    const expectedTextureKey = `llm.visual::${stableId}::visual-production-r01::${orientation === undefined ? '' : `${orientation}::`}${resolution}`;
    if (!TEXTURE_KEY.test(textureKey) || textureKey !== expectedTextureKey) throw new Error(`Invalid visual-production texture key '${textureKey}'.`);
    textureKeys.add(textureKey);
    const publicUrl = nonEmptyString(record.publicUrl, 'representation.publicUrl');
    if (!PUBLIC_URL.test(publicUrl) || publicUrl.includes('..') || publicUrl.includes('master')) throw new Error(`Invalid runtime public URL '${publicUrl}'.`);
    const sharedItemAtlasPage = publicUrl.startsWith('/assets/runtime/item-atlas/');
    if (!sharedItemAtlasPage && publicUrls.has(publicUrl)) throw new Error(`Runtime public URL collision '${publicUrl}'.`);
    if (!sharedItemAtlasPage) publicUrls.add(publicUrl);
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

function requiredRackForegroundRepresentations(
  orientation: PlaceableOrientationManifestEntry,
  visualKey: string,
): readonly VisualProductionRepresentation[] {
  if (orientation.foregroundRepresentations === undefined) {
    throw new Error(`Visual-production rack '${visualKey}' ${orientation.orientation} is missing its foreground frame.`);
  }
  return orientation.foregroundRepresentations;
}

function requireOneXDimensions(representations: readonly VisualProductionRepresentation[]): readonly [number, number] {
  const representation = representations.find((candidate) => candidate.resolution === '1x');
  if (representation === undefined) throw new Error('Missing 1x visual-production representation.');
  return representation.dimensions;
}

function parseVisibleBounds(value: unknown, label: string): PlaceableOrientationManifestEntry['visibleBoundsPixels1x'] {
  const record = object(value, label);
  exactKeys(record, ['x', 'y', 'width', 'height'], label);
  const bounds = {
    x: finiteNumber(record.x, `${label}.x`),
    y: finiteNumber(record.y, `${label}.y`),
    width: finiteNumber(record.width, `${label}.width`),
    height: finiteNumber(record.height, `${label}.height`),
  };
  if (bounds.x < 0 || bounds.y < 0 || bounds.width <= 0 || bounds.height <= 0) {
    throw new Error(`${label} must be a positive rectangle inside its canvas.`);
  }
  return bounds;
}

function parseLogicalRectangle(value: unknown, label: string): LogicalRectangle1x {
  const record = object(value, label);
  exactKeys(record, ['x', 'y', 'width', 'height'], label);
  const rectangle = {
    x: finiteNumber(record.x, `${label}.x`),
    y: finiteNumber(record.y, `${label}.y`),
    width: finiteNumber(record.width, `${label}.width`),
    height: finiteNumber(record.height, `${label}.height`),
  };
  if (rectangle.width <= 0 || rectangle.height <= 0) {
    throw new Error(`${label} width and height must be positive.`);
  }
  return rectangle;
}

function assertVisibleBoundsInsideCanvas(
  bounds: PlaceableOrientationManifestEntry['visibleBoundsPixels1x'],
  canvas: readonly [number, number],
  label: string,
): void {
  if (bounds.x + bounds.width > canvas[0] || bounds.y + bounds.height > canvas[1]) {
    throw new Error(`${label} visible bounds must stay inside the ${canvas[0]}x${canvas[1]} canvas.`);
  }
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
