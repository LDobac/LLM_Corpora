import {
  parseRuntimeAcceptance,
  parseRuntimeManifest,
  parseRuntimeOrientationMetadata,
  type ParsedRuntimePackage,
  type RuntimeAssetResolution,
  type RuntimeBootstrap,
  type RuntimeFilePointer,
  type RuntimeImagePointer,
  type RuntimeOrientationMetadata,
  type RuntimePreloadPlan,
} from './RuntimeAssetContract';

export const BRIDGE_BAY_PACKAGE_REVISION = 'bridge-bay-r02p01';
export const BRIDGE_BAY_PRIMARY_CANDIDATE_KEY = 'furniture/research-seat.bridge-bay-r02p01';
export const BRIDGE_BAY_RUNTIME_ORIENTATION = 'o000' as const;

const PRIMARY_BASE_URL = `/assets/runtime/furniture/research-seat/${BRIDGE_BAY_PACKAGE_REVISION}`;
const CHAIR_IN_BASE_URL = `/assets/runtime/furniture/research-seat-chair-in/${BRIDGE_BAY_PACKAGE_REVISION}`;

export interface BridgeBayRuntimeBootstrap {
  readonly acceptance: RuntimeFilePointer;
  readonly index: RuntimeFilePointer;
  readonly components: readonly [RuntimeBootstrap, RuntimeBootstrap];
}

const acceptance: RuntimeFilePointer = {
  key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::acceptance`,
  url: `${PRIMARY_BASE_URL}/acceptance.json`,
  sha256: 'BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED',
};

export const BRIDGE_BAY_RUNTIME_BOOTSTRAP: BridgeBayRuntimeBootstrap = {
  acceptance,
  index: {
    key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::integrated-index`,
    url: `${PRIMARY_BASE_URL}/integrated-package-index.json`,
    sha256: '249C1A052D67961BD934A5B28E2CA044A812468B2689B9AEF0A54716F70F0C1F',
  },
  components: [
    {
      acceptance,
      manifest: {
        key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::manifest`,
        url: `${PRIMARY_BASE_URL}/furniture_research-seat_bridge-bay-r02p01.manifest.json`,
        sha256: '3A13700C0EC3BED183D4B02E9E76DF0FCE5CCCD24FDC1F3913BE963BD5EBCAC7',
      },
      metadata: [
        { orientation: 'o000', key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o000`, url: `${PRIMARY_BASE_URL}/furniture_research-seat_o000_bridge-bay-r02p01.metadata.json`, sha256: 'E0374644AAAB3DECB238CAF5AEB0A250EAF53562600EF23075C7878A0571C633' },
        { orientation: 'o090', key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o090`, url: `${PRIMARY_BASE_URL}/furniture_research-seat_o090_bridge-bay-r02p01.metadata.json`, sha256: '7799EE366D000F92E6D5F12F68EECFCAD794A967A2C5A6CE18C1477163B8CED9' },
      ],
      images: [
        image('furniture/research-seat', PRIMARY_BASE_URL, 'furniture_research-seat', 'o000', '1x', '145B28AD9249FCFF778F3F689382FC05F785A5D7EB0ADC3C5E0D31C49969BCAB'),
        image('furniture/research-seat', PRIMARY_BASE_URL, 'furniture_research-seat', 'o000', '2x', '749B4EB35B3AD0E24D0BA1B6C4C7C89F7F27B4AA7988BC0B453C87513E2D657D'),
        image('furniture/research-seat', PRIMARY_BASE_URL, 'furniture_research-seat', 'o090', '1x', '8FA83711E2466CE36DE2E2607E126FF74EB3BC0E9D428394D813FDE60DF99773'),
        image('furniture/research-seat', PRIMARY_BASE_URL, 'furniture_research-seat', 'o090', '2x', '6F1516CDF6FDDF69C1686E2813F30BA1BC1F6675F2532B732FD86C40BD5F6B8F'),
      ],
    },
    {
      acceptance,
      manifest: {
        key: `runtime.package::furniture/research-seat-chair-in::${BRIDGE_BAY_PACKAGE_REVISION}::manifest`,
        url: `${CHAIR_IN_BASE_URL}/furniture_research-seat-chair-in_bridge-bay-r02p01.manifest.json`,
        sha256: '0F85B117059FEEF85F883BE9D3B6CB1344838E716197FEEA5DF8C1E3C9020000',
      },
      metadata: [
        { orientation: 'o000', key: `runtime.package::furniture/research-seat-chair-in::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o000`, url: `${CHAIR_IN_BASE_URL}/furniture_research-seat-chair-in_o000_bridge-bay-r02p01.metadata.json`, sha256: 'C089482C47F696EA2B54EEBD58C9694C5AF95F05F8BFB4415FCD6A4D9BBBD210' },
        { orientation: 'o090', key: `runtime.package::furniture/research-seat-chair-in::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o090`, url: `${CHAIR_IN_BASE_URL}/furniture_research-seat-chair-in_o090_bridge-bay-r02p01.metadata.json`, sha256: 'F4AAE92F311A44EA1D4DA31E1D49B3A69F94FF4A56E8AAE15613AEFA86D3D375' },
      ],
      images: [
        image('furniture/research-seat-chair-in', CHAIR_IN_BASE_URL, 'furniture_research-seat-chair-in', 'o000', '1x', '2A482FFC23080307463C4FD4E0EE6A2B9FC70D43196700D5706CBBEBA4FC6822'),
        image('furniture/research-seat-chair-in', CHAIR_IN_BASE_URL, 'furniture_research-seat-chair-in', 'o000', '2x', '60EFA75F575BF9AE053EAD20D366E10812A0CEFE94BF1C53A6F88DF06EE4103E'),
        image('furniture/research-seat-chair-in', CHAIR_IN_BASE_URL, 'furniture_research-seat-chair-in', 'o090', '1x', '77136E1571B0882CF60AD33C77A2E8F647AEB3521CCD5D92C53533F4BE04E55A'),
        image('furniture/research-seat-chair-in', CHAIR_IN_BASE_URL, 'furniture_research-seat-chair-in', 'o090', '2x', '3647AF089C65A40D627069946B4B0EE2EFEE4BBD805CF5588196242D85E2C371'),
      ],
    },
  ],
};

export interface BridgeBayAcceptancePointer {
  readonly label: string;
  readonly publicUrl: string;
  readonly sha256: string;
}

export interface ParsedBridgeBayIntegratedIndex {
  readonly emptyComposition: readonly ['static', 'chair-in'];
  readonly containsCharacter: false;
  readonly runtimeOrientation: 'o000';
  readonly unsupportedStates: readonly ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'];
  getStateComposition(state: string): null;
}

export interface BridgeBayRuntimePackageSource {
  readonly acceptance: unknown;
  readonly index: unknown;
  readonly components: readonly [
    { readonly manifest: unknown; readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', unknown>> },
    { readonly manifest: unknown; readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', unknown>> },
  ];
}

export interface ParsedBridgeBayRuntimePackage {
  readonly index: ParsedBridgeBayIntegratedIndex;
  readonly components: Readonly<{
    static: ParsedRuntimePackage;
    chairIn: ParsedRuntimePackage;
  }>;
}

export interface BridgeBayEmptySeatLayer {
  readonly component: 'static' | 'chair-in';
  readonly representation: RuntimeImagePointer;
  readonly metadata: RuntimeOrientationMetadata;
  readonly displayScale: 1 | 0.5;
}

export function createBridgeBayPreloadPlan(bootstrap: BridgeBayRuntimeBootstrap, resolution: RuntimeAssetResolution): RuntimePreloadPlan {
  const texts = uniquePointers([
    bootstrap.acceptance,
    bootstrap.index,
    ...bootstrap.components.flatMap((component) => [component.manifest, ...component.metadata]),
  ]);
  const images = bootstrap.components.flatMap((component) => component.images)
    .filter((entry) => entry.texture_key.includes(`::${BRIDGE_BAY_RUNTIME_ORIENTATION}::`) && entry.resolution === resolution)
    .map((entry) => ({
      key: entry.texture_key,
      url: entry.public_url,
      sha256: entry.sha256,
      binaryKey: `${entry.texture_key}::sha256`,
      displayScale: 1 / entry.pixel_scale,
    }));
  if (images.length !== 2) throw new Error(`Bridge Bay empty-seat composition must provide exactly two ${resolution} o000 images.`);
  if (images.some((entry) => entry.url.includes('master') || entry.key.includes('::o090::'))) {
    throw new Error('Unsupported orientation or master render entered the Bridge Bay runtime preload plan.');
  }
  return { texts, images };
}

export function verifyBridgeBayAcceptanceLocks(acceptanceValue: unknown, pointers: readonly BridgeBayAcceptancePointer[]): void {
  const parsed = parseRuntimeAcceptance(acceptanceValue);
  if (parsed.stableAssetId !== 'furniture/research-seat'
    || parsed.packageRevision !== BRIDGE_BAY_PACKAGE_REVISION
    || parsed.candidateKey !== BRIDGE_BAY_PRIMARY_CANDIDATE_KEY) {
    throw new Error('Detached acceptance does not promote Bridge Bay bridge-bay-r02p01.');
  }
  for (const pointer of pointers) {
    if (!parsed.lockedFiles.some((locked) => locked.sha256 === pointer.sha256)) {
      throw new Error(`${pointer.label} at '${pointer.publicUrl}' is not locked by the detached acceptance.`);
    }
  }
}

export function parseBridgeBayRuntimePackage(source: BridgeBayRuntimePackageSource): ParsedBridgeBayRuntimePackage {
  const index = parseBridgeBayIntegratedIndex(source.index);
  const pointers = [
    { label: 'integrated index', publicUrl: BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.url, sha256: BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.sha256 },
    ...BRIDGE_BAY_RUNTIME_BOOTSTRAP.components.flatMap((component) => [
      { label: 'component manifest', publicUrl: component.manifest.url, sha256: component.manifest.sha256 },
      ...component.metadata.map((pointer) => ({ label: `${pointer.orientation} metadata`, publicUrl: pointer.url, sha256: pointer.sha256 })),
      ...component.images.map((pointer) => ({ label: 'component image', publicUrl: pointer.public_url, sha256: pointer.sha256 })),
    ]),
  ];
  verifyBridgeBayAcceptanceLocks(source.acceptance, pointers);
  const staticComponent = parseComponent(source.components[0], BRIDGE_BAY_RUNTIME_BOOTSTRAP.components[0], 'furniture/research-seat');
  const chairIn = parseComponent(source.components[1], BRIDGE_BAY_RUNTIME_BOOTSTRAP.components[1], 'furniture/research-seat-chair-in');
  const staticOrigin = staticComponent.metadataByOrientation.o000.pixelAuthoritativeOrigin1x;
  const chairOrigin = chairIn.metadataByOrientation.o000.pixelAuthoritativeOrigin1x;
  if (staticOrigin[0] !== chairOrigin[0] || staticOrigin[1] !== chairOrigin[1]) {
    throw new Error('Bridge Bay empty-seat layers must share one pixel-authoritative origin.');
  }
  return { index, components: { static: staticComponent, chairIn } };
}

export function resolveBridgeBayEmptySeatLayers(
  runtimePackage: ParsedBridgeBayRuntimePackage,
  resolution: RuntimeAssetResolution,
): readonly [BridgeBayEmptySeatLayer, BridgeBayEmptySeatLayer] {
  const resolve = (component: 'static' | 'chair-in', parsed: ParsedRuntimePackage): BridgeBayEmptySeatLayer => {
    const representation = parsed.manifest.representations.find((candidate) => candidate.resolution === resolution
      && candidate.texture_key.includes(`::${BRIDGE_BAY_RUNTIME_ORIENTATION}::`));
    if (representation === undefined) throw new Error(`Missing ${component} ${BRIDGE_BAY_RUNTIME_ORIENTATION} ${resolution} representation.`);
    return {
      component,
      representation,
      metadata: parsed.metadataByOrientation[BRIDGE_BAY_RUNTIME_ORIENTATION],
      displayScale: resolution === '1x' ? 1 : 0.5,
    };
  };
  return [
    resolve('static', runtimePackage.components.static),
    resolve('chair-in', runtimePackage.components.chairIn),
  ];
}

export function parseBridgeBayIntegratedIndex(value: unknown): ParsedBridgeBayIntegratedIndex {
  const record = object(value, 'Bridge Bay integrated index');
  exactKeys(record, [
    'schema_version', 'record_type', 'package_revision', 'primary_candidate_key', 'status', 'shared_crop',
    'shared_origin_by_orientation_1x', 'resolution_policy', 'default_furniture_layer', 'default_furniture_composition',
    'components', 'states', 'occlusion_parts', 'contact_and_state_metadata', 'world_depth_inputs', 'shadow_pass',
    'color_calibration', 'review_only_full_composites', 'current_consumer_capability', 'runtime_handoff_blockers',
    'runtime_registered', 'production_approved',
  ], 'Bridge Bay integrated index');
  literal(record.schema_version, 1, 'schema_version');
  literal(record.record_type, 'bridge-bay-integrated-authoring-layer-state-index', 'record_type');
  literal(record.package_revision, BRIDGE_BAY_PACKAGE_REVISION, 'package_revision');
  literal(record.primary_candidate_key, BRIDGE_BAY_PRIMARY_CANDIDATE_KEY, 'primary_candidate_key');
  literal(record.status, 'authoring-package-not-runtime-registered-not-production-approved', 'status');
  parseSharedContract(record);
  parseComponentIndex(record.components);
  const unsupportedStates = parseStates(record.states);
  parseOcclusionContract(record.occlusion_parts);
  parseContactContract(record.contact_and_state_metadata);
  parseDepthContract(record.world_depth_inputs);
  parseShadowContract(record.shadow_pass);
  object(record.color_calibration, 'color_calibration');
  array(record.review_only_full_composites, 'review_only_full_composites');
  parseConsumerCapability(record.current_consumer_capability);
  array(record.runtime_handoff_blockers, 'runtime_handoff_blockers').forEach((entry, index) => string(entry, `runtime_handoff_blockers[${index}]`));
  literal(record.runtime_registered, false, 'runtime_registered');
  literal(record.production_approved, false, 'production_approved');
  return {
    emptyComposition: ['static', 'chair-in'],
    containsCharacter: false,
    runtimeOrientation: BRIDGE_BAY_RUNTIME_ORIENTATION,
    unsupportedStates,
    getStateComposition: () => null,
  };
}

function image(
  stableAssetId: string,
  baseUrl: string,
  fileStem: string,
  orientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
  sha256: string,
): RuntimeImagePointer {
  const pixelScale = resolution === '1x' ? 1 : 2;
  return {
    resolution,
    pixel_scale: pixelScale,
    texture_key: `llm.asset::${stableAssetId}::${BRIDGE_BAY_PACKAGE_REVISION}::${orientation}::${resolution}`,
    public_url: `${baseUrl}/${fileStem}_${orientation}_bridge-bay-r02p01_${resolution}.png`,
    sha256,
    dimensions: resolution === '1x' ? [256, 205] : [512, 410],
  };
}

function parseComponent(
  source: BridgeBayRuntimePackageSource['components'][number],
  bootstrap: RuntimeBootstrap,
  expectedStableAssetId: string,
): ParsedRuntimePackage {
  const manifest = parseRuntimeManifest(source.manifest);
  const o000 = parseRuntimeOrientationMetadata(source.metadataByOrientation.o000, 'o000');
  const o090 = parseRuntimeOrientationMetadata(source.metadataByOrientation.o090, 'o090');
  for (const identity of [manifest, o000, o090]) {
    if (identity.stableAssetId !== expectedStableAssetId || identity.packageRevision !== BRIDGE_BAY_PACKAGE_REVISION) {
      throw new Error(`Bridge Bay component identity mismatch for '${expectedStableAssetId}'.`);
    }
  }
  for (const metadata of [o000, o090]) {
    if (metadata.logicalFootprint[0] !== 2 || metadata.logicalFootprint[1] !== 2) throw new Error(`${metadata.orientation} must keep the accepted 2x2 footprint.`);
  }
  for (const representation of manifest.representations) {
    if (!bootstrap.images.some((pointer) => pointer.texture_key === representation.texture_key
      && pointer.public_url === representation.public_url
      && pointer.sha256 === representation.sha256)) {
      throw new Error(`Component representation '${representation.texture_key}' is not pinned by the Bridge Bay bootstrap.`);
    }
  }
  return {
    manifest,
    metadataByOrientation: { o000, o090 },
    requireSingleAnchor(orientation) {
      const occlusion = orientation === 'o000' ? o000.occlusion : o090.occlusion;
      if (occlusion.strategy !== 'single-anchor' || occlusion.anchors.length !== 1) {
        throw new Error('Bridge Bay component rendering currently requires one accepted single anchor.');
      }
      return occlusion.anchors[0];
    },
  };
}

function uniquePointers(pointers: readonly RuntimeFilePointer[]): RuntimeFilePointer[] {
  const seen = new Set<string>();
  return pointers.filter((pointer) => !seen.has(pointer.key) && Boolean(seen.add(pointer.key)));
}

function parseSharedContract(record: Record<string, unknown>): void {
  const crop = object(record.shared_crop, 'shared_crop');
  exactKeys(crop, ['canvas_1x', 'canvas_2x', 'direction_specific_offset'], 'shared_crop');
  tuple(crop.canvas_1x, [256, 205], 'shared_crop.canvas_1x');
  tuple(crop.canvas_2x, [512, 410], 'shared_crop.canvas_2x');
  literal(crop.direction_specific_offset, false, 'shared_crop.direction_specific_offset');
  const origins = object(record.shared_origin_by_orientation_1x, 'shared_origin_by_orientation_1x');
  exactKeys(origins, ['o000', 'o090'], 'shared_origin_by_orientation_1x');
  tuple(origins.o000, [128.000046, 118.637338], 'origin.o000');
  tuple(origins.o090, [128.000046, 118.637338], 'origin.o090');
  const policy = object(record.resolution_policy, 'resolution_policy');
  exactKeys(policy, ['default', 'pixelScale2', 'runtime_master'], 'resolution_policy');
  literal(policy.default, '1x', 'resolution_policy.default');
  const twoX = object(policy.pixelScale2, 'resolution_policy.pixelScale2');
  exactKeys(twoX, ['resolution', 'display_scale'], 'resolution_policy.pixelScale2');
  literal(twoX.resolution, '2x', 'resolution_policy.pixelScale2.resolution');
  literal(twoX.display_scale, 0.5, 'resolution_policy.pixelScale2.display_scale');
  literal(policy.runtime_master, null, 'resolution_policy.runtime_master');
  literal(record.default_furniture_layer, 'static-empty-seat', 'default_furniture_layer');
  const composition = object(record.default_furniture_composition, 'default_furniture_composition');
  exactKeys(composition, ['id', 'alpha_over_order', 'contains_character'], 'default_furniture_composition');
  literal(composition.id, 'static-empty-seat', 'default_furniture_composition.id');
  stringArray(composition.alpha_over_order, ['static', 'chair-in'], 'default_furniture_composition.alpha_over_order');
  literal(composition.contains_character, false, 'default_furniture_composition.contains_character');
}

function parseComponentIndex(value: unknown): void {
  const expected = new Map<string, string>([
    ['static', 'furniture/research-seat'], ['chair-in', 'furniture/research-seat-chair-in'],
    ['chair-out', 'furniture/research-seat-chair-out'], ['character-approach', 'character/researcher-bridge-bay-approach'],
    ['character-pre_sit', 'character/researcher-bridge-bay-pre-sit'], ['character-sit_out', 'character/researcher-bridge-bay-sit-out'],
    ['character-work', 'character/researcher-bridge-bay-work'], ['character-exit_sit', 'character/researcher-bridge-bay-exit-sit'],
    ['character-depart', 'character/researcher-bridge-bay-depart'], ['work-static-visible', 'furniture/research-seat-work-visible'],
    ['work-chair-visible', 'furniture/research-seat-chair-in-work-visible'], ['work-character-visible', 'character/researcher-bridge-bay-work-visible'],
  ]);
  const entries = array(value, 'components');
  if (entries.length !== expected.size) throw new Error('components must contain the exact Bridge Bay component set.');
  for (const entryValue of entries) {
    const entry = object(entryValue, 'component');
    exactKeys(entry, ['component', 'stable_asset_id', 'manifest', 'metadata'], 'component');
    const component = string(entry.component, 'component.component');
    const stableAssetId = expected.get(component);
    if (stableAssetId === undefined) throw new Error(`Unknown Bridge Bay component '${component}'.`);
    literal(entry.stable_asset_id, stableAssetId, `component.${component}.stable_asset_id`);
    expected.delete(component);
    parseIndexPointer(entry.manifest, `component.${component}.manifest`);
    const metadata = array(entry.metadata, `component.${component}.metadata`);
    if (metadata.length !== 2) throw new Error(`${component} must preserve o000 and o090 metadata.`);
    const orientations = new Set<string>();
    for (const [index, metadataValue] of metadata.entries()) {
      const pointer = object(metadataValue, `component.${component}.metadata[${index}]`);
      exactKeys(pointer, ['orientation', 'path', 'runtime_target_url', 'sha256'], `component.${component}.metadata[${index}]`);
      if (pointer.orientation !== 'o000' && pointer.orientation !== 'o090') throw new Error(`${component} metadata has an invalid orientation.`);
      orientations.add(pointer.orientation);
      string(pointer.path, 'metadata.path'); publicUrl(pointer.runtime_target_url, 'metadata.runtime_target_url'); hash(pointer.sha256, 'metadata.sha256');
    }
    if (orientations.size !== 2) throw new Error(`${component} metadata must contain o000 and o090 exactly once.`);
  }
  if (expected.size !== 0) throw new Error('components are missing an accepted Bridge Bay component.');
}

function parseIndexPointer(value: unknown, label: string): void {
  const pointer = object(value, label);
  exactKeys(pointer, ['path', 'runtime_target_url', 'sha256'], label);
  string(pointer.path, `${label}.path`); publicUrl(pointer.runtime_target_url, `${label}.runtime_target_url`); hash(pointer.sha256, `${label}.sha256`);
}

function parseStates(value: unknown): readonly ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'] {
  const expected = ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'] as const;
  const entries = array(value, 'states');
  if (entries.length !== expected.length) throw new Error('states must preserve all six Bridge Bay states.');
  for (const [index, stateValue] of entries.entries()) {
    const state = object(stateValue, `states[${index}]`);
    exactKeys(state, ['state', 'frame', 'static_layer', 'chair_layer', 'assigned_workstation_character_layer', 'alpha_over_order', 'runtime_supported', 'production_visual_status'], `states[${index}]`);
    literal(state.state, expected[index], `states[${index}].state`);
    number(state.frame, `states[${index}].frame`); string(state.static_layer, 'state.static_layer'); string(state.chair_layer, 'state.chair_layer');
    string(state.assigned_workstation_character_layer, 'state.assigned_workstation_character_layer');
    array(state.alpha_over_order, 'state.alpha_over_order').forEach((entry, layerIndex) => string(entry, `state.alpha_over_order[${layerIndex}]`));
    if (state.runtime_supported !== false) throw new Error(`${expected[index]} must remain runtime_supported=false until a new accepted package enables it.`);
    string(state.production_visual_status, 'state.production_visual_status');
  }
  return expected;
}

function parseOcclusionContract(value: unknown): void {
  const record = object(value, 'occlusion_parts');
  exactKeys(record, ['strategy', 'work_exact_parts', 'work_alpha_over_order', 'authoring_full_body_parts', 'runtime_must_not_infer_draw_order'], 'occlusion_parts');
  literal(record.strategy, 'approved-pixel-visible-fragments-for-exact-work-plus-authoring-full-bodies', 'occlusion_parts.strategy');
  stringArray(record.work_exact_parts, ['work-static-visible', 'work-character-visible', 'work-chair-visible'], 'occlusion_parts.work_exact_parts');
  stringArray(record.work_alpha_over_order, ['work-static-visible', 'work-character-visible', 'work-chair-visible'], 'occlusion_parts.work_alpha_over_order');
  array(record.authoring_full_body_parts, 'occlusion_parts.authoring_full_body_parts');
  literal(record.runtime_must_not_infer_draw_order, true, 'occlusion_parts.runtime_must_not_infer_draw_order');
}

function parseContactContract(value: unknown): void {
  const record = object(value, 'contact_and_state_metadata');
  exactKeys(record, ['approved_work_contacts', 'unsupported_states_preserved'], 'contact_and_state_metadata');
  array(record.approved_work_contacts, 'approved_work_contacts');
  stringArray(record.unsupported_states_preserved, ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'], 'unsupported_states_preserved');
}

function parseDepthContract(value: unknown): void {
  const record = object(value, 'world_depth_inputs');
  exactKeys(record, ['sort_tuple', 'passes', 'class_bands'], 'world_depth_inputs');
  stringArray(record.sort_tuple, ['round(worldDepthAnchor.y*1024)', 'round(worldDepthAnchor.x*1024)', 'stableInstanceId'], 'world_depth_inputs.sort_tuple');
  stringArray(record.passes, ['floor/base', 'S2-shadow', 'occludable-world', 'overlay', 'UI'], 'world_depth_inputs.passes');
  literal(record.class_bands, false, 'world_depth_inputs.class_bands');
}

function parseShadowContract(value: unknown): void {
  const record = object(value, 'shadow_pass');
  exactKeys(record, ['recipe', 'separate_pass', 'body_png_baked_shadow', 'color_srgb', 'ring_count'], 'shadow_pass');
  literal(record.recipe, 'S2-renderer-common-8-ring-ellipse', 'shadow_pass.recipe'); literal(record.separate_pass, true, 'shadow_pass.separate_pass');
  literal(record.body_png_baked_shadow, false, 'shadow_pass.body_png_baked_shadow'); literal(record.color_srgb, '#0B1722', 'shadow_pass.color_srgb'); literal(record.ring_count, 8, 'shadow_pass.ring_count');
}

function parseConsumerCapability(value: unknown): void {
  const record = object(value, 'current_consumer_capability');
  exactKeys(record, ['furniture_projection', 'researcher_projection', 'placed_inventory_orientation_or_rotation_field', 'component_state_compositor', 'runtime_supported_orientations', 'runtime_supported_states'], 'current_consumer_capability');
  string(record.furniture_projection, 'furniture_projection'); string(record.researcher_projection, 'researcher_projection');
  literal(record.placed_inventory_orientation_or_rotation_field, false, 'placed_inventory_orientation_or_rotation_field');
  literal(record.component_state_compositor, false, 'component_state_compositor');
  if (array(record.runtime_supported_orientations, 'runtime_supported_orientations').length !== 0) throw new Error('runtime_supported_orientations must remain empty.');
  if (array(record.runtime_supported_states, 'runtime_supported_states').length !== 0) throw new Error('runtime_supported_states must remain empty.');
}

function exactKeys(record: Record<string, unknown>, allowed: readonly string[], label: string): void {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(record)) if (!allowedSet.has(key)) throw new Error(`${label} contains unknown field '${key}'.`);
  for (const key of allowed) if (!(key in record)) throw new Error(`${label} is missing required field '${key}'.`);
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
function array(value: unknown, label: string): unknown[] { if (!Array.isArray(value)) throw new Error(`${label} must be an array.`); return value; }
function string(value: unknown, label: string): string { if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} must be a non-empty string.`); return value; }
function number(value: unknown, label: string): number { if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`); return value; }
function literal<T>(value: unknown, expected: T, label: string): void { if (value !== expected) throw new Error(`${label} must be ${String(expected)}.`); }
function tuple(value: unknown, expected: readonly [number, number], label: string): void { const entry = array(value, label); if (entry.length !== 2 || entry[0] !== expected[0] || entry[1] !== expected[1]) throw new Error(`${label} does not match the accepted Bridge Bay value.`); }
function stringArray(value: unknown, expected: readonly string[], label: string): void { const entries = array(value, label); if (entries.length !== expected.length || entries.some((entry, index) => entry !== expected[index])) throw new Error(`${label} does not match the accepted order.`); }
function publicUrl(value: unknown, label: string): string { const result = string(value, label); if (!/^\/assets\/runtime\/[a-z0-9/_\.-]+$/.test(result)) throw new Error(`${label} must be a browser-loadable runtime URL.`); return result; }
function hash(value: unknown, label: string): string { const result = string(value, label); if (!/^[A-F0-9]{64}$/.test(result)) throw new Error(`${label} must be an uppercase SHA-256.`); return result; }
