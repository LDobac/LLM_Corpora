export type RuntimeAssetResolution = '1x' | '2x';
export type RuntimeOrientation = 'o000' | 'o090' | 'o180' | 'o270';
export type PointTuple = readonly [number, number];

export interface RuntimeFilePointer {
  readonly key: string;
  readonly url: string;
  readonly sha256: string;
}

export interface RuntimeImagePointer {
  readonly resolution: RuntimeAssetResolution;
  readonly pixel_scale: 1 | 2;
  readonly texture_key: string;
  readonly public_url: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface RuntimeBootstrap {
  readonly acceptance: RuntimeFilePointer;
  readonly manifest: RuntimeFilePointer;
  readonly metadata: readonly (RuntimeFilePointer & { readonly orientation: RuntimeOrientation })[];
  readonly images: readonly RuntimeImagePointer[];
}

export interface RuntimePackageSource {
  readonly bootstrap: RuntimeBootstrap;
  readonly acceptance: unknown;
  readonly manifest: unknown;
  readonly metadataByOrientation: Record<'o000' | 'o090', Record<string, unknown> & { occlusion: unknown }>;
}

export interface RuntimeOcclusionAnchor {
  readonly id: string;
  readonly pixels1x: PointTuple;
}

export type RuntimeOcclusion =
  | { readonly strategy: 'single-anchor'; readonly anchors: readonly RuntimeOcclusionAnchor[] }
  | {
    readonly strategy: 'segmented-parts';
    readonly anchors: readonly RuntimeOcclusionAnchor[];
    readonly parts: readonly { readonly id: string; readonly anchorId: string }[];
  };

export interface RuntimeShadowMetadata {
  readonly enabled: boolean;
  readonly centerPixels1x: PointTuple;
  readonly radiusPixels1x: PointTuple;
  readonly softRadiusPixels1x: number;
  readonly alpha: number;
  readonly color: number;
  readonly ringCount: number;
}

export interface RuntimePixelBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RuntimeOrientationMetadata {
  readonly stableAssetId: string;
  readonly packageRevision: string;
  readonly candidateKey: string;
  readonly orientation: RuntimeOrientation;
  readonly logicalFootprint: readonly [number, number];
  readonly canvasPixels1x: readonly [number, number];
  readonly pixelAuthoritativeOrigin1x: PointTuple;
  readonly runtimeFootprintPolygon1x: readonly PointTuple[];
  readonly visibleBoundsPixels1x: RuntimePixelBounds;
  readonly hitPolygonPixels1x: readonly PointTuple[];
  readonly depthAnchorPixels1x: PointTuple;
  readonly occlusion: RuntimeOcclusion;
  readonly shadow: RuntimeShadowMetadata;
}

export interface ParsedRuntimeManifest {
  readonly schemaVersion: '1.0.0';
  readonly stableAssetId: string;
  readonly packageRevision: string;
  readonly candidateKey: string;
  readonly defaultResolution: RuntimeAssetResolution;
  readonly representations: readonly RuntimeImagePointer[];
}

export interface ParsedRuntimePackage {
  readonly manifest: ParsedRuntimeManifest;
  readonly metadataByOrientation: Record<'o000' | 'o090', RuntimeOrientationMetadata>;
  requireSingleAnchor(orientation: 'o000' | 'o090'): RuntimeOcclusionAnchor;
}

export interface RuntimePreloadPlan {
  readonly texts: readonly RuntimeFilePointer[];
  readonly images: readonly {
    readonly key: string;
    readonly url: string;
    readonly sha256: string;
    readonly binaryKey: string;
    readonly displayScale: number;
  }[];
}

const TEXTURE_KEY = /^llm\.asset::[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+::[a-z0-9][a-z0-9-]*::o(?:000|090|180|270)::(?:1x|2x)$/;
const PUBLIC_URL = /^(?:\/assets\/runtime\/[a-z0-9/_\.-]+|source-authority:[a-z0-9/:._-]+)$/;
const SHA256 = /^[A-F0-9]{64}$/;
const ASSET_ID = /^[a-z0-9]+(?:\/[a-z0-9][a-z0-9-]*)+$/;
const REVISION = /^[a-z0-9][a-z0-9-]*$/;
const ORIENTATIONS: readonly RuntimeOrientation[] = ['o000', 'o090', 'o180', 'o270'];

export function resolveAssetResolution(value: unknown): RuntimeAssetResolution {
  if (value === undefined || value === '1x') return '1x';
  if (value === '2x') return '2x';
  throw new Error(`Unsupported runtime asset resolution '${String(value)}'.`);
}

export function createRuntimePreloadPlan(bootstrap: RuntimeBootstrap, resolution: RuntimeAssetResolution): RuntimePreloadPlan {
  const images = bootstrap.images
    .filter((image) => image.resolution === resolution)
    .map((image) => ({
      key: image.texture_key,
      url: image.public_url,
      sha256: image.sha256,
      binaryKey: `${image.texture_key}::sha256`,
      displayScale: 1 / image.pixel_scale,
    }));
  if (images.length !== 2) throw new Error(`Runtime package must provide exactly two ${resolution} orientation images.`);
  if (images.some((image) => image.url.includes('master'))) throw new Error('Master renders are forbidden at runtime.');
  return {
    texts: [bootstrap.acceptance, bootstrap.manifest, ...bootstrap.metadata],
    images,
  };
}

export function resolveRuntimeAssetFailure(options: { readonly production: boolean; readonly explicitDevelopmentFallback: boolean }): 'fail-closed' | 'graphics-fallback' {
  return !options.production && options.explicitDevelopmentFallback ? 'graphics-fallback' : 'fail-closed';
}

export function parseRuntimePackage(source: RuntimePackageSource): ParsedRuntimePackage {
  const acceptance = parseRuntimeAcceptance(source.acceptance);
  const manifest = parseRuntimeManifest(source.manifest);
  const o000 = parseRuntimeOrientationMetadata(source.metadataByOrientation.o000, 'o000');
  const o090 = parseRuntimeOrientationMetadata(source.metadataByOrientation.o090, 'o090');
  for (const identity of [manifest, o000, o090]) {
    if (identity.stableAssetId !== acceptance.stableAssetId || identity.packageRevision !== acceptance.packageRevision || identity.candidateKey !== acceptance.candidateKey) {
      throw new Error('Acceptance, manifest, and metadata identities must match.');
    }
  }
  const deployedPointers = [source.bootstrap.manifest, ...source.bootstrap.metadata, ...source.bootstrap.images.map((image) => ({ url: image.public_url, sha256: image.sha256 }))];
  for (const pointer of deployedPointers) {
    if (!acceptance.lockedFiles.some((file) => file.runtimeDeployed && file.path === pointer.url && file.sha256 === pointer.sha256)) {
      throw new Error(`Detached acceptance does not lock runtime file '${pointer.url}'.`);
    }
  }
  for (const representation of manifest.representations) {
    if (!source.bootstrap.images.some((image) => image.texture_key === representation.texture_key && image.public_url === representation.public_url && image.sha256 === representation.sha256)) {
      throw new Error(`Manifest representation '${representation.texture_key}' is not pinned by the bootstrap.`);
    }
  }
  for (const metadata of [o000, o090]) {
    if (metadata.logicalFootprint[0] !== 2 || metadata.logicalFootprint[1] !== 2) throw new Error(`${metadata.orientation} must keep the accepted 2x2 logical footprint.`);
  }
  return {
    manifest,
    metadataByOrientation: { o000, o090 },
    requireSingleAnchor(orientation) {
      const occlusion = orientation === 'o000' ? o000.occlusion : o090.occlusion;
      if (occlusion.strategy !== 'single-anchor') throw new Error('Segmented occlusion rendering is not implemented until the C4 facility contract.');
      if (occlusion.anchors.length !== 1) throw new Error(`${orientation} must provide exactly one C0 occlusion anchor.`);
      return occlusion.anchors[0];
    },
  };
}

export interface ParsedRuntimeAcceptance {
  readonly stableAssetId: string;
  readonly packageRevision: string;
  readonly candidateKey: string;
  readonly lockedFiles: readonly { readonly path: string; readonly sha256: string; readonly runtimeDeployed: boolean }[];
}

export function parseRuntimeAcceptance(value: unknown): ParsedRuntimeAcceptance {
  const record = object(value, 'acceptance');
  exactKeys(record, [
    'schema_version', 'record_type', 'status', 'stable_asset_id', 'package_revision', 'candidate_key',
    'accepted_at', 'authority', 'contract_decisions', 'locked_files', 'immutability',
  ], 'acceptance');
  literal(record.schema_version, '1.0.0', 'acceptance.schema_version');
  literal(record.record_type, 'runtime-package-acceptance', 'acceptance.record_type');
  literal(record.status, 'accepted', 'acceptance.status');
  literal(record.authority, 'runtime-package-promotion-authority', 'acceptance.authority');
  const stableAssetId = assetId(record.stable_asset_id, 'acceptance.stable_asset_id');
  const packageRevision = revision(record.package_revision, 'acceptance.package_revision');
  const candidateKey = string(record.candidate_key, 'acceptance.candidate_key');
  dateTime(record.accepted_at, 'acceptance.accepted_at');
  const decisions = object(record.contract_decisions, 'acceptance.contract_decisions');
  exactKeys(decisions, ['identity_resolution', 'depth_shadow', 'schema_acceptance'], 'acceptance.contract_decisions');
  literal(decisions.identity_resolution, 'A3-revisioned-key-1x-default-explicit-2x-tier', 'acceptance.contract_decisions.identity_resolution');
  literal(decisions.depth_shadow, 'shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow', 'acceptance.contract_decisions.depth_shadow');
  literal(decisions.schema_acceptance, 'strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock', 'acceptance.contract_decisions.schema_acceptance');
  const lockedFiles = array(record.locked_files, 'acceptance.locked_files').map((value, index) => {
    const file = object(value, `acceptance.locked_files[${index}]`);
    exactKeys(file, ['role', 'path', 'sha256', 'runtime_deployed'], `acceptance.locked_files[${index}]`);
    string(file.role, `acceptance.locked_files[${index}].role`);
    const path = string(file.path, `acceptance.locked_files[${index}].path`);
    const hash = sha256(file.sha256, `acceptance.locked_files[${index}].sha256`);
    if (typeof file.runtime_deployed !== 'boolean') throw new Error(`acceptance.locked_files[${index}].runtime_deployed must be boolean.`);
    return { path, sha256: hash, runtimeDeployed: file.runtime_deployed };
  });
  if (lockedFiles.length < 1) throw new Error('acceptance.locked_files must contain at least one file.');
  literal(record.immutability, 'any-locked-byte-or-contract-semantic-change-requires-new-package-revision', 'acceptance.immutability');
  return { stableAssetId, packageRevision, candidateKey, lockedFiles };
}

export function parseRuntimeManifest(value: unknown): ParsedRuntimeManifest {
  const record = object(value, 'manifest');
  exactKeys(record, [
    'schema_version', 'record_type', 'stable_asset_id', 'package_revision', 'candidate_key', 'status',
    'logical_pixel_unit', 'tile_basis_1x', 'default_resolution', 'master_runtime_allowed', 'orientations',
  ], 'manifest');
  literal(record.schema_version, '1.0.0', 'manifest.schema_version');
  literal(record.record_type, 'runtime-package-manifest', 'manifest.record_type');
  literal(record.status, 'accepted', 'manifest.status');
  literal(record.logical_pixel_unit, '1x-pixel', 'manifest.logical_pixel_unit');
  literal(record.master_runtime_allowed, false, 'manifest.master_runtime_allowed');
  const tileBasis = integerTuple(record.tile_basis_1x, 'manifest.tile_basis_1x');
  if (tileBasis[0] !== 64 || tileBasis[1] !== 32) throw new Error('Runtime manifest must use the accepted 64x32 tile basis.');
  const stableAssetId = assetId(record.stable_asset_id, 'manifest.stable_asset_id');
  const packageRevision = revision(record.package_revision, 'manifest.package_revision');
  const candidateKey = string(record.candidate_key, 'manifest.candidate_key');
  const defaultResolution = resolution(record.default_resolution, 'manifest.default_resolution');
  if (defaultResolution !== '1x') throw new Error('manifest.default_resolution must be 1x under A3.');
  const orientations = array(record.orientations, 'manifest.orientations');
  if (orientations.length !== 2) throw new Error('C0 manifest must provide exactly o000 and o090.');
  const representations: RuntimeImagePointer[] = [];
  const found = new Set<string>();
  for (const entryValue of orientations) {
    const entry = object(entryValue, 'manifest.orientation');
    exactKeys(entry, ['orientation', 'metadata_public_url', 'representations'], 'manifest.orientation');
    const orientation = orientationValue(entry.orientation, 'manifest.orientation.orientation');
    if (orientation !== 'o000' && orientation !== 'o090') throw new Error(`C0 does not provide '${orientation}'.`);
    if (found.has(orientation)) throw new Error(`Duplicate orientation '${orientation}'.`);
    found.add(orientation);
    publicUrl(string(entry.metadata_public_url, 'metadata_public_url'), 'metadata public URL');
    const entries = array(entry.representations, 'representations');
    if (entries.length !== 2) throw new Error(`${orientation} must provide exactly 1x and 2x.`);
    for (const representationValue of entries) representations.push(parseRepresentation(representationValue, stableAssetId, packageRevision, orientation));
  }
  for (const orientation of ['o000', 'o090'] as const) {
    for (const selectedResolution of ['1x', '2x'] as const) {
      if (!representations.some((item) => item.texture_key.endsWith(`::${orientation}::${selectedResolution}`))) throw new Error(`Missing ${orientation} ${selectedResolution} representation.`);
    }
  }
  return { schemaVersion: '1.0.0', stableAssetId, packageRevision, candidateKey, defaultResolution, representations };
}

function parseRepresentation(value: unknown, stableAssetId: string, packageRevision: string, orientation: RuntimeOrientation): RuntimeImagePointer {
  const record = object(value, 'representation');
  exactKeys(record, ['resolution', 'pixel_scale', 'texture_key', 'public_url', 'sha256', 'dimensions'], 'representation');
  const selectedResolution = resolution(record.resolution, 'representation.resolution');
  const pixelScale = integer(record.pixel_scale, 'representation.pixel_scale');
  if (pixelScale !== (selectedResolution === '1x' ? 1 : 2)) throw new Error('Representation pixel scale does not match its resolution.');
  const key = string(record.texture_key, 'representation.texture_key');
  const expectedKey = `llm.asset::${stableAssetId}::${packageRevision}::${orientation}::${selectedResolution}`;
  if (!TEXTURE_KEY.test(key) || key !== expectedKey) throw new Error(`Invalid or non-revisioned texture key '${key}'.`);
  const url = publicUrl(string(record.public_url, 'representation.public_url'), 'representation public URL');
  if (url.includes('master')) throw new Error('Master renders are forbidden at runtime.');
  const dimensions = integerTuple(record.dimensions, 'representation.dimensions');
  const expectedDimensions: readonly [number, number] = selectedResolution === '1x' ? [256, 205] : [512, 410];
  if (dimensions[0] !== expectedDimensions[0] || dimensions[1] !== expectedDimensions[1]) throw new Error(`Invalid ${selectedResolution} dimensions.`);
  return {
    resolution: selectedResolution,
    pixel_scale: pixelScale,
    texture_key: key,
    public_url: url,
    sha256: sha256(record.sha256, 'representation.sha256'),
    dimensions,
  };
}

export function parseRuntimeOrientationMetadata(value: unknown, expectedOrientation: 'o000' | 'o090'): RuntimeOrientationMetadata {
  const record = object(value, `metadata.${expectedOrientation}`);
  exactKeys(record, [
    'schema_version', 'record_type', 'stable_asset_id', 'package_revision', 'candidate_key', 'orientation',
    'logical_footprint', 'canvas_pixels_1x', 'pixel_authoritative_origin_1x', 'runtime_footprint_polygon_1x',
    'ground_contact', 'alpha_geometry', 'depth_anchor', 'occlusion', 'shadow', 'axis_mapping', 'source_metadata',
  ], `metadata.${expectedOrientation}`);
  literal(record.schema_version, '1.0.0', 'metadata.schema_version');
  literal(record.record_type, 'runtime-orientation-metadata', 'metadata.record_type');
  literal(record.orientation, expectedOrientation, 'metadata.orientation');
  const stableAssetId = assetId(record.stable_asset_id, 'metadata.stable_asset_id');
  const packageRevision = revision(record.package_revision, 'metadata.package_revision');
  string(record.candidate_key, 'metadata.candidate_key');
  const logicalFootprint = positiveIntegerTuple(record.logical_footprint, 'metadata.logical_footprint');
  const canvasPixels1x = positiveIntegerTuple(record.canvas_pixels_1x, 'metadata.canvas_pixels_1x');
  const pixelAuthoritativeOrigin1x = point(record.pixel_authoritative_origin_1x, 'metadata.pixel_authoritative_origin_1x');
  const runtimeFootprintPolygon1x = points(record.runtime_footprint_polygon_1x, 4, 'metadata.runtime_footprint_polygon_1x');
  if (runtimeFootprintPolygon1x.length !== 4) throw new Error('metadata.runtime_footprint_polygon_1x must contain exactly four points.');
  validateFootprintPolygon(pixelAuthoritativeOrigin1x, runtimeFootprintPolygon1x);
  parseGroundContact(record.ground_contact);
  const alpha = parseAlphaGeometry(record.alpha_geometry, canvasPixels1x);
  const depthAnchor = parseDepthAnchor(record.depth_anchor);
  const occlusion = parseOcclusion(record.occlusion);
  if (!occlusion.anchors.some((anchor) => closePoint(anchor.pixels1x, depthAnchor))) throw new Error('Occlusion anchors must include the declared depth anchor.');
  const shadow = parseShadow(record.shadow);
  parseAxisMapping(record.axis_mapping);
  parseSourceMetadata(record.source_metadata);
  return {
    stableAssetId,
    packageRevision,
    candidateKey: string(record.candidate_key, 'metadata.candidate_key'),
    orientation: expectedOrientation,
    logicalFootprint,
    canvasPixels1x,
    pixelAuthoritativeOrigin1x,
    runtimeFootprintPolygon1x,
    visibleBoundsPixels1x: alpha.visibleBoundsPixels1x,
    hitPolygonPixels1x: alpha.hitPolygonPixels1x,
    depthAnchorPixels1x: depthAnchor,
    occlusion,
    shadow,
  };
}

function parseGroundContact(value: unknown): void {
  const record = object(value, 'ground_contact');
  exactKeys(record, ['plane_z_bu', 'footprint_center_pixels_1x', 'physical_support_count', 'all_supports_inside_footprint'], 'ground_contact');
  literal(record.plane_z_bu, 0, 'ground_contact.plane_z_bu');
  point(record.footprint_center_pixels_1x, 'ground_contact.footprint_center_pixels_1x');
  if (integer(record.physical_support_count, 'ground_contact.physical_support_count') < 1) throw new Error('Ground contact needs physical supports.');
  literal(record.all_supports_inside_footprint, true, 'ground_contact.all_supports_inside_footprint');
}

function parseAlphaGeometry(value: unknown, canvasPixels1x: readonly [number, number]): {
  readonly visibleBoundsPixels1x: RuntimePixelBounds;
  readonly hitPolygonPixels1x: readonly PointTuple[];
} {
  const record = object(value, 'alpha_geometry');
  exactKeys(record, ['visible_bounds_1x', 'opaque_bounds_1x', 'hit_polygon_pixels_1x', 'visible_threshold', 'opaque_threshold', 'transparent_rgb'], 'alpha_geometry');
  const visibleBoundsPixels1x = parseBounds(record.visible_bounds_1x, canvasPixels1x, 'visible_bounds_1x');
  parseBounds(record.opaque_bounds_1x, canvasPixels1x, 'opaque_bounds_1x');
  literal(record.visible_threshold, 1, 'visible_threshold');
  literal(record.opaque_threshold, 128, 'opaque_threshold');
  const transparent = array(record.transparent_rgb, 'transparent_rgb');
  if (transparent.length !== 3 || transparent.some((item) => item !== 0)) throw new Error('Transparent RGB must be [0,0,0].');
  return {
    visibleBoundsPixels1x,
    hitPolygonPixels1x: points(record.hit_polygon_pixels_1x, 3, 'hit_polygon_pixels_1x'),
  };
}

function parseDepthAnchor(value: unknown): PointTuple {
  const record = object(value, 'depth_anchor');
  exactKeys(record, ['reference', 'object', 'pixels_1x'], 'depth_anchor');
  literal(record.reference, 'physical-ground-support-with-maximum-grid-x-plus-y', 'depth_anchor.reference');
  string(record.object, 'depth_anchor.object');
  return point(record.pixels_1x, 'depth_anchor.pixels_1x');
}

function parseOcclusion(value: unknown): RuntimeOcclusion {
  const record = object(value, 'occlusion');
  const strategy = record.strategy;
  if (strategy === 'single-anchor') {
    exactKeys(record, ['strategy', 'anchors'], 'occlusion');
    const anchors = parseOcclusionAnchors(record.anchors);
    if (anchors.length !== 1) throw new Error('single-anchor occlusion must provide exactly one anchor.');
    return { strategy, anchors };
  }
  if (strategy === 'segmented-parts') {
    exactKeys(record, ['strategy', 'anchors', 'parts'], 'occlusion');
    const anchors = parseOcclusionAnchors(record.anchors);
    const anchorIds = new Set(anchors.map((anchor) => anchor.id));
    const parts = array(record.parts, 'occlusion.parts').map((value) => {
      const part = object(value, 'occlusion.part');
      exactKeys(part, ['id', 'anchor_id'], 'occlusion.part');
      const id = string(part.id, 'occlusion.part.id');
      const anchorId = string(part.anchor_id, 'occlusion.part.anchor_id');
      if (!anchorIds.has(anchorId)) throw new Error(`Occlusion part '${id}' references missing anchor '${anchorId}'.`);
      return { id, anchorId };
    });
    if (parts.length < 1) throw new Error('Segmented occlusion requires parts.');
    return { strategy, anchors, parts };
  }
  throw new Error(`Unsupported occlusion strategy '${String(strategy)}'.`);
}

function parseOcclusionAnchors(value: unknown): readonly RuntimeOcclusionAnchor[] {
  const anchors = array(value, 'occlusion.anchors').map((entry) => {
    const anchor = object(entry, 'occlusion.anchor');
    exactKeys(anchor, ['id', 'pixels_1x'], 'occlusion.anchor');
    return { id: string(anchor.id, 'occlusion.anchor.id'), pixels1x: point(anchor.pixels_1x, 'occlusion.anchor.pixels_1x') };
  });
  if (anchors.length < 1) throw new Error('Occlusion requires at least one anchor.');
  return anchors;
}

function parseShadow(value: unknown): RuntimeShadowMetadata {
  const record = object(value, 'shadow');
  exactKeys(record, ['enabled', 'shape', 'center_pixels_1x', 'radius_pixels_1x', 'soft_radius_pixels_1x', 'alpha', 'color_srgb', 'blend_mode', 'ring_count', 'baked_into_body_png'], 'shadow');
  if (typeof record.enabled !== 'boolean') throw new Error('shadow.enabled must be boolean.');
  literal(record.shape, 'ellipse', 'shadow.shape');
  literal(record.blend_mode, 'normal-source-over', 'shadow.blend_mode');
  literal(record.baked_into_body_png, false, 'shadow.baked_into_body_png');
  const color = string(record.color_srgb, 'shadow.color_srgb');
  if (!/^#[A-F0-9]{6}$/.test(color)) throw new Error('shadow.color_srgb must be uppercase hexadecimal.');
  const alpha = number(record.alpha, 'shadow.alpha');
  if (alpha < 0 || alpha > 1) throw new Error('shadow.alpha must be between zero and one.');
  const ringCount = integer(record.ring_count, 'shadow.ring_count');
  if (ringCount < 1 || ringCount > 32) throw new Error('shadow.ring_count is out of range.');
  if (ringCount !== 8) throw new Error('shadow.ring_count must be 8 under S2.');
  const softRadiusPixels1x = number(record.soft_radius_pixels_1x, 'shadow.soft_radius_pixels_1x');
  if (softRadiusPixels1x < 0) throw new Error('shadow.soft_radius_pixels_1x must be zero or greater.');
  return {
    enabled: record.enabled,
    centerPixels1x: point(record.center_pixels_1x, 'shadow.center_pixels_1x'),
    radiusPixels1x: point(record.radius_pixels_1x, 'shadow.radius_pixels_1x'),
    softRadiusPixels1x,
    alpha,
    color: Number.parseInt(color.slice(1), 16),
    ringCount,
  };
}

function parseAxisMapping(value: unknown): void {
  const record = object(value, 'axis_mapping');
  exactKeys(record, ['source_basis', 'runtime_basis', 'source_world_to_runtime_grid_formula', 'changes_global_projection'], 'axis_mapping');
  if (JSON.stringify(record.source_basis) !== '[[32,-16],[-32,-16]]') throw new Error('Invalid source basis.');
  if (JSON.stringify(record.runtime_basis) !== '[[32,16],[-32,16]]') throw new Error('Invalid runtime basis.');
  literal(record.source_world_to_runtime_grid_formula, 'runtime_x=1.5-source_y; runtime_y=1.5-source_x', 'axis_mapping formula');
  literal(record.changes_global_projection, false, 'axis_mapping.changes_global_projection');
}

function parseSourceMetadata(value: unknown): void {
  const record = object(value, 'source_metadata');
  exactKeys(record, ['path', 'sha256'], 'source_metadata');
  string(record.path, 'source_metadata.path');
  sha256(record.sha256, 'source_metadata.sha256');
}

function parseBounds(
  value: unknown,
  canvasPixels1x: readonly [number, number],
  label: string,
): RuntimePixelBounds {
  const record = object(value, label);
  exactKeys(record, ['x', 'y', 'width', 'height'], label);
  const x = integer(record.x, `${label}.x`);
  const y = integer(record.y, `${label}.y`);
  const width = integer(record.width, `${label}.width`);
  const height = integer(record.height, `${label}.height`);
  if (x < 0 || y < 0) throw new Error(`${label}.x and ${label}.y must be zero or greater.`);
  if (width < 1 || height < 1) throw new Error(`${label}.width and ${label}.height must be one or greater.`);
  if (x + width > canvasPixels1x[0] || y + height > canvasPixels1x[1]) throw new Error(`${label} must stay inside the accepted canvas.`);
  return { x, y, width, height };
}

function validateFootprintPolygon(origin: PointTuple, polygon: readonly PointTuple[]): void {
  const expected: readonly PointTuple[] = [
    [origin[0], origin[1] - 16],
    [origin[0] + 64, origin[1] + 16],
    [origin[0], origin[1] + 48],
    [origin[0] - 64, origin[1] + 16],
  ];
  if (!polygon.every((value, index) => closePoint(value, expected[index]))) throw new Error('Runtime footprint polygon does not match the 64x32 2x2 contract.');
}

function closePoint(left: PointTuple, right: PointTuple): boolean {
  return Math.abs(left[0] - right[0]) <= 1e-5 && Math.abs(left[1] - right[1]) <= 1e-5;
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

function string(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function number(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function integer(value: unknown, label: string): number {
  const result = number(value, label);
  if (!Number.isInteger(result)) throw new Error(`${label} must be an integer.`);
  return result;
}

function literal<T>(value: unknown, expected: T, label: string): asserts value is T {
  if (value !== expected) throw new Error(`${label} must be '${String(expected)}'.`);
}

function point(value: unknown, label: string): PointTuple {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must have two values.`);
  return [number(values[0], `${label}[0]`), number(values[1], `${label}[1]`)];
}

function integerTuple(value: unknown, label: string): readonly [number, number] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must have two values.`);
  return [integer(values[0], `${label}[0]`), integer(values[1], `${label}[1]`)];
}

function positiveIntegerTuple(value: unknown, label: string): readonly [number, number] {
  const result = integerTuple(value, label);
  if (result[0] < 1 || result[1] < 1) throw new Error(`${label} values must be one or greater.`);
  return result;
}

function points(value: unknown, minimum: number, label: string): readonly PointTuple[] {
  const values = array(value, label);
  if (values.length < minimum) throw new Error(`${label} must contain at least ${minimum} points.`);
  return values.map((entry, index) => point(entry, `${label}[${index}]`));
}

function resolution(value: unknown, label: string): RuntimeAssetResolution {
  if (value !== '1x' && value !== '2x') throw new Error(`${label} must be 1x or 2x.`);
  return value;
}

function orientationValue(value: unknown, label: string): RuntimeOrientation {
  if (!ORIENTATIONS.includes(value as RuntimeOrientation)) throw new Error(`${label} is invalid.`);
  return value as RuntimeOrientation;
}

function publicUrl(value: string, label: string): string {
  if (!PUBLIC_URL.test(value) || value.includes('..') || value.includes('\\')) throw new Error(`${label} '${value}' is not a valid runtime or source-authority URL.`);
  return value;
}

function sha256(value: unknown, label: string): string {
  const result = string(value, label);
  if (!SHA256.test(result)) throw new Error(`${label} must be uppercase SHA-256.`);
  return result;
}

function assetId(value: unknown, label: string): string {
  const result = string(value, label);
  if (!ASSET_ID.test(result)) throw new Error(`${label} must be a stable asset ID.`);
  return result;
}

function revision(value: unknown, label: string): string {
  const result = string(value, label);
  if (!REVISION.test(result)) throw new Error(`${label} must be a package revision.`);
  return result;
}

function dateTime(value: unknown, label: string): string {
  const result = string(value, label);
  const match = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.exec(result);
  if (match === null || Number.isNaN(Date.parse(result))) throw new Error(`${label} must be an RFC 3339 date-time.`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const daysInMonth = month >= 1 && month <= 12 ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 0;
  if (day < 1 || day > daysInMonth) throw new Error(`${label} must be an RFC 3339 date-time.`);
  return result;
}
