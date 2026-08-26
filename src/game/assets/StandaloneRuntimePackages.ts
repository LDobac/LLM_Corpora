import {
  resolveRuntimeAssetFailure,
  type RuntimeAssetResolution,
  type RuntimeOcclusionAnchor,
  type RuntimeOrientationMetadata,
  type RuntimeShadowMetadata,
} from './RuntimeAssetContract';
import {
  resolveRuntimeItemAtlasFrame,
  type RuntimeItemAtlasFrameProjection,
  type RuntimeItemAtlasPackage,
} from './RuntimeItemAtlasPackage';

export const STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY = 'standalone-runtime-packages';

const AUTHORITY_SEMANTICS = 'compatibility-allowlist-not-individual-asset-assignment' as const;

export type StandaloneRuntimeImageLayer = 'body' | 'foreground-frame';
export type StandaloneRotationPolicy = 'furniture-orientations' | 'fixed-o000';

export interface StandaloneRuntimeRepresentation {
  readonly layer?: StandaloneRuntimeImageLayer;
  readonly resolution: RuntimeAssetResolution;
  readonly pixel_scale: 1 | 2;
  readonly texture_key: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface StandaloneRackMountBay1x {
  readonly bayIndex: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface StandaloneRackMountMetadata {
  readonly capacityU: number;
  readonly coordinateSpace: 'logical-1x-top-left-offset-from-rack-world-origin';
  readonly mountBays1x: readonly StandaloneRackMountBay1x[];
}

export interface StandaloneRuntimeOrientationMetadata extends RuntimeOrientationMetadata {
  readonly rackMount?: StandaloneRackMountMetadata;
}

export interface ParsedStandaloneRuntimeManifest {
  readonly schemaVersion: '1.0.0' | '1.1.0';
  readonly stableAssetId: string;
  readonly packageRevision: string;
  readonly candidateKey: string;
  readonly visualKey: string;
  readonly defaultResolution: '1x';
  readonly representations: readonly StandaloneRuntimeRepresentation[];
  readonly foregroundRepresentations: readonly StandaloneRuntimeRepresentation[];
  readonly layerCompositionOrder?: readonly ['body', 'mounted-servers', 'foreground-frame'];
}

export interface ParsedStandaloneRuntimePackage {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly payloadRevision: string;
  readonly rotationPolicy: StandaloneRotationPolicy;
  readonly authoritySemantics: typeof AUTHORITY_SEMANTICS;
  readonly manifest: ParsedStandaloneRuntimeManifest;
  readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', StandaloneRuntimeOrientationMetadata>>;
}

export interface ParsedStandaloneRuntimePackages {
  readonly byVisualKey: Readonly<Record<string, ParsedStandaloneRuntimePackage>>;
}

export function createStandaloneRuntimePackagesFromItemAtlas(
  itemAtlas: RuntimeItemAtlasPackage,
): ParsedStandaloneRuntimePackages {
  const semantic = object(itemAtlas.semanticCatalog.standalone, 'item atlas standalone semantics');
  const packages = array(semantic.packages, 'item atlas standalone packages');
  const byVisualKey: Record<string, ParsedStandaloneRuntimePackage> = {};
  for (const [index, value] of packages.entries()) {
    const record = object(value, `item atlas standalone packages[${index}]`);
    const visualKey = nonEmptyString(record.visualKey, `standalone[${index}].visualKey`);
    if (byVisualKey[visualKey] !== undefined) throw new Error(`Duplicate derived standalone visual key '${visualKey}'.`);
    const stableAssetId = nonEmptyString(record.stableAssetId, `standalone[${index}].stableAssetId`);
    const payloadRevision = nonEmptyString(record.payloadRevision, `standalone[${index}].payloadRevision`);
    const candidateKey = nonEmptyString(record.candidateKey, `standalone[${index}].candidateKey`);
    const rotationPolicy = parseRotationPolicy(record.rotationPolicy, visualKey);
    const logicalFootprint = positiveIntegerTuple(record.logicalFootprint, `${visualKey}.logicalFootprint`);
    literal(record.authoritySemantics, AUTHORITY_SEMANTICS, `${visualKey}.authoritySemantics`);
    const representations: StandaloneRuntimeRepresentation[] = [];
    const foregroundRepresentations: StandaloneRuntimeRepresentation[] = [];
    for (const [representationIndex, representationValue] of array(
      record.representations,
      `${visualKey}.representations`,
    ).entries()) {
      const representation = object(representationValue, `${visualKey}.representations[${representationIndex}]`);
      const resolution = parseResolution(representation.resolution, `${visualKey}.resolution`);
      const pixelScale = resolution === '1x' ? 1 : 2;
      literal(representation.pixelScale, pixelScale, `${visualKey}.${resolution}.pixelScale`);
      const sourceTextureKey = nonEmptyString(
        representation.sourceTextureKey,
        `${visualKey}.${resolution}.sourceTextureKey`,
      );
      const sourceSha256 = uppercaseSha256(
        representation.sourceSha256,
        `${visualKey}.${resolution}.sourceSha256`,
      );
      const sourceSize = positiveIntegerTuple(representation.sourceSize, `${visualKey}.${resolution}.sourceSize`);
      const runtimeFrame = resolveRuntimeItemAtlasFrame(itemAtlas, sourceTextureKey, resolution);
      if (runtimeFrame.sourceSha256 !== sourceSha256 || !closePoint(runtimeFrame.sourceSize, sourceSize)) {
        throw new Error(`Derived standalone '${visualKey}' is detached from source authority.`);
      }
      const layer = parseOptionalLayer(representation.layer, visualKey);
      const pointer: StandaloneRuntimeRepresentation = {
        ...(layer === undefined ? {} : { layer }),
        resolution,
        pixel_scale: pixelScale,
        texture_key: sourceTextureKey,
        sha256: runtimeFrame.sourceSha256,
        dimensions: sourceSize,
      };
      if (layer === 'foreground-frame') foregroundRepresentations.push(pointer);
      else representations.push(pointer);
    }
    validateRepresentationCoverage(visualKey, representations, foregroundRepresentations, rotationPolicy);
    const layerCompositionOrder = record.layerCompositionOrder === null || record.layerCompositionOrder === undefined
      ? undefined
      : parseLayerCompositionOrder(record.layerCompositionOrder, `${visualKey}.layerCompositionOrder`);
    if ((layerCompositionOrder === undefined) !== (foregroundRepresentations.length === 0)) {
      throw new Error(`Derived standalone '${visualKey}' layer composition is incomplete.`);
    }
    const manifest: ParsedStandaloneRuntimeManifest = {
      schemaVersion: layerCompositionOrder === undefined ? '1.0.0' : '1.1.0',
      stableAssetId,
      packageRevision: payloadRevision,
      candidateKey,
      visualKey,
      defaultResolution: '1x',
      representations,
      foregroundRepresentations,
      ...(layerCompositionOrder === undefined ? {} : { layerCompositionOrder }),
    };
    const metadata = object(record.metadataByOrientation, `${visualKey}.metadataByOrientation`);
    const o000 = parseStandaloneMetadata(metadata.o000, 'o000', manifest, logicalFootprint);
    const o090 = parseStandaloneMetadata(metadata.o090, 'o090', manifest, logicalFootprint);
    byVisualKey[visualKey] = {
      visualKey,
      stableAssetId,
      payloadRevision,
      rotationPolicy,
      authoritySemantics: AUTHORITY_SEMANTICS,
      manifest,
      metadataByOrientation: { o000, o090 },
    };
  }
  if (Object.keys(byVisualKey).length !== 6) throw new Error('Derived standalone catalog must contain six packages.');
  return { byVisualKey };
}

export function resolveStandaloneRuntimeProjection(
  packages: ParsedStandaloneRuntimePackages,
  visualKey: string,
  orientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
  itemAtlas?: RuntimeItemAtlasPackage,
): {
  readonly runtimePackage: ParsedStandaloneRuntimePackage;
  readonly orientation: 'o000' | 'o090';
  readonly representation: StandaloneRuntimeRepresentation;
  readonly metadata: StandaloneRuntimeOrientationMetadata;
  readonly rackMount?: StandaloneRackMountMetadata;
  readonly displayScale: 1 | 0.5;
  readonly runtimeFrame?: RuntimeItemAtlasFrameProjection;
} {
  const runtimePackage = packages.byVisualKey[visualKey];
  if (runtimePackage === undefined) throw new Error(`No standalone runtime package for '${visualKey}'.`);
  const effectiveOrientation = runtimePackage.rotationPolicy === 'fixed-o000' ? 'o000' : orientation;
  const representation = runtimePackage.manifest.representations.find((candidate) => (
    candidate.resolution === resolution
    && candidate.texture_key.includes(`::${effectiveOrientation}::`)
  ));
  if (representation === undefined) throw new Error(`Missing ${visualKey} ${effectiveOrientation} ${resolution} representation.`);
  return {
    runtimePackage,
    orientation: effectiveOrientation,
    representation,
    metadata: runtimePackage.metadataByOrientation[effectiveOrientation],
    ...(runtimePackage.metadataByOrientation[effectiveOrientation].rackMount === undefined ? {} : {
      rackMount: runtimePackage.metadataByOrientation[effectiveOrientation].rackMount,
    }),
    displayScale: resolution === '1x' ? 1 : 0.5,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.texture_key, resolution),
    }),
  };
}

export function resolveStandaloneRackForegroundProjection(
  packages: ParsedStandaloneRuntimePackages,
  visualKey: string,
  orientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
  itemAtlas?: RuntimeItemAtlasPackage,
): {
  readonly runtimePackage: ParsedStandaloneRuntimePackage;
  readonly orientation: 'o000' | 'o090';
  readonly representation: StandaloneRuntimeRepresentation;
  readonly displayScale: 1 | 0.5;
  readonly runtimeFrame?: RuntimeItemAtlasFrameProjection;
} {
  const body = resolveStandaloneRuntimeProjection(packages, visualKey, orientation, resolution, itemAtlas);
  const representation = body.runtimePackage.manifest.foregroundRepresentations.find((candidate) => (
    candidate.resolution === resolution
    && candidate.texture_key.includes(`::${body.orientation}::`)
  ));
  if (representation === undefined) throw new Error(`Missing ${visualKey} ${body.orientation} ${resolution} foreground representation.`);
  return {
    runtimePackage: body.runtimePackage,
    orientation: body.orientation,
    representation,
    displayScale: resolution === '1x' ? 1 : 0.5,
    ...(itemAtlas === undefined ? {} : {
      runtimeFrame: resolveRuntimeItemAtlasFrame(itemAtlas, representation.texture_key, resolution),
    }),
  };
}

export function resolveStandaloneRuntimeFailure(options: {
  readonly production: boolean;
  readonly explicitDevelopmentFallback: boolean;
}): 'fail-closed' | 'graphics-fallback' {
  return resolveRuntimeAssetFailure(options);
}

function parseStandaloneMetadata(
  value: unknown,
  orientation: 'o000' | 'o090',
  manifest: ParsedStandaloneRuntimeManifest,
  expectedFootprint: readonly [number, number],
): StandaloneRuntimeOrientationMetadata {
  const record = object(value, `${manifest.visualKey}.${orientation} metadata`);
  literal(record.schema_version, '1.0.0', 'metadata.schema_version');
  literal(record.record_type, 'runtime-orientation-metadata', 'metadata.record_type');
  literal(record.stable_asset_id, manifest.stableAssetId, 'metadata.stable_asset_id');
  literal(record.package_revision, manifest.packageRevision, 'metadata.package_revision');
  literal(record.candidate_key, manifest.candidateKey, 'metadata.candidate_key');
  literal(record.orientation, orientation, 'metadata.orientation');
  const logicalFootprint = positiveIntegerTuple(record.logical_footprint, 'metadata.logical_footprint');
  if (!closePoint(logicalFootprint, expectedFootprint)) throw new Error('Standalone logical footprint drifted.');
  const canvasPixels1x = positiveIntegerTuple(record.canvas_pixels_1x, 'metadata.canvas_pixels_1x');
  const pixelAuthoritativeOrigin1x = point(record.pixel_authoritative_origin_1x, 'metadata.pixel_authoritative_origin_1x');
  const runtimeFootprintPolygon1x = points(record.runtime_footprint_polygon_1x, 4, 'metadata.runtime_footprint_polygon_1x');
  if (runtimeFootprintPolygon1x.length !== 4) throw new Error('Standalone runtime footprint must contain four points.');
  const alphaGeometry = object(record.alpha_geometry, 'metadata.alpha_geometry');
  const visibleBoundsPixels1x = parseBounds(alphaGeometry.visible_bounds_1x, canvasPixels1x, 'visible_bounds_1x');
  const hitPolygonPixels1x = points(alphaGeometry.hit_polygon_pixels_1x, 3, 'hit_polygon_pixels_1x');
  const depthAnchor = object(record.depth_anchor, 'metadata.depth_anchor');
  literal(depthAnchor.reference, 'physical-ground-support-with-maximum-grid-x-plus-y', 'depth_anchor.reference');
  const depthAnchorPixels1x = point(depthAnchor.pixels_1x, 'depth_anchor.pixels_1x');
  const occlusionRecord = object(record.occlusion, 'metadata.occlusion');
  literal(occlusionRecord.strategy, 'single-anchor', 'occlusion.strategy');
  const anchors = array(occlusionRecord.anchors, 'occlusion.anchors').map((anchorValue, index) => {
    const anchor = object(anchorValue, `occlusion.anchors[${index}]`);
    return {
      id: nonEmptyString(anchor.id, `occlusion.anchors[${index}].id`),
      pixels1x: point(anchor.pixels_1x, `occlusion.anchors[${index}].pixels_1x`),
    } satisfies RuntimeOcclusionAnchor;
  });
  if (anchors.length !== 1 || !closePoint(anchors[0]!.pixels1x, depthAnchorPixels1x)) {
    throw new Error('Standalone single-anchor occlusion must match the depth anchor.');
  }
  const shadow = parseShadow(record.shadow);
  const rackMount = manifest.layerCompositionOrder === undefined
    ? undefined
    : parseRackMount(record.rack_mount, manifest.visualKey);
  if (manifest.layerCompositionOrder !== undefined) {
    literal(record.visual_key, manifest.visualKey, 'metadata.visual_key');
    const composition = object(record.layer_composition, 'metadata.layer_composition');
    parseLayerCompositionOrder(composition.order, 'metadata.layer_composition.order');
  }
  return {
    stableAssetId: manifest.stableAssetId,
    packageRevision: manifest.packageRevision,
    candidateKey: manifest.candidateKey,
    orientation,
    logicalFootprint,
    canvasPixels1x,
    pixelAuthoritativeOrigin1x,
    runtimeFootprintPolygon1x,
    visibleBoundsPixels1x,
    hitPolygonPixels1x,
    depthAnchorPixels1x,
    occlusion: { strategy: 'single-anchor', anchors },
    shadow,
    ...(rackMount === undefined ? {} : { rackMount }),
  };
}

function parseRackMount(value: unknown, visualKey: string): StandaloneRackMountMetadata {
  const record = object(value, `${visualKey}.rack_mount`);
  const capacityU = positiveInteger(record.capacity_u, `${visualKey}.rack_mount.capacity_u`);
  literal(
    record.coordinate_space,
    'logical-1x-top-left-offset-from-rack-world-origin',
    `${visualKey}.rack_mount.coordinate_space`,
  );
  const mountBays1x = array(record.mount_bays_1x, `${visualKey}.rack_mount.mount_bays_1x`).map((entry, index) => {
    const bay = object(entry, `${visualKey}.rack_mount.mount_bays_1x[${index}]`);
    return {
      bayIndex: nonNegativeInteger(bay.bay_index, `${visualKey}.rack_mount.mount_bays_1x[${index}].bay_index`),
      x: finiteNumber(bay.x, `${visualKey}.rack_mount.mount_bays_1x[${index}].x`),
      y: finiteNumber(bay.y, `${visualKey}.rack_mount.mount_bays_1x[${index}].y`),
      width: positiveNumber(bay.width, `${visualKey}.rack_mount.mount_bays_1x[${index}].width`),
      height: positiveNumber(bay.height, `${visualKey}.rack_mount.mount_bays_1x[${index}].height`),
    };
  });
  if (mountBays1x.length === 0) throw new Error(`${visualKey}.rack_mount requires a mount bay.`);
  return { capacityU, coordinateSpace: 'logical-1x-top-left-offset-from-rack-world-origin', mountBays1x };
}

function parseShadow(value: unknown): RuntimeShadowMetadata {
  const record = object(value, 'metadata.shadow');
  if (typeof record.enabled !== 'boolean') throw new Error('shadow.enabled must be boolean.');
  literal(record.shape, 'ellipse', 'shadow.shape');
  literal(record.blend_mode, 'normal-source-over', 'shadow.blend_mode');
  literal(record.ring_count, 8, 'shadow.ring_count');
  literal(record.baked_into_body_png, false, 'shadow.baked_into_body_png');
  literal(record.color_srgb, '#0B1722', 'shadow.color_srgb');
  const alpha = finiteNumber(record.alpha, 'shadow.alpha');
  if (alpha < 0 || alpha > 1) throw new Error('shadow.alpha must be between zero and one.');
  return {
    enabled: record.enabled,
    centerPixels1x: point(record.center_pixels_1x, 'shadow.center_pixels_1x'),
    radiusPixels1x: point(record.radius_pixels_1x, 'shadow.radius_pixels_1x'),
    softRadiusPixels1x: nonNegativeNumber(record.soft_radius_pixels_1x, 'shadow.soft_radius_pixels_1x'),
    alpha,
    color: 0x0b1722,
    ringCount: 8,
  };
}

function validateRepresentationCoverage(
  visualKey: string,
  body: readonly StandaloneRuntimeRepresentation[],
  foreground: readonly StandaloneRuntimeRepresentation[],
  rotationPolicy: StandaloneRotationPolicy,
): void {
  const orientations = rotationPolicy === 'fixed-o000' ? ['o000'] : ['o000', 'o090'];
  for (const orientation of orientations) {
    for (const resolution of ['1x', '2x'] as const) {
      if (!body.some((entry) => entry.resolution === resolution && entry.texture_key.includes(`::${orientation}::`))) {
        throw new Error(`Derived standalone '${visualKey}' is missing ${orientation} ${resolution}.`);
      }
    }
  }
  if (foreground.length !== 0 && foreground.length !== 4) {
    throw new Error(`Derived standalone '${visualKey}' foreground coverage is incomplete.`);
  }
}

function parseLayerCompositionOrder(
  value: unknown,
  label: string,
): readonly ['body', 'mounted-servers', 'foreground-frame'] {
  const order = array(value, label);
  const expected = ['body', 'mounted-servers', 'foreground-frame'] as const;
  if (order.length !== expected.length || order.some((entry, index) => entry !== expected[index])) {
    throw new Error(`${label} must preserve body, mounted-servers, foreground-frame order.`);
  }
  return expected;
}

function parseBounds(
  value: unknown,
  canvas: readonly [number, number],
  label: string,
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  const record = object(value, label);
  const bounds = {
    x: nonNegativeInteger(record.x, `${label}.x`),
    y: nonNegativeInteger(record.y, `${label}.y`),
    width: positiveInteger(record.width, `${label}.width`),
    height: positiveInteger(record.height, `${label}.height`),
  };
  if (bounds.x + bounds.width > canvas[0] || bounds.y + bounds.height > canvas[1]) {
    throw new Error(`${label} must stay inside its canvas.`);
  }
  return bounds;
}

function parseRotationPolicy(value: unknown, visualKey: string): StandaloneRotationPolicy {
  if (value !== 'furniture-orientations' && value !== 'fixed-o000') {
    throw new Error(`Invalid derived rotation policy for '${visualKey}'.`);
  }
  return value;
}

function parseOptionalLayer(value: unknown, visualKey: string): StandaloneRuntimeImageLayer | undefined {
  if (value === undefined) return undefined;
  if (value !== 'body' && value !== 'foreground-frame') {
    throw new Error(`Invalid derived layer '${String(value)}' for '${visualKey}'.`);
  }
  return value;
}

function parseResolution(value: unknown, label: string): RuntimeAssetResolution {
  if (value !== '1x' && value !== '2x') throw new Error(`${label} must be 1x or 2x.`);
  return value;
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

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function positiveNumber(value: unknown, label: string): number {
  const result = finiteNumber(value, label);
  if (result <= 0) throw new Error(`${label} must be positive.`);
  return result;
}

function nonNegativeNumber(value: unknown, label: string): number {
  const result = finiteNumber(value, label);
  if (result < 0) throw new Error(`${label} must be zero or greater.`);
  return result;
}

function positiveInteger(value: unknown, label: string): number {
  const result = positiveNumber(value, label);
  if (!Number.isInteger(result)) throw new Error(`${label} must be an integer.`);
  return result;
}

function nonNegativeInteger(value: unknown, label: string): number {
  const result = nonNegativeNumber(value, label);
  if (!Number.isInteger(result)) throw new Error(`${label} must be an integer.`);
  return result;
}

function point(value: unknown, label: string): readonly [number, number] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain two values.`);
  return [finiteNumber(values[0], `${label}[0]`), finiteNumber(values[1], `${label}[1]`)];
}

function positiveIntegerTuple(value: unknown, label: string): readonly [number, number] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain two values.`);
  return [positiveInteger(values[0], `${label}[0]`), positiveInteger(values[1], `${label}[1]`)];
}

function points(value: unknown, minimum: number, label: string): readonly (readonly [number, number])[] {
  const values = array(value, label);
  if (values.length < minimum) throw new Error(`${label} must contain at least ${minimum} points.`);
  return values.map((entry, index) => point(entry, `${label}[${index}]`));
}

function uppercaseSha256(value: unknown, label: string): string {
  const result = nonEmptyString(value, label);
  if (!/^[A-F0-9]{64}$/.test(result)) throw new Error(`${label} must be uppercase SHA-256.`);
  return result;
}

function literal<T>(value: unknown, expected: T, label: string): asserts value is T {
  if (value !== expected) throw new Error(`${label} must be '${String(expected)}'.`);
}

function closePoint(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((entry, index) => Math.abs(entry - right[index]!) <= 1e-5);
}
