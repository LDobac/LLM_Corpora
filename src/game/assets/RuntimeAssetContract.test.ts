import { describe, expect, it } from 'vitest';
import {
  createRuntimePreloadPlan,
  parseRuntimePackage,
  resolveAssetResolution,
  resolveRuntimeAssetFailure,
  type RuntimePackageSource,
} from './RuntimeAssetContract';

const source = makeSource();

describe('runtime asset contract', () => {
  it('parses the accepted C0 package without deriving its contract from the sample', () => {
    const parsed = parseRuntimePackage(source);

    expect(parsed.manifest.schemaVersion).toBe('1.0.0');
    expect(parsed.manifest.stableAssetId).toBe('furniture/research-seat');
    expect(parsed.metadataByOrientation.o000.logicalFootprint).toEqual([2, 2]);
    expect(parsed.metadataByOrientation.o090.logicalFootprint).toEqual([2, 2]);
    expect(parsed.metadataByOrientation.o000.pixelAuthoritativeOrigin1x).toEqual([128.000031, 110.01512]);
    expect(parsed.metadataByOrientation.o090.pixelAuthoritativeOrigin1x).toEqual([128.000015, 110.015114]);
    expect(parsed.metadataByOrientation.o000.visibleBoundsPixels1x).toEqual({ x: 71, y: 50, width: 82, height: 86 });
  });

  it('fails closed on unknown fields, non-revisioned keys, or authoring paths used as public URLs', () => {
    expect(() => parseRuntimePackage(makeSource({ manifestExtra: { surprise: true } }))).toThrow(/unknown field 'surprise'/);
    expect(() => parseRuntimePackage(makeSource({ textureKey: 'furniture/research-seat' }))).toThrow(/texture key/);
    expect(() => parseRuntimePackage(makeSource({ publicUrl: 'C:\\Workspace\\seat.png' }))).toThrow(/public URL/);
  });

  it('keeps logical coordinates in 1x pixels and selects 2x only through an explicit quality tier', () => {
    expect(resolveAssetResolution(undefined)).toBe('1x');
    expect(resolveAssetResolution('1x')).toBe('1x');
    expect(resolveAssetResolution('2x')).toBe('2x');
    expect(() => resolveAssetResolution('master-4x')).toThrow(/Unsupported runtime asset resolution/);

    const oneX = createRuntimePreloadPlan(source.bootstrap, '1x');
    expect(oneX.images.map((image) => [image.key, image.url, image.displayScale])).toEqual([
      ['llm.asset::furniture/research-seat::c0-r02t01::o000::1x', '/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o000_c0-r02t01_1x.png', 1],
      ['llm.asset::furniture/research-seat::c0-r02t01::o090::1x', '/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_o090_c0-r02t01_1x.png', 1],
    ]);

    const twoX = createRuntimePreloadPlan(source.bootstrap, '2x');
    expect(twoX.images.map((image) => [image.key, image.displayScale])).toEqual([
      ['llm.asset::furniture/research-seat::c0-r02t01::o000::2x', 0.5],
      ['llm.asset::furniture/research-seat::c0-r02t01::o090::2x', 0.5],
    ]);
    expect(twoX.images.every((image) => !image.url.includes('master'))).toBe(true);
  });

  it('allows a future segmented occlusion schema but rejects it at the C0 renderer boundary', () => {
    const segmented = makeSource();
    segmented.metadataByOrientation.o000.occlusion = {
      strategy: 'segmented-parts',
      anchors: [
        { id: 'back', pixels_1x: [144.640045, 111.295122] },
        { id: 'front', pixels_1x: [140, 120] },
      ],
      parts: [
        { id: 'back-part', anchor_id: 'back' },
        { id: 'front-part', anchor_id: 'front' },
      ],
    };

    const parsed = parseRuntimePackage(segmented);
    expect(parsed.metadataByOrientation.o000.occlusion.strategy).toBe('segmented-parts');
    expect(() => parsed.requireSingleAnchor('o000')).toThrow(/not implemented until the C4 facility contract/);
  });

  it('permits Graphics fallback only in development with an explicit flag', () => {
    expect(resolveRuntimeAssetFailure({ production: true, explicitDevelopmentFallback: true })).toBe('fail-closed');
    expect(resolveRuntimeAssetFailure({ production: false, explicitDevelopmentFallback: false })).toBe('fail-closed');
    expect(resolveRuntimeAssetFailure({ production: false, explicitDevelopmentFallback: true })).toBe('graphics-fallback');
  });

  it('rejects values forbidden by the authoritative machine schema', () => {
    const wrongDecision = makeSource();
    (wrongDecision.acceptance as { contract_decisions: { identity_resolution: string } }).contract_decisions.identity_resolution = 'A3';
    expect(() => parseRuntimePackage(wrongDecision)).toThrow(/identity_resolution/);

    const invalidBounds = makeSource();
    ((invalidBounds.metadataByOrientation.o000.alpha_geometry as { visible_bounds_1x: { width: number } }).visible_bounds_1x).width = 0;
    expect(() => parseRuntimePackage(invalidBounds)).toThrow(/visible_bounds_1x.width/);

    const overflowingBounds = makeSource();
    ((overflowingBounds.metadataByOrientation.o000.alpha_geometry as { visible_bounds_1x: { y: number } }).visible_bounds_1x).y = 200;
    expect(() => parseRuntimePackage(overflowingBounds)).toThrow(/visible_bounds_1x.*canvas/i);

    const invalidShadow = makeSource();
    (invalidShadow.metadataByOrientation.o000.shadow as { soft_radius_pixels_1x: number }).soft_radius_pixels_1x = -1;
    expect(() => parseRuntimePackage(invalidShadow)).toThrow(/soft_radius_pixels_1x/);

    const duplicateSingleAnchor = makeSource();
    (duplicateSingleAnchor.metadataByOrientation.o000.occlusion as { anchors: unknown[] }).anchors.push({ id: 'second', pixels_1x: [144.640045, 111.295122] });
    expect(() => parseRuntimePackage(duplicateSingleAnchor)).toThrow(/exactly one anchor/);

    const invalidDate = makeSource();
    (invalidDate.acceptance as { accepted_at: string }).accepted_at = '2026-02-30T00:00:00Z';
    expect(() => parseRuntimePackage(invalidDate)).toThrow(/RFC 3339 date-time/);

    const nonDefaultTier = makeSource();
    (nonDefaultTier.manifest as { default_resolution: string }).default_resolution = '2x';
    expect(() => parseRuntimePackage(nonDefaultTier)).toThrow(/default_resolution/);

    const nonS2RingCount = makeSource();
    (nonS2RingCount.metadataByOrientation.o000.shadow as { ring_count: number }).ring_count = 7;
    expect(() => parseRuntimePackage(nonS2RingCount)).toThrow(/ring_count/);
  });
});

function makeSource(overrides: { readonly manifestExtra?: Record<string, unknown>; readonly textureKey?: string; readonly publicUrl?: string } = {}): RuntimePackageSource {
  const representation = (orientation: 'o000' | 'o090', resolution: '1x' | '2x') => ({
    resolution,
    pixel_scale: resolution === '1x' ? 1 : 2,
    texture_key: overrides.textureKey ?? `llm.asset::furniture/research-seat::c0-r02t01::${orientation}::${resolution}`,
    public_url: overrides.publicUrl ?? `/assets/runtime/furniture/research-seat/c0-r02t01/furniture_research-seat_${orientation}_c0-r02t01_${resolution}.png`,
    sha256: resolution === '1x' ? 'A'.repeat(64) : 'B'.repeat(64),
    dimensions: resolution === '1x' ? [256, 205] : [512, 410],
  });
  const metadata = (orientation: 'o000' | 'o090') => ({
    schema_version: '1.0.0',
    record_type: 'runtime-orientation-metadata',
    stable_asset_id: 'furniture/research-seat',
    package_revision: 'c0-r02t01',
    candidate_key: 'furniture/research-seat.c0-r02t01-r2',
    orientation,
    logical_footprint: [2, 2],
    canvas_pixels_1x: [256, 205],
    pixel_authoritative_origin_1x: orientation === 'o000' ? [128.000031, 110.01512] : [128.000015, 110.015114],
    runtime_footprint_polygon_1x: orientation === 'o000'
      ? [[128.000031, 94.01512], [192.000031, 126.01512], [128.000031, 158.01512], [64.000031, 126.01512]]
      : [[128.000015, 94.015114], [192.000015, 126.015114], [128.000015, 158.015114], [64.000015, 126.015114]],
    ground_contact: {
      plane_z_bu: 0,
      footprint_center_pixels_1x: orientation === 'o000' ? [128.000046, 126.015123] : [128.000015, 126.015117],
      physical_support_count: 8,
      all_supports_inside_footprint: true,
    },
    alpha_geometry: {
      visible_bounds_1x: { x: 71, y: 50, width: 82, height: 86 },
      opaque_bounds_1x: { x: 71, y: 51, width: 82, height: 84 },
      hit_polygon_pixels_1x: [[71.5, 79.5], [126.5, 51.5], [152.5, 106.5]],
      visible_threshold: 1,
      opaque_threshold: 128,
      transparent_rgb: [0, 0, 0],
    },
    depth_anchor: {
      reference: 'physical-ground-support-with-maximum-grid-x-plus-y',
      object: orientation === 'o000' ? 'S3_T_Foot' : 'S1_T_Foot',
      pixels_1x: orientation === 'o000' ? [144.640045, 111.295122] : [123.200027, 102.175122],
    },
    occlusion: {
      strategy: 'single-anchor',
      anchors: [{ id: 'primary', pixels_1x: orientation === 'o000' ? [144.640045, 111.295122] : [123.200027, 102.175122] }],
    },
    shadow: {
      enabled: true,
      shape: 'ellipse',
      center_pixels_1x: orientation === 'o000' ? [111.5, 136] : [137.5, 139],
      radius_pixels_1x: orientation === 'o000' ? [37.5, 3] : [29.5, 3],
      soft_radius_pixels_1x: 3,
      alpha: 0.19,
      color_srgb: '#0B1722',
      blend_mode: 'normal-source-over',
      ring_count: 8,
      baked_into_body_png: false,
    },
    axis_mapping: {
      source_basis: [[32, -16], [-32, -16]],
      runtime_basis: [[32, 16], [-32, 16]],
      source_world_to_runtime_grid_formula: 'runtime_x=1.5-source_y; runtime_y=1.5-source_x',
      changes_global_projection: false,
    },
    source_metadata: {
      path: `C:\\Workspace\\${orientation}.metadata.json`,
      sha256: '9'.repeat(64),
    },
  });
  const manifest = {
    schema_version: '1.0.0',
    record_type: 'runtime-package-manifest',
    stable_asset_id: 'furniture/research-seat',
    package_revision: 'c0-r02t01',
    candidate_key: 'furniture/research-seat.c0-r02t01-r2',
    status: 'accepted',
    logical_pixel_unit: '1x-pixel',
    tile_basis_1x: [64, 32],
    default_resolution: '1x',
    master_runtime_allowed: false,
    orientations: [
      { orientation: 'o000', metadata_public_url: '/assets/runtime/furniture/research-seat/c0-r02t01/o000.metadata.json', representations: [representation('o000', '1x'), representation('o000', '2x')] },
      { orientation: 'o090', metadata_public_url: '/assets/runtime/furniture/research-seat/c0-r02t01/o090.metadata.json', representations: [representation('o090', '1x'), representation('o090', '2x')] },
    ],
    ...overrides.manifestExtra,
  };
  const bootstrap = {
    acceptance: { key: 'runtime.package.acceptance', url: '/assets/runtime/furniture/research-seat/c0-r02t01/acceptance.json', sha256: 'C'.repeat(64) },
    manifest: { key: 'runtime.package.manifest', url: '/assets/runtime/furniture/research-seat/c0-r02t01/manifest.json', sha256: 'D'.repeat(64) },
    metadata: [
      { orientation: 'o000', key: 'runtime.package.metadata.o000', url: '/assets/runtime/furniture/research-seat/c0-r02t01/o000.metadata.json', sha256: 'E'.repeat(64) },
      { orientation: 'o090', key: 'runtime.package.metadata.o090', url: '/assets/runtime/furniture/research-seat/c0-r02t01/o090.metadata.json', sha256: 'F'.repeat(64) },
    ],
    images: manifest.orientations.flatMap((entry) => entry.representations),
  };
  return {
    bootstrap,
    acceptance: {
      schema_version: '1.0.0', record_type: 'runtime-package-acceptance', status: 'accepted',
      stable_asset_id: 'furniture/research-seat', package_revision: 'c0-r02t01', candidate_key: 'furniture/research-seat.c0-r02t01-r2',
      accepted_at: '2026-08-15T00:00:00+09:00', authority: 'runtime-package-promotion-authority',
      contract_decisions: {
        identity_resolution: 'A3-revisioned-key-1x-default-explicit-2x-tier',
        depth_shadow: 'shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow',
        schema_acceptance: 'strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock',
      },
      locked_files: [
        { role: 'runtime-manifest', path: bootstrap.manifest.url, sha256: bootstrap.manifest.sha256, runtime_deployed: true },
        ...bootstrap.metadata.map((pointer) => ({ role: `runtime-metadata-${pointer.orientation}`, path: pointer.url, sha256: pointer.sha256, runtime_deployed: true })),
        ...bootstrap.images.map((pointer) => ({ role: `png-${pointer.texture_key}`, path: pointer.public_url, sha256: pointer.sha256, runtime_deployed: true })),
      ],
      immutability: 'any-locked-byte-or-contract-semantic-change-requires-new-package-revision',
    },
    manifest,
    metadataByOrientation: { o000: metadata('o000'), o090: metadata('o090') },
  } as unknown as RuntimePackageSource;
}
