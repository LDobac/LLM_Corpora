import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  resolveRuntimeItemAtlasFrame,
  type RuntimeItemAtlasFrameProjection,
  type RuntimeItemAtlasPackage,
} from './RuntimeItemAtlasPackage';

export {
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY,
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
  PERSONAL_PC_DESK_R03_ATTACHMENT_PROFILE_SHA256,
  PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY,
  PERSONAL_PC_DESK_R03_POSE_PROFILE_SHA256,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
  assertPersonalPcDeskR03CandidateTextureDimensions,
  assertPersonalPcDeskR03RuntimeRegistrationApproved,
  createPersonalPcDeskR03CandidatePreloadPlan,
  parsePersonalPcDeskR03CandidatePackage,
  resolvePersonalPcDeskR03CandidatePresentation,
} from './PersonalPcDeskR03CandidatePackage';
export type {
  PersonalPcDeskR03CandidatePackage,
  PersonalPcDeskR03CandidatePresentation,
  PersonalPcDeskR03PreloadImage,
} from './PersonalPcDeskR03CandidatePackage';

export const PERSONAL_PC_DESK_MANIFEST_CACHE_KEY = 'llm.personal-pc-desk::manifest::personal-pc-desk-r02';
export const PERSONAL_PC_DESK_MANIFEST_SHA256 = 'DFE325F60E3C69A713F8039E7A9791AE17493BAA552AD97B328DBDE20F7FDAD7';
export const PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY = 'personal-pc-desk-runtime-package';

export const PERSONAL_PC_DESK_LAYER_IDS = ['static', 'chair-in'] as const;
export type PersonalPcDeskLayerId = typeof PERSONAL_PC_DESK_LAYER_IDS[number];
export type PointTuple = readonly [number, number];

export const PERSONAL_PC_DESK_ACTOR_ATTACHMENT = Object.freeze({
  offset1x: [-2, 13] as const,
  displayOrigin1x: [64, 112] as const,
  direction: 'right' as const,
  state: 'work' as const,
  layerOrder: ['static', 'actor', 'chair-in'] as const,
});

export const PERSONAL_PC_DESK_ORIENTATION_INTENT = Object.freeze({
  chairAdjacentBoundary: 'rear-y' as const,
  deskToChairWorldDirection: [0, -1] as const,
  chairToWorkSurfaceWorldDirection: [0, 1] as const,
});

export interface PersonalPcDeskRepresentation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface PersonalPcDeskLayer {
  readonly layer: PersonalPcDeskLayerId;
  readonly representations: readonly PersonalPcDeskRepresentation[];
}

export interface PersonalPcDeskPackage {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'personal-pc-desk-package';
  readonly packageRevision: 'personal-pc-desk-r02';
  readonly status: 'runtime-ready';
  readonly visualKey: 'personal-pc-desk';
  readonly stableAssetId: 'equipment/personal-pc-desk';
  readonly orientation: 'o000';
  readonly orientationIntent: typeof PERSONAL_PC_DESK_ORIENTATION_INTENT;
  readonly logicalFootprint: readonly [2, 2];
  readonly projection: {
    readonly tileBasis1x: readonly [64, 32];
    readonly sourceBasis1x: readonly [PointTuple, PointTuple];
    readonly runtimeBasis1x: readonly [PointTuple, PointTuple];
  };
  readonly origin1x: PointTuple;
  readonly hitPolygon1x: readonly PointTuple[];
  readonly depthAnchor1x: PointTuple;
  readonly actorAttachment: typeof PERSONAL_PC_DESK_ACTOR_ATTACHMENT;
  readonly shadow: {
    readonly enabled: true;
    readonly centerPixels1x: PointTuple;
    readonly radiusPixels1x: PointTuple;
    readonly softRadiusPixels1x: number;
    readonly alpha: number;
    readonly color: '#0B1722';
    readonly ringCount: 8;
    readonly bakedIntoLayers: false;
  };
  readonly layersById: Readonly<Record<PersonalPcDeskLayerId, PersonalPcDeskLayer>>;
  readonly source: {
    readonly basedOnStableAssetId: 'furniture/research-seat';
    readonly basedOnPackageRevision: 'bridge-bay-r02p01';
    readonly basedOnOrientation: 'o000';
    readonly blendSha256: string;
  };
}

export interface PersonalPcDeskRuntimeLayerProjection {
  readonly layer: PersonalPcDeskLayerId;
  readonly resolution: RuntimeAssetResolution;
  readonly dimensions: readonly [number, number];
  readonly displayScale: 1 | 0.5;
  readonly runtimeFrame: RuntimeItemAtlasFrameProjection;
}

const SHA256 = /^[A-F0-9]{64}$/;
const CANONICAL_ORIGIN_1X = [128, 118.637338] as const;
const CANONICAL_HIT_POLYGON_1X = [
  [128, 102.637338],
  [192, 134.637338],
  [128, 166.637338],
  [64, 134.637338],
] as const;
const CANONICAL_DEPTH_ANCHOR_1X = [121.920044, 108.237336] as const;

export function parsePersonalPcDeskPackage(value: unknown): PersonalPcDeskPackage {
  const root = object(value, 'personal PC desk manifest');
  exactKeys(root, [
    'schemaVersion', 'recordType', 'packageRevision', 'status', 'visualKey', 'stableAssetId',
    'orientation', 'orientationIntent', 'logicalFootprint', 'projection', 'origin1x', 'hitPolygon1x', 'depthAnchor1x',
    'actorAttachment', 'shadow', 'layers', 'source',
  ], 'personal PC desk manifest');
  literal(root.schemaVersion, '1.0.0', 'schemaVersion');
  literal(root.recordType, 'personal-pc-desk-package', 'recordType');
  literal(root.packageRevision, 'personal-pc-desk-r02', 'packageRevision');
  literal(root.status, 'runtime-ready', 'status');
  literal(root.visualKey, 'personal-pc-desk', 'visualKey');
  literal(root.stableAssetId, 'equipment/personal-pc-desk', 'stableAssetId');
  literal(root.orientation, 'o000', 'orientation must remain canonical o000');
  const orientationIntent = parseOrientationIntent(root.orientationIntent);
  tuple(root.logicalFootprint, [2, 2], 'logicalFootprint');

  const projection = parseProjection(root.projection);
  const origin1x = point(root.origin1x, 'origin1x');
  assertCloseTuple(origin1x, CANONICAL_ORIGIN_1X, 'origin1x');
  const hitPolygon1x = points(root.hitPolygon1x, 4, 'hitPolygon1x');
  CANONICAL_HIT_POLYGON_1X.forEach((expected, index) => assertCloseTuple(hitPolygon1x[index], expected, `hitPolygon1x[${index}]`));
  const depthAnchor1x = point(root.depthAnchor1x, 'depthAnchor1x');
  assertCloseTuple(depthAnchor1x, CANONICAL_DEPTH_ANCHOR_1X, 'depthAnchor1x');
  const actorAttachment = parseActorAttachment(root.actorAttachment);
  const shadow = parseShadow(root.shadow);
  const layersById = parseLayers(root.layers);
  const source = parseSource(root.source);

  return {
    schemaVersion: '1.0.0',
    recordType: 'personal-pc-desk-package',
    packageRevision: 'personal-pc-desk-r02',
    status: 'runtime-ready',
    visualKey: 'personal-pc-desk',
    stableAssetId: 'equipment/personal-pc-desk',
    orientation: 'o000',
    orientationIntent,
    logicalFootprint: [2, 2],
    projection,
    origin1x,
    hitPolygon1x,
    depthAnchor1x,
    actorAttachment,
    shadow,
    layersById,
    source,
  };
}

function parseOrientationIntent(value: unknown): typeof PERSONAL_PC_DESK_ORIENTATION_INTENT {
  const record = object(value, 'orientation intent');
  try {
    exactKeys(record, [
      'chairAdjacentBoundary',
      'deskToChairWorldDirection',
      'chairToWorkSurfaceWorldDirection',
    ], 'orientation intent');
    literal(record.chairAdjacentBoundary, 'rear-y', 'orientation intent chairAdjacentBoundary');
    tuple(
      record.deskToChairWorldDirection,
      PERSONAL_PC_DESK_ORIENTATION_INTENT.deskToChairWorldDirection,
      'orientation intent deskToChairWorldDirection',
    );
    tuple(
      record.chairToWorkSurfaceWorldDirection,
      PERSONAL_PC_DESK_ORIENTATION_INTENT.chairToWorkSurfaceWorldDirection,
      'orientation intent chairToWorkSurfaceWorldDirection',
    );
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Personal PC desk orientation intent drift: ${detail}`);
  }
  return PERSONAL_PC_DESK_ORIENTATION_INTENT;
}

export function resolvePersonalPcDeskComposition(
  runtimePackage: PersonalPcDeskPackage,
  resolution: RuntimeAssetResolution,
  itemAtlas: RuntimeItemAtlasPackage,
) {
  const resolveLayer = (layer: PersonalPcDeskLayerId): PersonalPcDeskRuntimeLayerProjection => {
    const representation = runtimePackage.layersById[layer].representations
      .find((candidate) => candidate.resolution === resolution);
    if (representation === undefined) throw new Error(`Missing personal PC desk ${layer} ${resolution} representation.`);
    const runtimeFrame = resolveRuntimeItemAtlasFrame(itemAtlas, representation.textureKey, resolution);
    if (runtimeFrame.sourceSha256 !== representation.sha256
      || runtimeFrame.sourceSize[0] !== representation.dimensions[0]
      || runtimeFrame.sourceSize[1] !== representation.dimensions[1]) {
      throw new Error(`Personal PC desk ${layer} ${resolution} atlas frame is detached from its semantic source.`);
    }
    return {
      layer,
      resolution,
      dimensions: representation.dimensions,
      displayScale: (1 / representation.pixelScale) as 1 | 0.5,
      runtimeFrame,
    };
  };
  const staticLayer = resolveLayer('static');
  const chairInLayer = resolveLayer('chair-in');
  return {
    staticLayer,
    chairInLayer,
    actorAttachment: runtimePackage.actorAttachment,
    origin1x: runtimePackage.origin1x,
    depthAnchor1x: runtimePackage.depthAnchor1x,
    shadow: runtimePackage.shadow,
  };
}

export function createPersonalPcDeskPackageFromItemAtlas(
  itemAtlas: RuntimeItemAtlasPackage,
): PersonalPcDeskPackage {
  const semantic = object(itemAtlas.semanticCatalog.personalPcDeskR02, 'item atlas personal PC desk semantics');
  const semanticLayers = semantic.layers;
  if (!Array.isArray(semanticLayers)) throw new Error('Derived personal PC desk layers must be an array.');
  const layers = semanticLayers.map((layerValue, layerIndex) => {
    const layer = object(layerValue, `derived personal PC desk layers[${layerIndex}]`);
    if (!PERSONAL_PC_DESK_LAYER_IDS.includes(layer.layer as PersonalPcDeskLayerId)) {
      throw new Error(`Derived personal PC desk layer ${layerIndex} is unsupported.`);
    }
    const layerId = layer.layer as PersonalPcDeskLayerId;
    if (!Array.isArray(layer.representations)) {
      throw new Error(`Derived personal PC desk ${layerId} representations must be an array.`);
    }
    return {
      layer: layerId,
      representations: layer.representations.map((representationValue, representationIndex) => {
        const representation = object(
          representationValue,
          `derived personal PC desk ${layerId} representations[${representationIndex}]`,
        );
        const resolution = representation.resolution;
        if (resolution !== '1x' && resolution !== '2x') {
          throw new Error(`Derived personal PC desk ${layerId} resolution is unsupported.`);
        }
        const sourceTextureKey = typeof representation.sourceTextureKey === 'string'
          ? representation.sourceTextureKey
          : '';
        const sourceSha256 = typeof representation.sourceSha256 === 'string'
          ? representation.sourceSha256
          : '';
        const sourceSize = representation.sourceSize;
        if (!Array.isArray(sourceSize) || sourceSize.length !== 2
          || sourceSize.some((dimension) => !Number.isInteger(dimension) || (dimension as number) <= 0)) {
          throw new Error(`Derived personal PC desk ${layerId} ${resolution} sourceSize is invalid.`);
        }
        const runtimeFrame = resolveRuntimeItemAtlasFrame(itemAtlas, sourceTextureKey, resolution);
        if (runtimeFrame.sourceSha256 !== sourceSha256
          || runtimeFrame.sourceSize[0] !== sourceSize[0]
          || runtimeFrame.sourceSize[1] !== sourceSize[1]) {
          throw new Error(`Derived personal PC desk ${layerId} ${resolution} is detached from source authority.`);
        }
        const atlasFrame = itemAtlas.resolutionsById[resolution].framesBySourceTextureKey[sourceTextureKey];
        const atlasPage = itemAtlas.resolutionsById[resolution].pages
          .find(({ pageIndex }) => pageIndex === atlasFrame?.pageIndex);
        if (atlasPage === undefined) {
          throw new Error(`Derived personal PC desk ${layerId} ${resolution} references a missing atlas page.`);
        }
        return {
          resolution,
          pixelScale: resolution === '1x' ? 1 : 2,
          textureKey: sourceTextureKey,
          publicUrl: atlasPage.imageUrl,
          sha256: sourceSha256,
          dimensions: sourceSize,
        };
      }),
    };
  });
  return parsePersonalPcDeskPackage({ ...semantic, layers });
}

function parseProjection(value: unknown): PersonalPcDeskPackage['projection'] {
  const record = object(value, 'projection');
  exactKeys(record, ['tileBasis1x', 'sourceBasis1x', 'runtimeBasis1x'], 'projection');
  tuple(record.tileBasis1x, [64, 32], 'projection.tileBasis1x');
  const sourceBasis1x = basis(record.sourceBasis1x, 'projection.sourceBasis1x');
  const runtimeBasis1x = basis(record.runtimeBasis1x, 'projection.runtimeBasis1x');
  assertCloseBasis(sourceBasis1x, [[32, -16], [-32, -16]], 'projection.sourceBasis1x');
  assertCloseBasis(runtimeBasis1x, [[32, 16], [-32, 16]], 'projection.runtimeBasis1x');
  return { tileBasis1x: [64, 32], sourceBasis1x, runtimeBasis1x };
}

function parseActorAttachment(value: unknown): typeof PERSONAL_PC_DESK_ACTOR_ATTACHMENT {
  const record = object(value, 'actor attachment');
  exactKeys(record, ['offset1x', 'displayOrigin1x', 'direction', 'state', 'layerOrder'], 'actor attachment');
  try {
    tuple(record.offset1x, PERSONAL_PC_DESK_ACTOR_ATTACHMENT.offset1x, 'actor attachment offset1x');
    tuple(record.displayOrigin1x, PERSONAL_PC_DESK_ACTOR_ATTACHMENT.displayOrigin1x, 'actor attachment displayOrigin1x');
    literal(record.direction, 'right', 'actor attachment direction');
    literal(record.state, 'work', 'actor attachment state');
    tuple(record.layerOrder, PERSONAL_PC_DESK_ACTOR_ATTACHMENT.layerOrder, 'actor attachment layerOrder');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Personal PC desk actor attachment drift: ${detail}`);
  }
  return PERSONAL_PC_DESK_ACTOR_ATTACHMENT;
}

function parseShadow(value: unknown): PersonalPcDeskPackage['shadow'] {
  const record = object(value, 'shadow');
  exactKeys(record, [
    'enabled', 'centerPixels1x', 'radiusPixels1x', 'softRadiusPixels1x', 'alpha',
    'color', 'ringCount', 'bakedIntoLayers',
  ], 'shadow');
  literal(record.enabled, true, 'shadow.enabled');
  const centerPixels1x = point(record.centerPixels1x, 'shadow.centerPixels1x');
  const radiusPixels1x = point(record.radiusPixels1x, 'shadow.radiusPixels1x');
  finite(record.softRadiusPixels1x, 'shadow.softRadiusPixels1x');
  finite(record.alpha, 'shadow.alpha');
  literal(record.color, '#0B1722', 'shadow.color');
  literal(record.ringCount, 8, 'shadow.ringCount');
  literal(record.bakedIntoLayers, false, 'shadow.bakedIntoLayers');
  return {
    enabled: true,
    centerPixels1x,
    radiusPixels1x,
    softRadiusPixels1x: record.softRadiusPixels1x,
    alpha: record.alpha,
    color: '#0B1722',
    ringCount: 8,
    bakedIntoLayers: false,
  };
}

function parseLayers(value: unknown): Readonly<Record<PersonalPcDeskLayerId, PersonalPcDeskLayer>> {
  if (!Array.isArray(value)) throw new Error('Personal PC desk layers must be an array containing static and chair-in.');
  const layers = value.map((entry, index) => parseLayer(entry, `layers[${index}]`));
  const byId = Object.fromEntries(layers.map((layer) => [layer.layer, layer])) as Partial<Record<PersonalPcDeskLayerId, PersonalPcDeskLayer>>;
  if (layers.length !== 2 || byId.static === undefined || byId['chair-in'] === undefined) {
    throw new Error('Personal PC desk layers must contain exactly static and chair-in.');
  }
  return Object.freeze({ static: byId.static, 'chair-in': byId['chair-in'] });
}

function parseLayer(value: unknown, context: string): PersonalPcDeskLayer {
  const record = object(value, context);
  exactKeys(record, ['layer', 'representations'], context);
  if (!PERSONAL_PC_DESK_LAYER_IDS.includes(record.layer as PersonalPcDeskLayerId)) throw new Error(`${context}.layer is unsupported.`);
  const layer = record.layer as PersonalPcDeskLayerId;
  if (!Array.isArray(record.representations) || record.representations.length !== 2) {
    throw new Error(`${context} must provide exactly 1x and 2x representations.`);
  }
  const representations = record.representations.map((entry, index) => parseRepresentation(entry, layer, `${context}.representations[${index}]`));
  for (const resolution of ['1x', '2x'] as const) {
    if (representations.filter((entry) => entry.resolution === resolution).length !== 1) throw new Error(`${context} must provide one ${resolution} representation.`);
  }
  return { layer, representations };
}

function parseRepresentation(value: unknown, layer: PersonalPcDeskLayerId, context: string): PersonalPcDeskRepresentation {
  const record = object(value, context);
  exactKeys(record, ['resolution', 'pixelScale', 'textureKey', 'publicUrl', 'sha256', 'dimensions'], context);
  if (record.resolution !== '1x' && record.resolution !== '2x') throw new Error(`${context}.resolution is unsupported.`);
  const resolution = record.resolution;
  const pixelScale = resolution === '1x' ? 1 : 2;
  literal(record.pixelScale, pixelScale, `${context}.pixelScale`);
  const expectedTextureKey = `llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::${layer}::${resolution}`;
  literal(record.textureKey, expectedTextureKey, `${context}.textureKey`);
  const predecessorUrl = ['/assets', 'runtime', 'equipment', 'personal-pc-desk', 'r02', `personal-pc-desk_o000_${layer}_${resolution}.png`].join('/');
  const itemAtlasPageUrl = `/assets/runtime/item-atlas/r01/runtime-item-atlas-r01_${resolution}_p00.webp`;
  if (record.publicUrl !== predecessorUrl && record.publicUrl !== itemAtlasPageUrl) {
    throw new Error(`${context}.publicUrl must preserve predecessor evidence or name the shared item-atlas page.`);
  }
  if (typeof record.sha256 !== 'string' || !SHA256.test(record.sha256)) throw new Error(`${context}.sha256 must be uppercase SHA-256.`);
  const dimensions = tuple(record.dimensions, resolution === '1x' ? [256, 205] : [512, 410], `${context}.dimensions`) as readonly [number, number];
  return {
    resolution,
    pixelScale,
    textureKey: expectedTextureKey,
    publicUrl: record.publicUrl,
    sha256: record.sha256,
    dimensions,
  };
}

function parseSource(value: unknown): PersonalPcDeskPackage['source'] {
  const record = object(value, 'source');
  exactKeys(record, ['basedOnStableAssetId', 'basedOnPackageRevision', 'basedOnOrientation', 'blendSha256'], 'source');
  literal(record.basedOnStableAssetId, 'furniture/research-seat', 'source.basedOnStableAssetId');
  literal(record.basedOnPackageRevision, 'bridge-bay-r02p01', 'source.basedOnPackageRevision');
  literal(record.basedOnOrientation, 'o000', 'source.basedOnOrientation');
  if (typeof record.blendSha256 !== 'string' || !SHA256.test(record.blendSha256)) throw new Error('source.blendSha256 must be uppercase SHA-256.');
  return {
    basedOnStableAssetId: 'furniture/research-seat',
    basedOnPackageRevision: 'bridge-bay-r02p01',
    basedOnOrientation: 'o000',
    blendSha256: record.blendSha256,
  };
}

function object(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${context} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], context: string): void {
  const actual = Object.keys(record).sort();
  const canonical = [...expected].sort();
  if (actual.length !== canonical.length || actual.some((key, index) => key !== canonical[index])) {
    throw new Error(`${context} must contain exactly: ${expected.join(', ')}.`);
  }
}

function literal<T extends string | number | boolean>(value: unknown, expected: T, context: string): T {
  if (value !== expected) throw new Error(`${context} must be ${String(expected)}.`);
  return expected;
}

function finite(value: unknown, context: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be finite.`);
}

function point(value: unknown, context: string): PointTuple {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${context} must be a point.`);
  finite(value[0], `${context}[0]`);
  finite(value[1], `${context}[1]`);
  return [value[0], value[1]];
}

function points(value: unknown, count: number, context: string): readonly PointTuple[] {
  if (!Array.isArray(value) || value.length !== count) throw new Error(`${context} must contain ${count} points.`);
  return value.map((entry, index) => point(entry, `${context}[${index}]`));
}

function basis(value: unknown, context: string): readonly [PointTuple, PointTuple] {
  const parsed = points(value, 2, context);
  return [parsed[0], parsed[1]];
}

function tuple(value: unknown, expected: readonly unknown[], context: string): readonly unknown[] {
  if (!Array.isArray(value) || value.length !== expected.length || value.some((entry, index) => entry !== expected[index])) {
    throw new Error(`${context} must be ${JSON.stringify(expected)}.`);
  }
  return value;
}

function assertCloseTuple(actual: readonly number[], expected: readonly number[], context: string): void {
  if (actual.length !== expected.length || actual.some((value, index) => Math.abs(value - expected[index]) > 0.001)) {
    throw new Error(`${context} must preserve the accepted o000 attachment geometry.`);
  }
}

function assertCloseBasis(actual: readonly PointTuple[], expected: readonly PointTuple[], context: string): void {
  expected.forEach((tupleValue, index) => assertCloseTuple(actual[index], tupleValue, `${context}[${index}]`));
}
