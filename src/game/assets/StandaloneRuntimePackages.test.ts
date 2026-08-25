import { describe, expect, it } from 'vitest';
import {
  STANDALONE_RUNTIME_BOOTSTRAPS,
  createStandaloneRuntimePreloadPlan,
  parseStandaloneRuntimePackages,
  resolveStandaloneRackForegroundProjection,
  resolveStandaloneRuntimeProjection,
  resolveStandaloneRuntimeFailure,
  type StandaloneRuntimeBootstrap,
  type StandaloneRuntimePackageSource,
} from './StandaloneRuntimePackages';
import sofaAcceptance from '../../../public/assets/runtime/furniture/sofa/c1-r02p02/acceptance.json?raw';
import sofaManifest from '../../../public/assets/runtime/furniture/sofa/c1-r02p02/manifest.json?raw';
import sofaO000 from '../../../public/assets/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o000_c1-r02p02.metadata.json?raw';
import sofaO090 from '../../../public/assets/runtime/furniture/sofa/c1-r02p02/furniture_sofa_o090_c1-r02p02.metadata.json?raw';
import coffeeAcceptance from '../../../public/assets/runtime/furniture/coffee-machine/c2-b-r01p02/acceptance.json?raw';
import coffeeManifest from '../../../public/assets/runtime/furniture/coffee-machine/c2-b-r01p02/manifest.json?raw';
import coffeeO000 from '../../../public/assets/runtime/furniture/coffee-machine/c2-b-r01p02/furniture_coffee-machine_o000_c2-b-r01p02.metadata.json?raw';
import coffeeO090 from '../../../public/assets/runtime/furniture/coffee-machine/c2-b-r01p02/furniture_coffee-machine_o090_c2-b-r01p02.metadata.json?raw';
import rackAcceptance from '../../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/acceptance.json?raw';
import rackManifest from '../../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/manifest.json?raw';
import rackO000 from '../../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/equipment_compact-rack_o000_c3-b-r02p01.metadata.json?raw';
import rackO090 from '../../../public/assets/runtime/equipment/compact-rack/c3-b-r02p01/equipment_compact-rack_o090_c3-b-r02p01.metadata.json?raw';
import hvacAcceptance from '../../../public/assets/runtime/furniture/data-center-hvac/facility-fixture-r01/acceptance.json?raw';
import hvacManifest from '../../../public/assets/runtime/furniture/data-center-hvac/facility-fixture-r01/manifest.json?raw';
import hvacO000 from '../../../public/assets/runtime/furniture/data-center-hvac/facility-fixture-r01/furniture_data-center-hvac_o000_facility-fixture-r01.metadata.json?raw';
import hvacO090 from '../../../public/assets/runtime/furniture/data-center-hvac/facility-fixture-r01/furniture_data-center-hvac_o090_facility-fixture-r01.metadata.json?raw';
import ventAcceptance from '../../../public/assets/runtime/furniture/data-center-vent/facility-fixture-r01/acceptance.json?raw';
import ventManifest from '../../../public/assets/runtime/furniture/data-center-vent/facility-fixture-r01/manifest.json?raw';
import ventO000 from '../../../public/assets/runtime/furniture/data-center-vent/facility-fixture-r01/furniture_data-center-vent_o000_facility-fixture-r01.metadata.json?raw';
import ventO090 from '../../../public/assets/runtime/furniture/data-center-vent/facility-fixture-r01/furniture_data-center-vent_o090_facility-fixture-r01.metadata.json?raw';
import columnAcceptance from '../../../public/assets/runtime/furniture/ocean-support-column/facility-fixture-r01/acceptance.json?raw';
import columnManifest from '../../../public/assets/runtime/furniture/ocean-support-column/facility-fixture-r01/manifest.json?raw';
import columnO000 from '../../../public/assets/runtime/furniture/ocean-support-column/facility-fixture-r01/furniture_ocean-support-column_o000_facility-fixture-r01.metadata.json?raw';
import columnO090 from '../../../public/assets/runtime/furniture/ocean-support-column/facility-fixture-r01/furniture_ocean-support-column_o090_facility-fixture-r01.metadata.json?raw';

describe('standalone runtime packages', () => {
  it('registers the three fixed facility fixtures as fixed-o000 runtime packages', () => {
    expect(STANDALONE_RUNTIME_BOOTSTRAPS
      .filter((item) => item.rotationPolicy === 'fixed-o000')
      .map((item) => ({
        visualKey: item.visualKey,
        stableAssetId: item.stableAssetId,
        footprint: item.logicalFootprint,
      }))).toEqual([
      {
        visualKey: 'data-center-hvac',
        stableAssetId: 'furniture/data-center-hvac',
        footprint: [2, 1],
      },
      {
        visualKey: 'data-center-vent',
        stableAssetId: 'furniture/data-center-vent',
        footprint: [1, 1],
      },
      {
        visualKey: 'ocean-support-column',
        stableAssetId: 'furniture/ocean-support-column',
        footprint: [1, 1],
      },
    ]);
  });

  it('pins the r02c01 successor acceptances while preserving immutable payload identities', () => {
    expect(STANDALONE_RUNTIME_BOOTSTRAPS.map((item) => ({
      visualKey: item.visualKey,
      acceptanceRevision: item.acceptanceRevision,
      payloadRevision: item.payloadRevision,
      acceptanceSha256: item.acceptance.sha256,
      authoritySemantics: item.authoritySemantics,
    }))).toEqual([
      {
        visualKey: 'sofa', acceptanceRevision: 'c1-r02p02c01', payloadRevision: 'c1-r02p02',
        acceptanceSha256: '14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
      {
        visualKey: 'coffee-machine', acceptanceRevision: 'c2-b-r01p02', payloadRevision: 'c2-b-r01p02',
        acceptanceSha256: '5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
      {
        visualKey: 'compact-rack', acceptanceRevision: 'c3-b-r02p01', payloadRevision: 'c3-b-r02p01',
        acceptanceSha256: 'D3235CB496BE7636267BD8ED766F4FFE6742CE6F4BD03D8CA58B5DCFE4B80C27',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
      {
        visualKey: 'data-center-hvac', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
        acceptanceSha256: '52DE5D0135CCEED7D35CEAA6EBAE46A9F5908C31C494C52B8543E791E2EB9DA4',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
      {
        visualKey: 'data-center-vent', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
        acceptanceSha256: '8F8F7D43B5289AA5EBEE79699DC050A39082F6576D1D6349E2B5119BA5215E0B',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
      {
        visualKey: 'ocean-support-column', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
        acceptanceSha256: '85EFB2262F2CCCE662D30E18F1681E5D560B4D959F0FF9B07D3F49FD1045299B',
        authoritySemantics: 'compatibility-allowlist-not-individual-asset-assignment',
      },
    ]);
  });

  it('creates collision-free A3 preload plans without authoring masters', () => {
    const oneX = createStandaloneRuntimePreloadPlan(STANDALONE_RUNTIME_BOOTSTRAPS, '1x');
    const twoX = createStandaloneRuntimePreloadPlan(STANDALONE_RUNTIME_BOOTSTRAPS, '2x');

    expect(oneX.images).toHaveLength(11);
    expect(twoX.images).toHaveLength(11);
    expect(oneX.images.every((image) => image.displayScale === 1)).toBe(true);
    expect(twoX.images.every((image) => image.displayScale === 0.5)).toBe(true);
    expect([...oneX.texts.map((file) => file.url), ...oneX.images.map((image) => image.url)].some((url) => url.includes('master'))).toBe(false);
    expect(new Set(oneX.images.map((image) => image.key)).size).toBe(oneX.images.length);
    expect(oneX.images.filter((image) => image.key.includes('equipment/compact-rack')).map((image) => image.key)).toEqual([
      'llm.asset::equipment/compact-rack::c3-b-r02p01::o000::body::1x',
      'llm.asset::equipment/compact-rack::c3-b-r02p01::o000::foreground-frame::1x',
      'llm.asset::equipment/compact-rack::c3-b-r02p01::o090::body::1x',
      'llm.asset::equipment/compact-rack::c3-b-r02p01::o090::foreground-frame::1x',
    ]);
  });

  it('rejects texture-key collisions and competing revisions for one stable asset', () => {
    const sofa = STANDALONE_RUNTIME_BOOTSTRAPS[0]!;
    const coffee = STANDALONE_RUNTIME_BOOTSTRAPS[1]!;
    expect(() => createStandaloneRuntimePreloadPlan([sofa, sofa], '1x')).toThrow(/supersession|stable asset/i);
    const collidingCoffee = {
      ...coffee,
      images: coffee.images.map((image, index) => index === 0 ? { ...image, texture_key: sofa.images[0]!.texture_key } : image),
    } satisfies StandaloneRuntimeBootstrap;
    expect(() => createStandaloneRuntimePreloadPlan([sofa, collidingCoffee], '1x')).toThrow(/texture key collision/i);
  });

  it('strictly parses detached acceptance, A3 payload, footprint, hit, depth, and S2 shadow metadata', () => {
    const parsed = parseStandaloneRuntimePackages(STANDALONE_RUNTIME_BOOTSTRAPS.map(makeSource));

    expect(Object.keys(parsed.byVisualKey)).toEqual([
      'sofa',
      'coffee-machine',
      'compact-rack',
      'data-center-hvac',
      'data-center-vent',
      'ocean-support-column',
    ]);
    expect(parsed.byVisualKey.sofa?.metadataByOrientation.o000.logicalFootprint).toEqual([2, 2]);
    expect(parsed.byVisualKey['coffee-machine']?.metadataByOrientation.o000.logicalFootprint).toEqual([1, 1]);
    expect(parsed.byVisualKey['compact-rack']?.metadataByOrientation.o000.shadow.ringCount).toBe(8);
    expect(parsed.byVisualKey['compact-rack']?.metadataByOrientation.o000.rackMount).toEqual({
      capacityU: 6,
      coordinateSpace: 'logical-1x-top-left-offset-from-rack-world-origin',
      mountBays1x: [{ bayIndex: 0, x: 3.392, y: -61.403, width: 17.92, height: 62.261 }],
    });
    expect(parsed.byVisualKey.sofa?.metadataByOrientation.o000.hitPolygonPixels1x.length).toBeGreaterThanOrEqual(3);
    expect(parsed.byVisualKey.sofa?.metadataByOrientation.o000.depthAnchorPixels1x).toEqual([128, 128]);
    expect(parsed.byVisualKey.sofa?.metadataByOrientation.o000.visibleBoundsPixels1x).toEqual({ x: 96, y: 64, width: 64, height: 96 });
  });

  it('parses the byte-copied accepted public contract records', () => {
    const texts = [
      [sofaAcceptance, sofaManifest, sofaO000, sofaO090],
      [coffeeAcceptance, coffeeManifest, coffeeO000, coffeeO090],
      [rackAcceptance, rackManifest, rackO000, rackO090],
      [hvacAcceptance, hvacManifest, hvacO000, hvacO090],
      [ventAcceptance, ventManifest, ventO000, ventO090],
      [columnAcceptance, columnManifest, columnO000, columnO090],
    ] as const;
    const parsed = parseStandaloneRuntimePackages(STANDALONE_RUNTIME_BOOTSTRAPS.map((bootstrap, index) => ({
      bootstrap,
      acceptance: JSON.parse(texts[index]![0]) as unknown,
      manifest: JSON.parse(texts[index]![1]) as unknown,
      metadataByOrientation: {
        o000: JSON.parse(texts[index]![2]) as unknown,
        o090: JSON.parse(texts[index]![3]) as unknown,
      },
    })));

    expect(parsed.byVisualKey.sofa?.manifest.packageRevision).toBe('c1-r02p02');
    expect(parsed.byVisualKey.sofa?.metadataByOrientation.o000.visibleBoundsPixels1x).toEqual({ x: 58, y: 31, width: 107, height: 112 });
    expect(parsed.byVisualKey['coffee-machine']?.metadataByOrientation.o090.orientation).toBe('o090');
    expect(parsed.byVisualKey['compact-rack']?.rotationPolicy).toBe('furniture-orientations');
    expect(parsed.byVisualKey['compact-rack']?.manifest.layerCompositionOrder).toEqual(['body', 'mounted-servers', 'foreground-frame']);
    expect(parsed.byVisualKey['compact-rack']?.manifest.foregroundRepresentations).toHaveLength(4);
    expect(parsed.byVisualKey['data-center-hvac']?.rotationPolicy).toBe('fixed-o000');
    expect(parsed.byVisualKey['ocean-support-column']?.metadataByOrientation.o000.logicalFootprint).toEqual([1, 1]);
  });

  it('uses both orientations for furniture and server racks', () => {
    const parsed = parseStandaloneRuntimePackages(STANDALONE_RUNTIME_BOOTSTRAPS.map(makeSource));
    const sofa = resolveStandaloneRuntimeProjection(parsed, 'sofa', 'o090', '2x');
    const coffee = resolveStandaloneRuntimeProjection(parsed, 'coffee-machine', 'o090', '1x');
    const rack = resolveStandaloneRuntimeProjection(parsed, 'compact-rack', 'o090', '2x');
    const rackForeground = resolveStandaloneRackForegroundProjection(parsed, 'compact-rack', 'o090', '2x');

    expect([sofa.orientation, sofa.displayScale, sofa.representation.texture_key]).toEqual(['o090', 0.5, 'llm.asset::furniture/sofa::c1-r02p02::o090::2x']);
    expect(coffee.orientation).toBe('o090');
    expect([rack.orientation, rack.displayScale, rack.representation.texture_key]).toEqual(['o090', 0.5, 'llm.asset::equipment/compact-rack::c3-b-r02p01::o090::body::2x']);
    expect([rackForeground.orientation, rackForeground.displayScale, rackForeground.representation.texture_key]).toEqual([
      'o090', 0.5, 'llm.asset::equipment/compact-rack::c3-b-r02p01::o090::foreground-frame::2x',
    ]);
  });

  it('projects fixed fixtures through o000 even when a rotated orientation is requested', () => {
    const parsed = parseStandaloneRuntimePackages(STANDALONE_RUNTIME_BOOTSTRAPS.map(makeSource));
    const fixture = resolveStandaloneRuntimeProjection(parsed, 'data-center-hvac', 'o090', '2x');

    expect([fixture.orientation, fixture.displayScale, fixture.representation.texture_key]).toEqual([
      'o000',
      0.5,
      'llm.asset::furniture/data-center-hvac::facility-fixture-r01::o000::2x',
    ]);
  });

  it('fails closed on detached-chain or schema changes and only permits explicit development fallback', () => {
    const source = makeSource(STANDALONE_RUNTIME_BOOTSTRAPS[1]!);
    const acceptanceRecord = source.acceptance as ReturnType<typeof makeAcceptance>;
    const o000 = source.metadataByOrientation.o000 as ReturnType<typeof makeMetadata>;
    expect(() => parseStandaloneRuntimePackages([{ ...source, acceptance: { ...acceptanceRecord, unexpected: true } }])).toThrow(/unknown field/i);
    expect(() => parseStandaloneRuntimePackages([{ ...source, metadataByOrientation: {
      ...source.metadataByOrientation,
      o000: { ...o000, shadow: { ...o000.shadow, ring_count: 7 } },
    } }])).toThrow(/ring_count/i);
    expect(() => parseStandaloneRuntimePackages([{ ...source, metadataByOrientation: {
      ...source.metadataByOrientation,
      o000: { ...o000, shadow: { ...o000.shadow, baked_into_body_png: true } },
    } }])).toThrow(/baked/i);
    expect(() => parseStandaloneRuntimePackages([{ ...source, acceptance: {
      ...acceptanceRecord,
      locked_files: acceptanceRecord.locked_files.filter((file) => file.sha256 !== source.bootstrap.authoritySync.sha256),
    } }])).toThrow(/authority.*sync/i);
    expect(resolveStandaloneRuntimeFailure({ production: true, explicitDevelopmentFallback: true })).toBe('fail-closed');
    expect(resolveStandaloneRuntimeFailure({ production: false, explicitDevelopmentFallback: false })).toBe('fail-closed');
    expect(resolveStandaloneRuntimeFailure({ production: false, explicitDevelopmentFallback: true })).toBe('graphics-fallback');
  });
});

function makeSource(bootstrap: StandaloneRuntimeBootstrap): StandaloneRuntimePackageSource {
  return {
    bootstrap,
    acceptance: makeAcceptance(bootstrap),
    manifest: makeManifest(bootstrap),
    metadataByOrientation: {
      o000: makeMetadata(bootstrap, 'o000'),
      o090: makeMetadata(bootstrap, 'o090'),
    },
  };
}

function makeAcceptance(bootstrap: StandaloneRuntimeBootstrap) {
  return {
    schema_version: '1.0.0', record_type: 'runtime-package-acceptance', status: 'accepted',
    stable_asset_id: bootstrap.stableAssetId, package_revision: bootstrap.acceptanceRevision,
    candidate_key: `${bootstrap.stableAssetId}.${bootstrap.acceptanceRevision}`,
    accepted_at: '2026-08-15T23:15:15+09:00', authority: 'runtime-package-promotion-authority',
    contract_decisions: {
      identity_resolution: 'A3-revisioned-key-1x-default-explicit-2x-tier',
      depth_shadow: 'shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow',
      schema_acceptance: 'strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock',
    },
    locked_files: [bootstrap.authoritySync, bootstrap.index, bootstrap.manifest].map((pointer) => ({
      role: `locked-${pointer.key}`, path: `C:\\Workspace\\${pointer.key}`, sha256: pointer.sha256, runtime_deployed: false,
    })).concat([{
      role: 'canonical-production-material-authority', path: 'C:\\Workspace\\r02c01.yaml',
      sha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928', runtime_deployed: false,
    }]),
    immutability: 'any-locked-byte-or-contract-semantic-change-requires-new-package-revision',
  };
}

function makeManifest(bootstrap: StandaloneRuntimeBootstrap) {
  const layeredRack = bootstrap.images.some((image) => image.layer !== undefined);
  if (layeredRack) {
    return {
      schema_version: '1.1.0', record_type: 'runtime-package-manifest', stable_asset_id: bootstrap.stableAssetId,
      visual_key: bootstrap.visualKey, package_revision: bootstrap.payloadRevision,
      candidate_key: `${bootstrap.stableAssetId}.${bootstrap.payloadRevision}`,
      status: 'accepted', logical_pixel_unit: '1x-pixel', tile_basis_1x: [64, 32],
      logical_footprint: bootstrap.logicalFootprint, default_resolution: '1x', master_runtime_allowed: false,
      layer_composition_order: ['body', 'mounted-servers', 'foreground-frame'],
      orientations: (['o000', 'o090'] as const).map((orientation) => ({
        orientation,
        metadata_public_url: bootstrap.metadata.find((pointer) => pointer.orientation === orientation)!.url,
        representations: bootstrap.images.filter((image) => image.layer === 'body' && image.texture_key.includes(`::${orientation}::`)),
        foreground_representations: bootstrap.images.filter((image) => image.layer === 'foreground-frame' && image.texture_key.includes(`::${orientation}::`)),
      })),
    };
  }
  return {
    schema_version: '1.0.0', record_type: 'runtime-package-manifest', stable_asset_id: bootstrap.stableAssetId,
    package_revision: bootstrap.payloadRevision, candidate_key: `${bootstrap.stableAssetId}.${bootstrap.payloadRevision}`,
    status: 'accepted', logical_pixel_unit: '1x-pixel', tile_basis_1x: [64, 32], default_resolution: '1x',
    master_runtime_allowed: false,
    orientations: (['o000', 'o090'] as const).map((orientation) => ({
      orientation,
      metadata_public_url: bootstrap.metadata.find((pointer) => pointer.orientation === orientation)!.url,
      representations: bootstrap.images.filter((image) => image.texture_key.includes(`::${orientation}::`)),
    })),
  };
}

function makeMetadata(bootstrap: StandaloneRuntimeBootstrap, orientation: 'o000' | 'o090') {
  const [width, height] = bootstrap.logicalFootprint;
  const origin = [128, 128] as const;
  const layeredRack = bootstrap.images.some((image) => image.layer !== undefined);
  const bodyRepresentations = bootstrap.images.filter((image) => image.layer === 'body' && image.texture_key.includes(`::${orientation}::`));
  const foregroundRepresentations = bootstrap.images.filter((image) => image.layer === 'foreground-frame' && image.texture_key.includes(`::${orientation}::`));
  return {
    schema_version: '1.0.0', record_type: 'runtime-orientation-metadata', stable_asset_id: bootstrap.stableAssetId,
    ...(layeredRack ? { visual_key: bootstrap.visualKey } : {}),
    package_revision: bootstrap.payloadRevision, candidate_key: `${bootstrap.stableAssetId}.${bootstrap.payloadRevision}`,
    orientation, logical_footprint: [width, height], canvas_pixels_1x: [256, 205],
    pixel_authoritative_origin_1x: origin,
    runtime_footprint_polygon_1x: [
      [origin[0], origin[1] - height * 16], [origin[0] + width * 32, origin[1]],
      [origin[0], origin[1] + height * 16], [origin[0] - width * 32, origin[1]],
    ],
    ground_contact: { plane_z_bu: 0, footprint_center_pixels_1x: origin, physical_support_count: 4, all_supports_inside_footprint: true },
    alpha_geometry: {
      visible_bounds_1x: { x: 96, y: 64, width: 64, height: 96 }, opaque_bounds_1x: { x: 97, y: 65, width: 62, height: 94 },
      hit_polygon_pixels_1x: [[96, 128], [128, 64], [160, 128], [128, 160]], visible_threshold: 1, opaque_threshold: 128, transparent_rgb: [0, 0, 0],
    },
    depth_anchor: { reference: 'physical-ground-support-with-maximum-grid-x-plus-y', object: 'support', pixels_1x: origin },
    occlusion: { strategy: 'single-anchor', anchors: [{ id: 'body-depth', pixels_1x: origin }] },
    shadow: {
      enabled: true, shape: 'ellipse', center_pixels_1x: [128, 144], radius_pixels_1x: [24, 4], soft_radius_pixels_1x: 3,
      alpha: 0.19, color_srgb: '#0B1722', blend_mode: 'normal-source-over', ring_count: 8, baked_into_body_png: false,
    },
    axis_mapping: {
      source_basis: [[32, -16], [-32, -16]], runtime_basis: [[32, 16], [-32, 16]],
      source_world_to_runtime_grid_formula: 'runtime_x=1.5-source_y; runtime_y=1.5-source_x', changes_global_projection: false,
    },
    ...(layeredRack ? {
      rack_mount: {
        capacity_u: 6,
        coordinate_space: 'logical-1x-top-left-offset-from-rack-world-origin',
        mount_bays_1x: [orientation === 'o000'
          ? { bay_index: 0, x: 3.392, y: -61.403, width: 17.92, height: 62.261 }
          : { bay_index: 0, x: -21.312, y: -61.403, width: 17.92, height: 62.261 }],
      },
      layer_composition: {
        order: ['body', 'mounted-servers', 'foreground-frame'],
        body_representations: bodyRepresentations,
        foreground_representations: foregroundRepresentations,
      },
    } : {}),
    source_metadata: {
      path: 'C:\\Workspace\\source.blend',
      sha256: 'A'.repeat(64),
      ...(layeredRack ? { successor_of: 'equipment/compact-rack.c3-b-r01p02' } : {}),
    },
  };
}
