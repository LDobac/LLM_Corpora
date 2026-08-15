import { describe, expect, it } from 'vitest';
import {
  BRIDGE_BAY_PACKAGE_REVISION,
  BRIDGE_BAY_PRIMARY_CANDIDATE_KEY,
  BRIDGE_BAY_RUNTIME_BOOTSTRAP,
  createBridgeBayPreloadPlan,
  parseBridgeBayIntegratedIndex,
  parseBridgeBayRuntimePackage,
  resolveBridgeBayEmptySeatLayers,
  resolveBridgeBayVisualStateLayers,
  verifyBridgeBayAcceptanceLocks,
} from './BridgeBayRuntimePackage';
import { assertSha256 } from './RuntimeAssetIntegrity';
import authoritySyncManifest from '../../../public/assets/runtime/furniture/research-seat/bridge-bay-r02p01/authority-pointer-sync-r02c01.manifest.json?raw';
import authoritySyncAcceptance from '../../../public/assets/runtime/furniture/research-seat/bridge-bay-r02p01/authority-pointer-sync-r02c01.acceptance.json?raw';

describe('Bridge Bay runtime package boundary', () => {
  it('preserves detached authority-sync bytes across Windows checkouts', async () => {
    await assertSha256(
      new TextEncoder().encode(authoritySyncManifest),
      BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.manifest.sha256,
      'authority sync manifest',
    );
    await assertSha256(
      new TextEncoder().encode(authoritySyncAcceptance),
      BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.acceptance.sha256,
      'authority sync acceptance',
    );
  });

  it('supersedes C0 with exact revisioned o000 and o090 keys and public URLs', () => {
    expect(BRIDGE_BAY_PACKAGE_REVISION).toBe('bridge-bay-r02p01');
    expect(BRIDGE_BAY_PRIMARY_CANDIDATE_KEY).toBe('furniture/research-seat.bridge-bay-r02p01');
    expect(BRIDGE_BAY_RUNTIME_BOOTSTRAP.acceptance.sha256).toBe('BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED');
    expect(BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.sha256).toBe('249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F');
    expect(BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync).toEqual({
      manifest: expect.objectContaining({
        url: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/authority-pointer-sync-r02c01.manifest.json',
        sha256: 'D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3',
      }),
      acceptance: expect.objectContaining({
        url: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/authority-pointer-sync-r02c01.acceptance.json',
        sha256: 'B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C',
      }),
    });

    const plan = createBridgeBayPreloadPlan(BRIDGE_BAY_RUNTIME_BOOTSTRAP, '1x');
    expect(plan.images.slice(0, 4).map((image) => [image.key, image.url, image.displayScale])).toEqual([
      [
        'llm.asset::furniture/research-seat::bridge-bay-r02p01::o000::1x',
        '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/furniture_research-seat_o000_bridge-bay-r02p01_1x.png',
        1,
      ],
      [
        'llm.asset::furniture/research-seat::bridge-bay-r02p01::o090::1x',
        '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/furniture_research-seat_o090_bridge-bay-r02p01_1x.png',
        1,
      ],
      [
        'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o000::1x',
        '/assets/runtime/furniture/research-seat-chair-in/bridge-bay-r02p01/furniture_research-seat-chair-in_o000_bridge-bay-r02p01_1x.png',
        1,
      ],
      [
        'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o090::1x',
        '/assets/runtime/furniture/research-seat-chair-in/bridge-bay-r02p01/furniture_research-seat-chair-in_o090_bridge-bay-r02p01_1x.png',
        1,
      ],
    ]);
    expect(plan.images.every((image) => !image.key.includes('c0-r02t01'))).toBe(true);
  });

  it('keeps A3 logical coordinates while selecting the explicit 2x tier at scale 0.5', () => {
    const plan = createBridgeBayPreloadPlan(BRIDGE_BAY_RUNTIME_BOOTSTRAP, '2x');
    expect(plan.images.slice(0, 4).map((image) => [image.key, image.displayScale])).toEqual([
      ['llm.asset::furniture/research-seat::bridge-bay-r02p01::o000::2x', 0.5],
      ['llm.asset::furniture/research-seat::bridge-bay-r02p01::o090::2x', 0.5],
      ['llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o000::2x', 0.5],
      ['llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o090::2x', 0.5],
    ]);
    expect(plan.images.every((image) => !image.url.includes('master'))).toBe(true);
  });

  it('preloads every accepted layer used by empty and six-state visual projection for both orientations', () => {
    const plan = createBridgeBayPreloadPlan(BRIDGE_BAY_RUNTIME_BOOTSTRAP, '1x');

    expect(BRIDGE_BAY_RUNTIME_BOOTSTRAP.components).toHaveLength(12);
    expect(plan.images).toHaveLength(22);
    expect(plan.images.map((entry) => entry.key)).toEqual(expect.arrayContaining([
      'llm.asset::character/researcher-bridge-bay-approach::bridge-bay-r02p01::o000::1x',
      'llm.asset::character/researcher-bridge-bay-depart::bridge-bay-r02p01::o090::1x',
      'llm.asset::furniture/research-seat-work-visible::bridge-bay-r02p01::o000::1x',
      'llm.asset::character/researcher-bridge-bay-work-visible::bridge-bay-r02p01::o090::1x',
      'llm.asset::furniture/research-seat-chair-in-work-visible::bridge-bay-r02p01::o090::1x',
    ]));
    expect(plan.images.some((entry) => entry.key.includes('researcher-bridge-bay-work::'))).toBe(false);
  });

  it('accepts only the character-free empty composition and rejects unsupported state registration', () => {
    const parsed = parseBridgeBayIntegratedIndex(makeIndex());

    expect(parsed.emptyComposition).toEqual(['static', 'chair-in']);
    expect(parsed.containsCharacter).toBe(false);
    expect(parsed.runtimeOrientation).toBe('o000');
    expect(parsed.getStateComposition('work')).toBeNull();
    expect(parsed.unsupportedStates).toEqual(['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart']);
  });

  it('fails closed when the integrated index gains an unknown field or enables a state without a new contract', () => {
    expect(() => parseBridgeBayIntegratedIndex({ ...makeIndex(), surprise: true })).toThrow(/unknown field 'surprise'/);
    const enabled = makeIndex();
    enabled.states[3]!.runtime_supported = true;
    expect(() => parseBridgeBayIntegratedIndex(enabled)).toThrow(/runtime_supported=false/);
  });

  it('verifies byte-identical public payloads against acceptance source locks without treating pending deployment flags as authority', () => {
    expect(() => verifyBridgeBayAcceptanceLocks(makeAcceptance(), [
      { label: 'index', publicUrl: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/integrated-package-index.json', sha256: 'A'.repeat(64) },
      { label: 'static manifest', publicUrl: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/furniture_research-seat_bridge-bay-r02p01.manifest.json', sha256: 'B'.repeat(64) },
    ])).not.toThrow();

    expect(() => verifyBridgeBayAcceptanceLocks(makeAcceptance(), [
      { label: 'tampered manifest', publicUrl: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/manifest.json', sha256: 'C'.repeat(64) },
    ])).toThrow(/not locked by the detached acceptance/);
  });

  it('strictly parses the accepted component set with one shared origin and 2x2 footprint', () => {
    const parsed = parseBridgeBayRuntimePackage(makePackageSource());

    expect(parsed.components.static.manifest.stableAssetId).toBe('furniture/research-seat');
    expect(parsed.components.chairIn.manifest.stableAssetId).toBe('furniture/research-seat-chair-in');
    expect(parsed.components.static.metadataByOrientation.o000.pixelAuthoritativeOrigin1x).toEqual([128.000046, 118.637338]);
    expect(parsed.components.chairIn.metadataByOrientation.o000.logicalFootprint).toEqual([2, 2]);
    expect(parsed.components.static.requireSingleAnchor('o000').id).toBe('depth');
    expect(parsed.authoritySync).toEqual({
      syncRevision: 'authority-pointer-sync-r02c01',
      canonicalAuthoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
    });
  });

  it('rejects a pointer sync that does not lock the canonical r02c01 correction chain', () => {
    const source = structuredClone(makePackageSource());
    source.authoritySyncManifest.canonical_authority.sha256 = 'A'.repeat(64);

    expect(() => parseBridgeBayRuntimePackage(source)).toThrow(/canonical r02c01 authority/i);
  });

  it('projects only static then chair-in for the runtime o000 empty seat', () => {
    const parsed = parseBridgeBayRuntimePackage(makePackageSource());
    const layers = resolveBridgeBayEmptySeatLayers(parsed, '2x');

    expect(layers.map((layer) => [layer.component, layer.representation.texture_key, layer.displayScale])).toEqual([
      ['static', 'llm.asset::furniture/research-seat::bridge-bay-r02p01::o000::2x', 0.5],
      ['chair-in', 'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o000::2x', 0.5],
    ]);
    expect(layers.every((layer) => layer.metadata.orientation === 'o000')).toBe(true);
  });

  it('projects the accepted o090 empty-seat layers without changing A3 scale', () => {
    const parsed = parseBridgeBayRuntimePackage(makePackageSource());
    const layers = resolveBridgeBayEmptySeatLayers(parsed, '1x', 'o090');

    expect(layers.map((layer) => [layer.component, layer.representation.texture_key, layer.displayScale])).toEqual([
      ['static', 'llm.asset::furniture/research-seat::bridge-bay-r02p01::o090::1x', 1],
      ['chair-in', 'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o090::1x', 1],
    ]);
    expect(layers.every((layer) => layer.metadata.orientation === 'o090')).toBe(true);
  });

  it('resolves the package-authored alpha-over order for all six visual states in either orientation', () => {
    const parsed = parseBridgeBayRuntimePackage(makePackageSource());

    expect(resolveBridgeBayVisualStateLayers(parsed, '1x', 'o000', 'approach').map((layer) => layer.component)).toEqual([
      'static', 'character-approach', 'chair-out',
    ]);
    expect(resolveBridgeBayVisualStateLayers(parsed, '1x', 'o090', 'work').map((layer) => layer.component)).toEqual([
      'work-static-visible', 'work-character-visible', 'work-chair-visible',
    ]);
    expect(resolveBridgeBayVisualStateLayers(parsed, '2x', 'o090', 'depart').every((layer) => (
      layer.representation.texture_key.includes('::o090::2x') && layer.displayScale === 0.5
    ))).toBe(true);
  });
});

function makeIndex() {
  return {
    schema_version: 1,
    record_type: 'bridge-bay-integrated-authoring-layer-state-index',
    package_revision: 'bridge-bay-r02p01',
    primary_candidate_key: 'furniture/research-seat.bridge-bay-r02p01',
    status: 'authoring-package-not-runtime-registered-not-production-approved',
    shared_crop: { canvas_1x: [256, 205], canvas_2x: [512, 410], direction_specific_offset: false },
    shared_origin_by_orientation_1x: { o000: [128.000046, 118.637338], o090: [128.000046, 118.637338] },
    resolution_policy: { default: '1x', pixelScale2: { resolution: '2x', display_scale: 0.5 }, runtime_master: null },
    default_furniture_layer: 'static-empty-seat',
    default_furniture_composition: { id: 'static-empty-seat', alpha_over_order: ['static', 'chair-in'], contains_character: false },
    components: componentIndexEntries(),
    states: ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'].map((state, index) => ({
      state,
      frame: [10, 20, 30, 45, 60, 75][index],
      static_layer: state === 'work' ? 'work-static-visible' : 'static',
      chair_layer: state === 'work' ? 'work-chair-visible' : 'chair-out',
      assigned_workstation_character_layer: state === 'work' ? 'work-character-visible' : `character-${state}`,
      alpha_over_order: state === 'work'
        ? ['work-static-visible', 'work-character-visible', 'work-chair-visible']
        : ['static', `character-${state}`, 'chair-out'],
      runtime_supported: false,
      production_visual_status: state === 'work'
        ? 'approved-exact-pixel-decomposition'
        : 'authoring-preserved-approved-palette-calibrated-non-runtime-accepted',
    })),
    occlusion_parts: {
      strategy: 'approved-pixel-visible-fragments-for-exact-work-plus-authoring-full-bodies',
      work_exact_parts: ['work-static-visible', 'work-character-visible', 'work-chair-visible'],
      work_alpha_over_order: ['work-static-visible', 'work-character-visible', 'work-chair-visible'],
      authoring_full_body_parts: ['static', 'chair-in', 'chair-out', 'character-approach', 'character-pre_sit', 'character-sit_out', 'character-work', 'character-exit_sit', 'character-depart'],
      runtime_must_not_infer_draw_order: true,
    },
    contact_and_state_metadata: {
      approved_work_contacts: ['pelvis-seat', 'back-backrest', 'left-foot-floor', 'right-foot-floor', 'left-hand-keyboard', 'right-hand-keyboard'],
      unsupported_states_preserved: ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'],
    },
    world_depth_inputs: {
      sort_tuple: ['round(worldDepthAnchor.y*1024)', 'round(worldDepthAnchor.x*1024)', 'stableInstanceId'],
      passes: ['floor/base', 'S2-shadow', 'occludable-world', 'overlay', 'UI'],
      class_bands: false,
    },
    shadow_pass: {
      recipe: 'S2-renderer-common-8-ring-ellipse', separate_pass: true, body_png_baked_shadow: false,
      color_srgb: '#0B1722', ring_count: 8,
    },
    color_calibration: { method: 'locked', work_color_authority: 'locked', work_runtime_decomposition: 'locked', non_work_status: 'locked', orientations: {} },
    review_only_full_composites: [],
    current_consumer_capability: {
      furniture_projection: 'procedural', researcher_projection: 'separate-domain-circle',
      placed_inventory_orientation_or_rotation_field: false, component_state_compositor: false,
      runtime_supported_orientations: [], runtime_supported_states: [],
    },
    runtime_handoff_blockers: ['orientation'],
    runtime_registered: false,
    production_approved: false,
  };
}

function componentIndexEntries() {
  const components = [
    ['static', 'furniture/research-seat'],
    ['chair-in', 'furniture/research-seat-chair-in'],
    ['chair-out', 'furniture/research-seat-chair-out'],
    ['character-approach', 'character/researcher-bridge-bay-approach'],
    ['character-pre_sit', 'character/researcher-bridge-bay-pre-sit'],
    ['character-sit_out', 'character/researcher-bridge-bay-sit-out'],
    ['character-work', 'character/researcher-bridge-bay-work'],
    ['character-exit_sit', 'character/researcher-bridge-bay-exit-sit'],
    ['character-depart', 'character/researcher-bridge-bay-depart'],
    ['work-static-visible', 'furniture/research-seat-work-visible'],
    ['work-chair-visible', 'furniture/research-seat-chair-in-work-visible'],
    ['work-character-visible', 'character/researcher-bridge-bay-work-visible'],
  ];
  return components.map(([component, stableAssetId]) => ({
    component,
    stable_asset_id: stableAssetId,
    manifest: { path: `C:\\Workspace\\${component}.manifest.json`, runtime_target_url: `/assets/runtime/${stableAssetId}/bridge-bay-r02p01/${component}.manifest.json`, sha256: 'D'.repeat(64) },
    metadata: ['o000', 'o090'].map((orientation) => ({ orientation, path: `C:\\Workspace\\${component}.${orientation}.json`, runtime_target_url: `/assets/runtime/${stableAssetId}/bridge-bay-r02p01/${component}.${orientation}.json`, sha256: 'E'.repeat(64) })),
  }));
}

function makeAcceptance() {
  return {
    schema_version: '1.0.0', record_type: 'runtime-package-acceptance', status: 'accepted',
    stable_asset_id: 'furniture/research-seat', package_revision: 'bridge-bay-r02p01',
    candidate_key: 'furniture/research-seat.bridge-bay-r02p01', accepted_at: '2026-08-15T20:30:46+09:00',
    authority: 'runtime-package-promotion-authority',
    contract_decisions: {
      identity_resolution: 'A3-revisioned-key-1x-default-explicit-2x-tier',
      depth_shadow: 'shared-world-depth-Y-X-stable-ID-and-S2-eight-ring-shadow',
      schema_acceptance: 'strict-production-fail-closed-explicit-dev-fallback-detached-hash-lock',
    },
    locked_files: [
      { role: 'production-source/index', path: 'C:\\Workspace\\index.json', sha256: 'A'.repeat(64), runtime_deployed: false },
      { role: 'runtime-package-source/static-manifest', path: 'C:\\Workspace\\static.manifest.json', sha256: 'B'.repeat(64), runtime_deployed: false },
    ],
    immutability: 'any-locked-byte-or-contract-semantic-change-requires-new-package-revision',
  };
}

function makePackageSource() {
  const bootstraps = BRIDGE_BAY_RUNTIME_BOOTSTRAP.components;
  const lockedPointers = [
    BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.sha256,
    ...bootstraps.flatMap((component) => [
      component.manifest.sha256,
      ...component.metadata.map((pointer) => pointer.sha256),
      ...component.images.map((pointer) => pointer.sha256),
    ]),
  ];
  const acceptance = makeAcceptance();
  acceptance.locked_files = lockedPointers.map((sha256, index) => ({
    role: `locked-${index}`, path: `C:\\Workspace\\locked-${index}`, sha256, runtime_deployed: false,
  }));
  return {
    acceptance,
    index: makeIndex(),
    authoritySyncManifest: makeAuthoritySyncManifest(),
    authoritySyncAcceptance: makeAuthoritySyncAcceptance(),
    components: bootstraps.map((bootstrap) => makeComponent(bootstrap.stableAssetId, bootstrap)),
  } as const;
}

function makeAuthoritySyncManifest() {
  return {
    schema_version: 1,
    record_type: 'runtime-package-authority-pointer-sync-manifest',
    status: 'validated-pointer-only-successor',
    stable_asset_id: 'furniture/research-seat',
    package_revision: 'bridge-bay-r02p01',
    candidate_key: 'furniture/research-seat.bridge-bay-r02p01',
    sync_revision: 'authority-pointer-sync-r02c01',
    historical_authority: { path: 'C:\\old.yaml', sha256: '2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115', disposition: 'preserved-invalid-YAML-history-do-not-edit' },
    canonical_authority: { path: 'C:\\r02c01.yaml', sha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928', authority_revision: 'r02c01', status: 'active-production-authority' },
    correction_chain: {
      approval: { path: 'C:\\approval.yaml', sha256: 'D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2' },
      yaml_1_2_validation: { path: 'C:\\validation.json', sha256: '3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990', result: 'PASS', passed: 18, failed: 0 },
    },
    bridge_bay_authority: { path: 'C:\\bridge-bay.yaml', sha256: '86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B' },
    predecessor_runtime_acceptance: { path: 'C:\\acceptance.json', sha256: 'BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED', disposition: 'immutable-payload-acceptance-history' },
    unchanged_runtime_payload: {
      integrated_index_sha256: '249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F',
      package_revision_unchanged: true, candidate_key_unchanged: true, texture_keys_unchanged: true,
      public_urls_unchanged: true, manifest_metadata_png_hashes_unchanged: true, payload_rebuild_required: false,
    },
    authority_pointer: {
      canonical_path: 'C:\\r02c01.yaml',
      canonical_sha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
      mapping_semantics: 'compatibility-allowlist-not-individual-asset-assignment',
    },
    activation_rule: 'predecessor-runtime-acceptance-plus-this-sync-manifest-plus-detached-sync-acceptance',
    immutability: 'new-revision-required',
  };
}

function makeAuthoritySyncAcceptance() {
  return {
    schema_version: 1,
    record_type: 'runtime-package-authority-pointer-sync-acceptance',
    status: 'accepted', accepted_on: '2026-08-15', authority: 'runtime-package-promotion-authority',
    stable_asset_id: 'furniture/research-seat', package_revision: 'bridge-bay-r02p01',
    candidate_key: 'furniture/research-seat.bridge-bay-r02p01', sync_revision: 'authority-pointer-sync-r02c01',
    sync_manifest: {
      path: 'C:\\sync.json',
      public_url: '/assets/runtime/furniture/research-seat/bridge-bay-r02p01/authority-pointer-sync-r02c01.manifest.json',
      sha256: 'D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3',
    },
    locked_chain: [
      { role: 'predecessor-runtime-acceptance', path: 'C:\\old-acceptance.json', sha256: 'BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED' },
      { role: 'canonical-production-material-authority', path: 'C:\\r02c01.yaml', sha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928' },
      { role: 'authority-syntax-correction-approval', path: 'C:\\approval.yaml', sha256: 'D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2' },
      { role: 'authority-yaml-1.2-validation', path: 'C:\\validation.json', sha256: '3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990' },
      { role: 'bridge-bay-active-authority', path: 'C:\\bridge-bay.yaml', sha256: '86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B' },
    ],
    effects: {
      canonical_authority_pointer_updated: true, runtime_payload_rebuilt: false, runtime_payload_hashes_changed: false,
      texture_keys_changed: false, public_asset_urls_changed: false, geometry_origin_depth_shadow_changed: false,
      material_role_mapping_changed: false,
    },
    historical_authority_disposition: 'old-history', activation_rule: 'locked', immutability: 'new-revision-required',
  };
}

function makeComponent(stableAssetId: string, bootstrap: typeof BRIDGE_BAY_RUNTIME_BOOTSTRAP.components[number]) {
  const metadata = (orientation: 'o000' | 'o090') => ({
    schema_version: '1.0.0', record_type: 'runtime-orientation-metadata', stable_asset_id: stableAssetId,
    package_revision: 'bridge-bay-r02p01', candidate_key: `${stableAssetId}.bridge-bay-r02p01`, orientation,
    logical_footprint: [2, 2], canvas_pixels_1x: [256, 205], pixel_authoritative_origin_1x: [128.000046, 118.637338],
    runtime_footprint_polygon_1x: [[128.000046, 102.637338], [192.000046, 134.637338], [128.000046, 166.637338], [64.000046, 134.637338]],
    ground_contact: { plane_z_bu: 0, footprint_center_pixels_1x: [128.000031, 134.637335], physical_support_count: 2, all_supports_inside_footprint: true },
    alpha_geometry: {
      visible_bounds_1x: { x: 69, y: 43, width: 72, height: 98 }, opaque_bounds_1x: { x: 70, y: 44, width: 70, height: 96 },
      hit_polygon_pixels_1x: [[70.5, 44.5], [139.5, 44.5], [139.5, 139.5], [70.5, 139.5]],
      visible_threshold: 1, opaque_threshold: 128, transparent_rgb: [0, 0, 0],
    },
    depth_anchor: { reference: 'physical-ground-support-with-maximum-grid-x-plus-y', object: 'support', pixels_1x: [121.920044, 108.237336] },
    occlusion: { strategy: 'single-anchor', anchors: [{ id: 'depth', pixels_1x: [121.920044, 108.237336] }] },
    shadow: {
      enabled: true, shape: 'ellipse', center_pixels_1x: [128, 160], radius_pixels_1x: [54, 7], soft_radius_pixels_1x: 3,
      alpha: 0.19, color_srgb: '#0B1722', blend_mode: 'normal-source-over', ring_count: 8, baked_into_body_png: false,
    },
    axis_mapping: {
      source_basis: [[32, -16], [-32, -16]], runtime_basis: [[32, 16], [-32, 16]],
      source_world_to_runtime_grid_formula: 'runtime_x=1.5-source_y; runtime_y=1.5-source_x', changes_global_projection: false,
    },
    source_metadata: { path: 'C:\\Workspace\\bridge-bay.blend', sha256: '9'.repeat(64) },
  });
  const representations = (orientation: 'o000' | 'o090') => bootstrap.images
    .filter((pointer) => pointer.texture_key.includes(`::${orientation}::`));
  return {
    manifest: {
      schema_version: '1.0.0', record_type: 'runtime-package-manifest', stable_asset_id: stableAssetId,
      package_revision: 'bridge-bay-r02p01', candidate_key: `${stableAssetId}.bridge-bay-r02p01`, status: 'accepted',
      logical_pixel_unit: '1x-pixel', tile_basis_1x: [64, 32], default_resolution: '1x', master_runtime_allowed: false,
      orientations: [
        { orientation: 'o000', metadata_public_url: bootstrap.metadata[0].url, representations: representations('o000') },
        { orientation: 'o090', metadata_public_url: bootstrap.metadata[1].url, representations: representations('o090') },
      ],
    },
    metadataByOrientation: { o000: metadata('o000'), o090: metadata('o090') },
  };
}
