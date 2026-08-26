import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const FACILITY_TILE_ATLAS_MANIFEST_URL = '/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json';
export const FACILITY_TILE_ATLAS_MANIFEST_CACHE_KEY = 'llm.facility-tile-atlas::manifest::facility-tile-atlas-r11';
export const FACILITY_TILE_ATLAS_MANIFEST_SHA256 = '763CA758DDF3EC4660BE128F67EA4BFC144D26C15ACE2C088998F264383BED18';
export const FACILITY_TILE_ATLAS_PACKAGE_REGISTRY_KEY = 'facility-tile-atlas-runtime-package';

export const FACILITY_TILE_FRAME_NAMES = [
  'floor-a',
  'floor-b',
  'floor-cable',
  'rear-wall-x',
  'rear-wall-x-accent',
  'rear-wall-x-terracotta',
  'rear-wall-y',
  'rear-wall-y-accent',
  'rear-wall-y-terracotta',
  'rear-corner',
  'rear-window-y-left',
  'rear-window-y-right',
  'rear-window-y-ocean-porthole-left',
  'rear-window-y-ocean-porthole-right',
  'rear-window-y-ocean-oval-left',
  'rear-window-y-ocean-oval-right',
  'rear-window-y-ocean-observation-left',
  'rear-window-y-ocean-observation-right',
  'rear-window-y-space-angular-left',
  'rear-window-y-space-angular-right',
  'rear-window-y-space-round-left',
  'rear-window-y-space-round-right',
  'rear-window-y-space-panoramic-left',
  'rear-window-y-space-panoramic-right',
  'front-plinth-x',
  'front-plinth-y',
  'front-corner',
] as const;

export const FACILITY_TILE_REAR_FRAME_NAMES = [
  'rear-wall-x',
  'rear-wall-x-accent',
  'rear-wall-x-terracotta',
  'rear-wall-y',
  'rear-wall-y-accent',
  'rear-wall-y-terracotta',
  'rear-corner',
  'rear-window-y-left',
  'rear-window-y-right',
  'rear-window-y-ocean-porthole-left',
  'rear-window-y-ocean-porthole-right',
  'rear-window-y-ocean-oval-left',
  'rear-window-y-ocean-oval-right',
  'rear-window-y-ocean-observation-left',
  'rear-window-y-ocean-observation-right',
  'rear-window-y-space-angular-left',
  'rear-window-y-space-angular-right',
  'rear-window-y-space-round-left',
  'rear-window-y-space-round-right',
  'rear-window-y-space-panoramic-left',
  'rear-window-y-space-panoramic-right',
] as const;

export const FACILITY_TILE_FRONT_FRAME_NAMES = [
  'front-plinth-x',
  'front-plinth-y',
  'front-corner',
] as const;

export const FACILITY_TILE_BOUNDARY_FRAME_NAMES = [
  ...FACILITY_TILE_REAR_FRAME_NAMES,
  ...FACILITY_TILE_FRONT_FRAME_NAMES,
] as const;

export const FACILITY_TILE_VISUAL_KEYS = [
  'home',
  'starter-office',
  'expansion-office',
  'data-center',
  'ocean-facility',
  'space-facility',
] as const;

export const FACILITY_TILE_WINDOW_PAIRS = [
  ['rear-window-y-left', 'rear-window-y-right'],
  ['rear-window-y-ocean-porthole-left', 'rear-window-y-ocean-porthole-right'],
  ['rear-window-y-ocean-oval-left', 'rear-window-y-ocean-oval-right'],
  ['rear-window-y-ocean-observation-left', 'rear-window-y-ocean-observation-right'],
  ['rear-window-y-space-angular-left', 'rear-window-y-space-angular-right'],
  ['rear-window-y-space-round-left', 'rear-window-y-space-round-right'],
  ['rear-window-y-space-panoramic-left', 'rear-window-y-space-panoramic-right'],
] as const;

export type FacilityTileFrameName = typeof FACILITY_TILE_FRAME_NAMES[number];
export type FacilityTileVisualKey = typeof FACILITY_TILE_VISUAL_KEYS[number];
export type FacilityTileAtlasFrameName = `${FacilityTileVisualKey}/${FacilityTileFrameName}`;
export type FacilityFloorFrameName = Extract<FacilityTileFrameName, 'floor-a' | 'floor-b' | 'floor-cable'>;
export type FacilityTileWindowPair = typeof FACILITY_TILE_WINDOW_PAIRS[number];

export interface FacilityTileAtlasFrameRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FacilityTileAtlasFrame {
  readonly frameName: FacilityTileAtlasFrameName;
  readonly frame: FacilityTileAtlasFrameRect;
  readonly trimmed: true;
  readonly spriteSourceSize: FacilityTileAtlasFrameRect;
  readonly sourceSize: readonly [number, number];
}

export interface FacilityTileAtlasRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly imageUrl: string;
  readonly imageFormat: 'lossless-webp' | 'png';
  readonly atlasUrl: string;
  readonly imageSha256: string;
  readonly imageRgbaSha256: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
  readonly paddingPixels: 2 | 4;
  readonly frames: Readonly<Record<FacilityTileFrameName, FacilityTileAtlasFrame>>;
}

export interface FacilityTileAtlasAsset {
  readonly visualKey: FacilityTileVisualKey;
  readonly stableAssetId: `facility-atlas/${FacilityTileVisualKey}`;
  readonly layoutStyle: FacilityTileAtlasLayoutStyle;
  readonly representations: readonly [FacilityTileAtlasRepresentation, FacilityTileAtlasRepresentation];
}

export interface FacilityTileAtlasLayoutStyle {
  readonly variantSeed: string;
  readonly floorFrames: readonly FacilityFloorFrameName[];
  readonly floorVariantBlockSize?: readonly [number, number];
  readonly fixedFixtureFloorFrames?: {
    readonly founderWorkstation: FacilityFloorFrameName;
    readonly serverRack: FacilityFloorFrameName;
  };
  readonly rearWallXFrames: readonly Extract<FacilityTileFrameName, 'rear-wall-x' | 'rear-wall-x-accent' | 'rear-wall-x-terracotta'>[];
  readonly rearWallYFrames: readonly Extract<FacilityTileFrameName, 'rear-wall-y' | 'rear-wall-y-accent' | 'rear-wall-y-terracotta'>[];
  readonly rearCornerFrame: 'rear-corner';
  readonly rightWallWindowPairs: readonly FacilityTileWindowPair[];
}

export interface FacilityTileAtlasPackage {
  readonly schemaVersion: '1.1.0';
  readonly recordType: 'facility-tile-atlas-runtime-package';
  readonly packageRevision: 'facility-tile-atlas-r11';
  readonly status: 'runtime-optimized';
  readonly authoritySha256: string;
  readonly sourcePackage: {
    readonly packageRevision: 'facility-tile-atlas-r10';
    readonly manifestSha256: '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E';
  };
  readonly optimization: {
    readonly sharedAtlasCountPerResolution: 1;
    readonly sourceFrameCount: 162;
    readonly uniqueTrimmedRectCount: 61;
    readonly logicalPadding1x: 2;
  };
  readonly projection: {
    readonly tileBasis1x: readonly [64, 32];
    readonly sourceBasis1x: readonly [readonly [32, -16], readonly [-32, -16]];
    readonly runtimeBasis1x: readonly [readonly [32, 16], readonly [-32, 16]];
    readonly framePixels1x: readonly [160, 160];
    readonly origin1x: readonly [number, number];
    readonly bodyShadowBaked: false;
    readonly visualMetrics: {
      readonly homeWallHeightWorld: number;
      readonly characterStandingHeightWorld: number;
      readonly homeWallToCharacterRatio: number;
      readonly homeWallProjectedVerticalRise1x: number;
    };
    readonly materialRoles: {
      readonly exposedBase: {
        readonly id: 'exposed-base';
        readonly paletteKey: 'near-black-graphite';
        readonly paletteHex: '#030405';
        readonly targetParts: readonly ['floor-base', 'front-plinth-body'];
      };
    };
    readonly surfaceOwnership: {
      readonly floor: 'exclusive-composited';
      readonly rear: {
        readonly strategy: 'under-floor-composite';
        readonly frames: typeof FACILITY_TILE_REAR_FRAME_NAMES;
      };
      readonly front: {
        readonly strategy: 'alpha-disjoint-world-depth';
        readonly frames: typeof FACILITY_TILE_FRONT_FRAME_NAMES;
      };
    };
  };
  readonly atlases: readonly FacilityTileAtlasAsset[];
  readonly atlasesByVisualKey: Readonly<Record<FacilityTileVisualKey, FacilityTileAtlasAsset>>;
}

export interface FacilityTileAtlasPreloadEntry {
  readonly key: string;
  readonly imageUrl: string;
  readonly imageFormat: 'lossless-webp' | 'png';
  readonly atlasUrl: string;
  readonly imageBinaryKey: string;
  readonly atlasTextKey: string;
  readonly imageSha256: string;
  readonly imageRgbaSha256: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
  readonly paddingPixels: 2 | 4;
  readonly frames: Readonly<Record<FacilityTileAtlasFrameName, FacilityTileAtlasFrame>>;
}

export interface FacilityTileAtlasPreloadPlan {
  readonly atlases: readonly FacilityTileAtlasPreloadEntry[];
}

export interface LoadedFacilityTileAtlasTexture {
  readonly dimensions: readonly [number, number];
  readonly frames: Readonly<Record<string, Omit<FacilityTileAtlasFrame, 'frameName'> | undefined>>;
}

export function parseFacilityTileAtlasPackage(value: unknown): FacilityTileAtlasPackage {
  const root = object(value, 'facility tile atlas manifest');
  exactKeys(root, [
    'schemaVersion',
    'recordType',
    'packageRevision',
    'status',
    'authoritySha256',
    'sourcePackage',
    'optimization',
    'projection',
    'atlases',
  ], 'facility tile atlas manifest');
  literal(root.schemaVersion, '1.1.0', 'schemaVersion');
  literal(root.recordType, 'facility-tile-atlas-runtime-package', 'recordType');
  literal(root.packageRevision, 'facility-tile-atlas-r11', 'packageRevision');
  literal(root.status, 'runtime-optimized', 'status');
  const authoritySha256 = sha256(root.authoritySha256, 'authoritySha256');
  const sourcePackage = parseSourcePackage(root.sourcePackage);
  const optimization = parseOptimization(root.optimization);
  const projection = parseProjection(root.projection);
  if (!Array.isArray(root.atlases)) throw new Error('Facility tile atlases must be an array.');
  const parsed = root.atlases.map((entry, index) => parseAtlas(entry, projection.framePixels1x, `atlases[${index}]`));
  const atlasesByVisualKey = Object.fromEntries(parsed.map((entry) => [entry.visualKey, entry])) as Record<FacilityTileVisualKey, FacilityTileAtlasAsset>;
  if (parsed.length !== FACILITY_TILE_VISUAL_KEYS.length
    || FACILITY_TILE_VISUAL_KEYS.some((visualKey) => atlasesByVisualKey[visualKey] === undefined)) {
    throw new Error(`Facility tile atlas package must contain exactly: ${FACILITY_TILE_VISUAL_KEYS.join(', ')}.`);
  }
  if (new Set(parsed.map((entry) => entry.visualKey)).size !== parsed.length) throw new Error('Facility tile atlas visual keys must be unique.');
  assertFacilityLayoutProfiles(atlasesByVisualKey);
  assertSharedAtlasRepresentations(parsed, optimization);
  return {
    schemaVersion: '1.1.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r11',
    status: 'runtime-optimized',
    authoritySha256,
    sourcePackage,
    optimization,
    projection,
    atlases: Object.freeze(parsed),
    atlasesByVisualKey: Object.freeze(atlasesByVisualKey),
  };
}

function parseSourcePackage(value: unknown): FacilityTileAtlasPackage['sourcePackage'] {
  const source = object(value, 'facility tile atlas sourcePackage');
  exactKeys(source, ['packageRevision', 'manifestSha256'], 'facility tile atlas sourcePackage');
  literal(source.packageRevision, 'facility-tile-atlas-r10', 'sourcePackage.packageRevision');
  literal(
    source.manifestSha256,
    '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E',
    'sourcePackage.manifestSha256',
  );
  return {
    packageRevision: 'facility-tile-atlas-r10',
    manifestSha256: '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E',
  };
}

function parseOptimization(value: unknown): FacilityTileAtlasPackage['optimization'] {
  const optimization = object(value, 'facility tile atlas optimization');
  exactKeys(optimization, [
    'sharedAtlasCountPerResolution',
    'sourceFrameCount',
    'uniqueTrimmedRectCount',
    'logicalPadding1x',
  ], 'facility tile atlas optimization');
  literal(optimization.sharedAtlasCountPerResolution, 1, 'optimization.sharedAtlasCountPerResolution');
  literal(optimization.sourceFrameCount, 162, 'optimization.sourceFrameCount');
  literal(optimization.uniqueTrimmedRectCount, 61, 'optimization.uniqueTrimmedRectCount');
  literal(optimization.logicalPadding1x, 2, 'optimization.logicalPadding1x');
  return {
    sharedAtlasCountPerResolution: 1,
    sourceFrameCount: 162,
    uniqueTrimmedRectCount: 61,
    logicalPadding1x: 2,
  };
}

function assertSharedAtlasRepresentations(
  atlases: readonly FacilityTileAtlasAsset[],
  optimization: FacilityTileAtlasPackage['optimization'],
): void {
  for (const resolution of ['1x', '2x'] as const) {
    const representations = atlases.map((atlas) => resolveRepresentation(atlas, resolution));
    const first = representations[0]!;
    const commonIdentity = (representation: FacilityTileAtlasRepresentation) => JSON.stringify({
      textureKey: representation.textureKey,
      imageUrl: representation.imageUrl,
      imageFormat: representation.imageFormat,
      atlasUrl: representation.atlasUrl,
      imageSha256: representation.imageSha256,
      imageRgbaSha256: representation.imageRgbaSha256,
      atlasSha256: representation.atlasSha256,
      dimensions: representation.dimensions,
      paddingPixels: representation.paddingPixels,
    });
    if (representations.some((representation) => commonIdentity(representation) !== commonIdentity(first))) {
      throw new Error(`R11 ${resolution} facilities must share one exact atlas representation.`);
    }

    const frames = representations.flatMap((representation) => Object.values(representation.frames));
    if (frames.length !== optimization.sourceFrameCount
      || new Set(frames.map((frame) => frame.frameName)).size !== optimization.sourceFrameCount) {
      throw new Error(`R11 ${resolution} must expose exactly ${optimization.sourceFrameCount} unique namespaced frames.`);
    }
    const framesByRect = new Map<string, FacilityTileAtlasFrame[]>();
    for (const frame of frames) {
      const rectKey = JSON.stringify(frame.frame);
      const aliases = framesByRect.get(rectKey) ?? [];
      aliases.push(frame);
      framesByRect.set(rectKey, aliases);
    }
    if (framesByRect.size !== optimization.uniqueTrimmedRectCount) {
      throw new Error(`R11 ${resolution} must pack exactly ${optimization.uniqueTrimmedRectCount} unique trim rectangles.`);
    }
    for (const aliases of framesByRect.values()) {
      const firstAlias = aliases[0]!;
      if (aliases.some((alias) => JSON.stringify(alias.spriteSourceSize) !== JSON.stringify(firstAlias.spriteSourceSize)
        || JSON.stringify(alias.sourceSize) !== JSON.stringify(firstAlias.sourceSize))) {
        throw new Error('R11 aliases may share a packed rectangle only when their trim offsets match.');
      }
    }
  }

  for (const atlas of atlases) {
    const oneX = resolveRepresentation(atlas, '1x');
    const twoX = resolveRepresentation(atlas, '2x');
    for (const logicalFrame of FACILITY_TILE_FRAME_NAMES) {
      const first = oneX.frames[logicalFrame];
      const second = twoX.frames[logicalFrame];
      if (second.frameName !== first.frameName
        || !sameTuple(second.sourceSize, first.sourceSize.map((value) => value * 2))) {
        throw new Error(`R11 frame metadata drifts between 1x and 2x for '${atlas.visualKey}/${logicalFrame}'.`);
      }
    }
  }
}

function assertFacilityLayoutProfiles(
  atlasesByVisualKey: Readonly<Record<FacilityTileVisualKey, FacilityTileAtlasAsset>>,
): void {
  const home = atlasesByVisualKey.home.layoutStyle;
  const basePair = FACILITY_TILE_WINDOW_PAIRS[0];
  if (home.variantSeed !== 'home-seamless-window-cap-r09'
    || JSON.stringify(home.floorFrames) !== '["floor-cable"]'
    || home.floorVariantBlockSize !== undefined
    || JSON.stringify(home.fixedFixtureFloorFrames) !== '{"founderWorkstation":"floor-b","serverRack":"floor-a"}'
    || JSON.stringify(home.rearWallXFrames) !== '["rear-wall-x"]'
    || JSON.stringify(home.rearWallYFrames) !== '["rear-wall-y"]'
    || JSON.stringify(home.rightWallWindowPairs) !== JSON.stringify([basePair])) {
    throw new Error('R10 home must preserve its R09 wood floor, fixed-fixture floor zones, beige-only wall profile, and seamless depth-layered open window profile.');
  }
  const profiles: Readonly<Record<Exclude<FacilityTileVisualKey, 'home'>, {
    readonly variantSeed: string;
    readonly rightWallWindowPairs: readonly FacilityTileWindowPair[];
  }>> = {
    'starter-office': {
      variantSeed: 'modern-white-office-r10',
      rightWallWindowPairs: [basePair, basePair],
    },
    'expansion-office': {
      variantSeed: 'modern-white-office-r10',
      rightWallWindowPairs: [basePair, basePair, basePair, basePair],
    },
    'data-center': {
      variantSeed: 'data-center-sealed-white-r10',
      rightWallWindowPairs: [],
    },
    'ocean-facility': {
      variantSeed: 'ocean-facility-teal-r10',
      rightWallWindowPairs: [
        FACILITY_TILE_WINDOW_PAIRS[1],
        FACILITY_TILE_WINDOW_PAIRS[2],
        FACILITY_TILE_WINDOW_PAIRS[3],
      ],
    },
    'space-facility': {
      variantSeed: 'space-facility-hull-r10',
      rightWallWindowPairs: [
        FACILITY_TILE_WINDOW_PAIRS[4],
        FACILITY_TILE_WINDOW_PAIRS[5],
        FACILITY_TILE_WINDOW_PAIRS[6],
      ],
    },
  };
  for (const [visualKey, profile] of Object.entries(profiles) as [Exclude<FacilityTileVisualKey, 'home'>, typeof profiles[Exclude<FacilityTileVisualKey, 'home'>]][]) {
    const style = atlasesByVisualKey[visualKey].layoutStyle;
    if (style.variantSeed !== profile.variantSeed
      || style.floorVariantBlockSize !== undefined
      || style.fixedFixtureFloorFrames !== undefined
      || JSON.stringify(style.floorFrames) !== '["floor-a","floor-b","floor-cable"]'
      || JSON.stringify(style.rearWallXFrames) !== '["rear-wall-x"]'
      || JSON.stringify(style.rearWallYFrames) !== '["rear-wall-y"]'
      || JSON.stringify(style.rightWallWindowPairs) !== JSON.stringify(profile.rightWallWindowPairs)) {
      throw new Error(`R10 ${visualKey} theme profile is incomplete or has an invalid window sequence.`);
    }
  }
}

export function createFacilityTileAtlasPreloadPlan(
  runtimePackage: FacilityTileAtlasPackage,
  resolution: RuntimeAssetResolution,
): FacilityTileAtlasPreloadPlan {
  const representations = FACILITY_TILE_VISUAL_KEYS.map((visualKey) => (
    resolveRepresentation(runtimePackage.atlasesByVisualKey[visualKey], resolution)
  ));
  const representation = representations[0]!;
  const frames = Object.fromEntries(representations.flatMap((entry) => (
    Object.values(entry.frames).map((frame) => [frame.frameName, frame] as const)
  ))) as Record<FacilityTileAtlasFrameName, FacilityTileAtlasFrame>;
  return {
    atlases: [{
      key: representation.textureKey,
      imageUrl: representation.imageUrl,
      imageFormat: representation.imageFormat,
      atlasUrl: representation.atlasUrl,
      imageBinaryKey: `${representation.textureKey}::integrity-image`,
      atlasTextKey: `${representation.textureKey}::integrity-atlas`,
      imageSha256: representation.imageSha256,
      imageRgbaSha256: representation.imageRgbaSha256,
      atlasSha256: representation.atlasSha256,
      dimensions: representation.dimensions,
      paddingPixels: representation.paddingPixels,
      frames,
    }],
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
    for (const [frameName, expected] of Object.entries(atlas.frames) as [FacilityTileAtlasFrameName, FacilityTileAtlasFrame][]) {
      const actual = texture.frames[frameName];
      if (actual === undefined) throw new Error(`${atlas.key} is missing required '${frameName}' frame.`);
      if (!sameRect(actual.frame, expected.frame)
        || actual.trimmed !== true
        || !sameRect(actual.spriteSourceSize, expected.spriteSourceSize)
        || !sameTuple(actual.sourceSize, expected.sourceSize)) {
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

export function resolveFacilityTileAtlasFrameName(
  representation: FacilityTileAtlasRepresentation,
  logicalFrame: FacilityTileFrameName,
): FacilityTileAtlasFrameName {
  return representation.frames[logicalFrame].frameName;
}

function parseProjection(value: unknown): FacilityTileAtlasPackage['projection'] {
  const record = object(value, 'facility tile atlas projection');
  exactKeys(record, ['tileBasis1x', 'sourceBasis1x', 'runtimeBasis1x', 'framePixels1x', 'origin1x', 'bodyShadowBaked', 'visualMetrics', 'materialRoles', 'surfaceOwnership'], 'facility tile atlas projection');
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
  const visualMetrics = parseVisualMetrics(record.visualMetrics);
  const materialRoles = parseMaterialRoles(record.materialRoles);
  const surfaceOwnership = parseSurfaceOwnership(record.surfaceOwnership);
  return {
    tileBasis1x: [64, 32],
    sourceBasis1x: [[32, -16], [-32, -16]],
    runtimeBasis1x: [[32, 16], [-32, 16]],
    framePixels1x: [160, 160],
    origin1x,
    bodyShadowBaked: false,
    visualMetrics,
    materialRoles,
    surfaceOwnership,
  };
}

function parseVisualMetrics(value: unknown): FacilityTileAtlasPackage['projection']['visualMetrics'] {
  const metrics = object(value, 'facility tile atlas visualMetrics');
  exactKeys(metrics, [
    'homeWallHeightWorld',
    'characterStandingHeightWorld',
    'homeWallToCharacterRatio',
    'homeWallProjectedVerticalRise1x',
  ], 'facility tile atlas visualMetrics');
  const homeWallHeightWorld = finiteNumber(metrics.homeWallHeightWorld, 'homeWallHeightWorld');
  const characterStandingHeightWorld = finiteNumber(metrics.characterStandingHeightWorld, 'characterStandingHeightWorld');
  const homeWallToCharacterRatio = finiteNumber(metrics.homeWallToCharacterRatio, 'homeWallToCharacterRatio');
  const homeWallProjectedVerticalRise1x = finiteNumber(
    metrics.homeWallProjectedVerticalRise1x,
    'homeWallProjectedVerticalRise1x',
  );
  if (Math.abs(homeWallHeightWorld - 2.4) > 0.000001) throw new Error('Home wall world height must be 2.4.');
  if (homeWallToCharacterRatio < 1.17
    || Math.abs(homeWallToCharacterRatio - homeWallHeightWorld / characterStandingHeightWorld) > 0.000001) {
    throw new Error('Home wall-to-character ratio must preserve the approved taller residential wall scale.');
  }
  if (homeWallProjectedVerticalRise1x < 94) {
    throw new Error('Home wall projected vertical rise must exceed the standing character reference.');
  }
  return {
    homeWallHeightWorld,
    characterStandingHeightWorld,
    homeWallToCharacterRatio,
    homeWallProjectedVerticalRise1x,
  };
}

function parseSurfaceOwnership(value: unknown): FacilityTileAtlasPackage['projection']['surfaceOwnership'] {
  const ownership = object(value, 'surfaceOwnership');
  exactKeys(ownership, ['floor', 'rear', 'front'], 'surfaceOwnership');
  literal(ownership.floor, 'exclusive-composited', 'floor surface composited ownership');
  const rear = object(ownership.rear, 'rear surface ownership');
  exactKeys(rear, ['strategy', 'frames'], 'rear surface ownership');
  literal(rear.strategy, 'under-floor-composite', 'rear under-floor-composite strategy');
  if (!Array.isArray(rear.frames)
    || JSON.stringify(rear.frames) !== JSON.stringify(FACILITY_TILE_REAR_FRAME_NAMES)) {
    throw new Error(`Rear surface ownership frames must be exactly: ${FACILITY_TILE_REAR_FRAME_NAMES.join(', ')}.`);
  }
  const front = object(ownership.front, 'front surface ownership');
  exactKeys(front, ['strategy', 'frames'], 'front surface ownership');
  literal(front.strategy, 'alpha-disjoint-world-depth', 'front alpha-disjoint-world-depth strategy');
  if (!Array.isArray(front.frames)
    || JSON.stringify(front.frames) !== JSON.stringify(FACILITY_TILE_FRONT_FRAME_NAMES)) {
    throw new Error(`Front surface ownership frames must be exactly: ${FACILITY_TILE_FRONT_FRAME_NAMES.join(', ')}.`);
  }
  return {
    floor: 'exclusive-composited',
    rear: { strategy: 'under-floor-composite', frames: FACILITY_TILE_REAR_FRAME_NAMES },
    front: { strategy: 'alpha-disjoint-world-depth', frames: FACILITY_TILE_FRONT_FRAME_NAMES },
  };
}

function parseMaterialRoles(value: unknown): FacilityTileAtlasPackage['projection']['materialRoles'] {
  const roles = object(value, 'materialRoles');
  exactKeys(roles, ['exposedBase'], 'materialRoles');
  const exposedBase = object(roles.exposedBase, 'exposed base material role');
  exactKeys(exposedBase, ['id', 'paletteKey', 'paletteHex', 'targetParts'], 'exposed base material role');
  literal(exposedBase.id, 'exposed-base', 'exposed base material role id');
  literal(exposedBase.paletteKey, 'near-black-graphite', 'exposed base material role palette key');
  literal(exposedBase.paletteHex, '#030405', 'exposed base material role palette');
  if (!Array.isArray(exposedBase.targetParts)
    || JSON.stringify(exposedBase.targetParts) !== '["floor-base","front-plinth-body"]') {
    throw new Error('Exposed base material role target parts must be floor-base and front-plinth-body.');
  }
  return {
    exposedBase: {
      id: 'exposed-base',
      paletteKey: 'near-black-graphite',
      paletteHex: '#030405',
      targetParts: ['floor-base', 'front-plinth-body'],
    },
  };
}

function parseAtlas(value: unknown, framePixels1x: readonly [number, number], context: string): FacilityTileAtlasAsset {
  const record = object(value, context);
  exactKeys(record, ['visualKey', 'stableAssetId', 'layoutStyle', 'representations'], context);
  if (typeof record.visualKey !== 'string' || !FACILITY_TILE_VISUAL_KEYS.includes(record.visualKey as FacilityTileVisualKey)) throw new Error(`${context} has an unknown visualKey.`);
  const visualKey = record.visualKey as FacilityTileVisualKey;
  literal(record.stableAssetId, `facility-atlas/${visualKey}`, `${context}.stableAssetId`);
  const layoutStyle = parseLayoutStyle(record.layoutStyle, `${context}.layoutStyle`);
  if (!Array.isArray(record.representations) || record.representations.length !== 2) throw new Error(`${context} must provide 1x and 2x representations.`);
  const representations = record.representations.map((entry, index) => parseRepresentation(entry, framePixels1x, `${context}.representations[${index}]`));
  const oneX = representations.find((entry) => entry.resolution === '1x');
  const twoX = representations.find((entry) => entry.resolution === '2x');
  if (oneX === undefined || twoX === undefined) throw new Error(`${context} must provide unique 1x and 2x representations.`);
  for (const representation of representations) {
    const resolution = representation.resolution;
    const expectedTextureKey = `llm.visual::facility-atlas/shared::facility-tile-atlas-r11::${resolution}`;
    const expectedImageUrl = `/assets/runtime/facility-tile-atlas/r11/facility-tiles_${resolution}.${representation.imageFormat === 'lossless-webp' ? 'webp' : 'png'}`;
    const expectedAtlasUrl = `/assets/runtime/facility-tile-atlas/r11/facility-tiles_${resolution}.atlas.json`;
    if (representation.textureKey !== expectedTextureKey
      || representation.imageUrl !== expectedImageUrl
      || representation.atlasUrl !== expectedAtlasUrl) {
      throw new Error(`${context} must use only the shared R11 texture key and runtime URLs.`);
    }
  }
  for (const frameName of FACILITY_TILE_FRAME_NAMES) {
    const first = oneX.frames[frameName];
    const second = twoX.frames[frameName];
    if (first.frameName !== `${visualKey}/${frameName}` || second.frameName !== first.frameName) {
      throw new Error(`${context} must namespace '${frameName}' under '${visualKey}/'.`);
    }
  }
  return { visualKey, stableAssetId: `facility-atlas/${visualKey}`, layoutStyle, representations: [oneX, twoX] };
}

function parseLayoutStyle(value: unknown, context: string): FacilityTileAtlasLayoutStyle {
  const record = object(value, context);
  const requiredKeys = ['variantSeed', 'floorFrames', 'rearWallXFrames', 'rearWallYFrames', 'rearCornerFrame', 'rightWallWindowPairs'];
  const optionalKeys = [
    ...(record.floorVariantBlockSize === undefined ? [] : ['floorVariantBlockSize']),
    ...(record.fixedFixtureFloorFrames === undefined ? [] : ['fixedFixtureFloorFrames']),
  ];
  exactKeys(
    record,
    [...requiredKeys, ...optionalKeys],
    context,
  );
  const variantSeed = nonEmptyString(record.variantSeed, `${context}.variantSeed`);
  const floorFrames = frameList(record.floorFrames, ['floor-a', 'floor-b', 'floor-cable'], `${context}.floorFrames`);
  const floorVariantBlockSize = record.floorVariantBlockSize === undefined
    ? undefined
    : integerTuple(record.floorVariantBlockSize, `${context}.floorVariantBlockSize`);
  const fixedFixtureFloorFrames = record.fixedFixtureFloorFrames === undefined
    ? undefined
    : parseFixedFixtureFloorFrames(record.fixedFixtureFloorFrames, `${context}.fixedFixtureFloorFrames`);
  const rearWallXFrames = frameList(record.rearWallXFrames, ['rear-wall-x', 'rear-wall-x-accent', 'rear-wall-x-terracotta'], `${context}.rearWallXFrames`);
  const rearWallYFrames = frameList(record.rearWallYFrames, ['rear-wall-y', 'rear-wall-y-accent', 'rear-wall-y-terracotta'], `${context}.rearWallYFrames`);
  literal(record.rearCornerFrame, 'rear-corner', `${context}.rearCornerFrame`);
  const rightWallWindowPairs = windowPairList(record.rightWallWindowPairs, `${context}.rightWallWindowPairs`);
  return {
    variantSeed,
    floorFrames,
    ...(floorVariantBlockSize === undefined ? {} : { floorVariantBlockSize }),
    ...(fixedFixtureFloorFrames === undefined ? {} : { fixedFixtureFloorFrames }),
    rearWallXFrames,
    rearWallYFrames,
    rearCornerFrame: 'rear-corner',
    rightWallWindowPairs,
  };
}

function parseFixedFixtureFloorFrames(
  value: unknown,
  context: string,
): NonNullable<FacilityTileAtlasLayoutStyle['fixedFixtureFloorFrames']> {
  const record = object(value, context);
  exactKeys(record, ['founderWorkstation', 'serverRack'], context);
  const allowed = ['floor-a', 'floor-b', 'floor-cable'] as const;
  const frame = (entry: unknown, entryContext: string): FacilityFloorFrameName => {
    if (typeof entry !== 'string' || !allowed.includes(entry as FacilityFloorFrameName)) {
      throw new Error(`${entryContext} must be one of: ${allowed.join(', ')}.`);
    }
    return entry as FacilityFloorFrameName;
  };
  return {
    founderWorkstation: frame(record.founderWorkstation, `${context}.founderWorkstation`),
    serverRack: frame(record.serverRack, `${context}.serverRack`),
  };
}

function frameList<const T extends readonly string[]>(value: unknown, allowed: T, context: string): readonly T[number][] {
  if (!Array.isArray(value) || value.length === 0 || value.some((entry) => !allowed.includes(entry as never))) {
    throw new Error(`${context} must contain only: ${allowed.join(', ')}.`);
  }
  return value as readonly T[number][];
}

function windowPairList(value: unknown, context: string): readonly FacilityTileWindowPair[] {
  if (!Array.isArray(value)) throw new Error(`${context} must be an array of registered window pairs.`);
  return value.map((entry, index) => {
    if (!Array.isArray(entry) || entry.length !== 2) {
      throw new Error(`${context}[${index}] must contain exactly two window frames.`);
    }
    const accepted = FACILITY_TILE_WINDOW_PAIRS.find((pair) => JSON.stringify(pair) === JSON.stringify(entry));
    if (accepted === undefined) {
      throw new Error(`${context}[${index}] must be a registered left/right window pair.`);
    }
    return accepted;
  });
}

function parseRepresentation(value: unknown, framePixels1x: readonly [number, number], context: string): FacilityTileAtlasRepresentation {
  const record = object(value, context);
  exactKeys(record, [
    'resolution',
    'pixelScale',
    'textureKey',
    'imageUrl',
    'imageFormat',
    'atlasUrl',
    'imageSha256',
    'imageRgbaSha256',
    'atlasSha256',
    'dimensions',
    'paddingPixels',
    'frames',
  ], context);
  if (record.resolution !== '1x' && record.resolution !== '2x') throw new Error(`${context}.resolution must be 1x or 2x.`);
  const resolution = record.resolution;
  const pixelScale = resolution === '1x' ? 1 : 2;
  literal(record.pixelScale, pixelScale, `${context}.pixelScale`);
  const textureKey = nonEmptyString(record.textureKey, `${context}.textureKey`);
  if (record.imageFormat !== 'lossless-webp' && record.imageFormat !== 'png') {
    throw new Error(`${context}.imageFormat must be lossless-webp or png.`);
  }
  const imageFormat = record.imageFormat;
  const imageUrl = publicUrl(record.imageUrl, imageFormat === 'lossless-webp' ? '.webp' : '.png', `${context}.imageUrl`);
  const atlasUrl = publicUrl(record.atlasUrl, '.atlas.json', `${context}.atlasUrl`);
  const imageSha256 = sha256(record.imageSha256, `${context}.imageSha256`);
  const imageRgbaSha256 = sha256(record.imageRgbaSha256, `${context}.imageRgbaSha256`);
  const atlasSha256 = sha256(record.atlasSha256, `${context}.atlasSha256`);
  const dimensions = integerTuple(record.dimensions, `${context}.dimensions`);
  if (!sameTuple(dimensions, [512 * pixelScale, 512 * pixelScale])) {
    throw new Error(`${context}.dimensions must fit the accepted shared R11 atlas budget.`);
  }
  const paddingPixels = 2 * pixelScale as 2 | 4;
  literal(record.paddingPixels, paddingPixels, `${context}.paddingPixels`);
  const framesRecord = object(record.frames, `${context}.frames`);
  exactKeys(framesRecord, [...FACILITY_TILE_FRAME_NAMES], `${context}.frames`);
  const frames = Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName) => {
    const frameRecord = object(framesRecord[frameName], `${context}.frames.${frameName}`);
    exactKeys(frameRecord, [
      'frameName',
      'frame',
      'trimmed',
      'spriteSourceSize',
      'sourceSize',
    ], `${context}.frames.${frameName}`);
    const frameNameValue = nonEmptyString(frameRecord.frameName, `${context}.frames.${frameName}.frameName`);
    if (!frameNameValue.endsWith(`/${frameName}`)) {
      throw new Error(`${context}.frames.${frameName}.frameName must end with its logical frame name.`);
    }
    literal(frameRecord.trimmed, true, `${context}.frames.${frameName}.trimmed`);
    const frame = parseFrameRect(frameRecord.frame, `${context}.frames.${frameName}.frame`);
    const spriteSourceSize = parseFrameRect(
      frameRecord.spriteSourceSize,
      `${context}.frames.${frameName}.spriteSourceSize`,
    );
    const sourceSize = integerTuple(frameRecord.sourceSize, `${context}.frames.${frameName}.sourceSize`);
    if (!sameTuple(sourceSize, framePixels1x.map((dimension) => dimension * pixelScale))) {
      throw new Error(`${context}.frames.${frameName}.sourceSize must preserve the logical canvas.`);
    }
    if (frame.x + frame.width > dimensions[0] || frame.y + frame.height > dimensions[1]) throw new Error(`${context} frame '${frameName}' exceeds atlas dimensions.`);
    if (frame.width !== spriteSourceSize.width || frame.height !== spriteSourceSize.height
      || spriteSourceSize.x + spriteSourceSize.width > sourceSize[0]
      || spriteSourceSize.y + spriteSourceSize.height > sourceSize[1]) {
      throw new Error(`${context}.frames.${frameName} has invalid trim metadata.`);
    }
    if (spriteSourceSize.x === 0
      && spriteSourceSize.y === 0
      && spriteSourceSize.width === sourceSize[0]
      && spriteSourceSize.height === sourceSize[1]) {
      throw new Error(`${context}.frames.${frameName} must remove transparent canvas margins.`);
    }
    return [frameName, {
      frameName: frameNameValue as FacilityTileAtlasFrameName,
      frame,
      trimmed: true,
      spriteSourceSize,
      sourceSize,
    }];
  })) as Record<FacilityTileFrameName, FacilityTileAtlasFrame>;
  return {
    resolution,
    pixelScale,
    textureKey,
    imageUrl,
    imageFormat,
    atlasUrl,
    imageSha256,
    imageRgbaSha256,
    atlasSha256,
    dimensions,
    paddingPixels,
    frames,
  };
}

function parseFrameRect(value: unknown, context: string): FacilityTileAtlasFrameRect {
  const record = object(value, context);
  exactKeys(record, ['x', 'y', 'width', 'height'], context);
  return {
    x: nonNegativeInteger(record.x, `${context}.x`),
    y: nonNegativeInteger(record.y, `${context}.y`),
    width: positiveInteger(record.width, `${context}.width`),
    height: positiveInteger(record.height, `${context}.height`),
  };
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

function finiteNumber(value: unknown, context: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be a finite number.`);
  return value;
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

function sameRect(left: FacilityTileAtlasFrameRect, right: FacilityTileAtlasFrameRect): boolean {
  return left.x === right.x
    && left.y === right.y
    && left.width === right.width
    && left.height === right.height;
}
