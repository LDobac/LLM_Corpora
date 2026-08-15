import {
  parseRuntimeAcceptance,
  parseRuntimeManifest,
  parseRuntimeOrientationMetadata,
  type ParsedRuntimePackage,
  type RuntimeAssetResolution,
  type RuntimeOrientation,
  type RuntimeBootstrap,
  type RuntimeFilePointer,
  type RuntimeImagePointer,
  type RuntimeOrientationMetadata,
  type RuntimePreloadPlan,
} from './RuntimeAssetContract';
import type { BridgeBayVisualPhase } from './BridgeBayVisualState';

export const BRIDGE_BAY_PACKAGE_REVISION = 'bridge-bay-r02p01';
export const BRIDGE_BAY_PRIMARY_CANDIDATE_KEY = 'furniture/research-seat.bridge-bay-r02p01';
export const BRIDGE_BAY_RUNTIME_ORIENTATION = 'o000' as const;

const PRIMARY_BASE_URL = `/assets/runtime/furniture/research-seat/${BRIDGE_BAY_PACKAGE_REVISION}`;

export type BridgeBayComponentName =
  | 'static'
  | 'chair-in'
  | 'chair-out'
  | 'character-approach'
  | 'character-pre_sit'
  | 'character-sit_out'
  | 'character-work'
  | 'character-exit_sit'
  | 'character-depart'
  | 'work-static-visible'
  | 'work-chair-visible'
  | 'work-character-visible';

interface BridgeBayComponentBootstrap extends RuntimeBootstrap {
  readonly component: BridgeBayComponentName;
  readonly stableAssetId: string;
}

export interface BridgeBayRuntimeBootstrap {
  readonly acceptance: RuntimeFilePointer;
  readonly index: RuntimeFilePointer;
  readonly authoritySync: Readonly<{
    readonly manifest: RuntimeFilePointer;
    readonly acceptance: RuntimeFilePointer;
  }>;
  readonly components: readonly BridgeBayComponentBootstrap[];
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
  authoritySync: {
    manifest: {
      key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::authority-sync::r02c01::manifest`,
      url: `${PRIMARY_BASE_URL}/authority-pointer-sync-r02c01.manifest.json`,
      sha256: 'D826155A6CC293120A6533664E9038E826265FE0EA3F5344D2B2C7CB1B5E73C3',
    },
    acceptance: {
      key: `runtime.package::furniture/research-seat::${BRIDGE_BAY_PACKAGE_REVISION}::authority-sync::r02c01::acceptance`,
      url: `${PRIMARY_BASE_URL}/authority-pointer-sync-r02c01.acceptance.json`,
      sha256: 'B808DAD5DC64D526419C49013053570F63D58E9C73BB4C8D5C0720C05960858C',
    },
  },
  components: [
    componentBootstrap('static', 'furniture/research-seat', '3A13700C0EC3BED183D4B02E9E76DF0FCE5CCCD24FDC1F3913BE963BD5EBCAC7', ['E0374644AAAB3DECB238CAF5AEB0A250EAF53562600EF23075C7878A0571C633', '7799EE366D000F92E6D5F12F68EECFCAD794A967A2C5A6CE18C1477163B8CED9'], ['145B28AD9249FCFF778F3F689382FC05F785A5D7EB0ADC3C5E0D31C49969BCAB', '749B4EB35B3AD0E24D0BA1B6C4C7C89F7F27B4AA7988BC0B453C87513E2D657D', '8FA83711E2466CE36DE2E2607E126FF74EB3BC0E9D428394D813FDE60DF99773', '6F1516CDF6FDDF69C1686E2813F30BA1BC1F6675F2532B732FD86C40BD5F6B8F']),
    componentBootstrap('chair-in', 'furniture/research-seat-chair-in', '0F85B117059FEEF85F883BE9D3B6CB1344838E716197FEEA5DF8C1E3C9020000', ['C089482C47F696EA2B54EEBD58C9694C5AF95F05F8BFB4415FCD6A4D9BBBD210', 'F4AAE92F311A44EA1D4DA31E1D49B3A69F94FF4A56E8AAE15613AEFA86D3D375'], ['2A482FFC23080307463C4FD4E0EE6A2B9FC70D43196700D5706CBBEBA4FC6822', '60EFA75F575BF9AE053EAD20D366E10812A0CEFE94BF1C53A6F88DF06EE4103E', '77136E1571B0882CF60AD33C77A2E8F647AEB3521CCD5D92C53533F4BE04E55A', '3647AF089C65A40D627069946B4B0EE2EFEE4BBD805CF5588196242D85E2C371']),
    componentBootstrap('chair-out', 'furniture/research-seat-chair-out', '28E5B8124C59E5921E6BA3333B8995E24E603590BE5BF88DA355E2194156BBF3', ['025E8486FF5FB16950772F31C8ED4B7D929345A4CDAB2F157C666D57E8DD3383', '2FCC90D2885746DCCE21117CDCB967395F365079D7EF650169A6DE88A17F06F4'], ['F838BDF7D97C813156800F932535971907C0FBE43A11CB85943FE804FE1FA72A', '2A48A7133F9BEE7A8C8CD046E44185267E9E564667DC1B5FD8C0A99C3F50EC8A', 'BC4E0A68044CB67652208A95453E8331F5C06C27E3265BBD50DAF85299D67165', 'D3A49069D454F14EEE9A75D09F1267CB8DBC909DC49390FE60CAB26A7AD287F9']),
    componentBootstrap('character-approach', 'character/researcher-bridge-bay-approach', '3E674186954CD1E716267E701BE388FE2616E90C09004FA036E56EE831D9A04B', ['1F0C067AD5822D9A63237A11D396E58D2C4BE6659DC4175B9E93341D70686FA2', 'CD773E60957A5E78974577B29AC0426C9333DA4151FF9E0F0CC851F7DF44E6AF'], ['286318202417CF5B03074B367889E408396E4F7979A07147ED9E9590C58DBCDB', '08A348D4121AAA5E6945EB013E715DEAB1412EF8DD3331F550C070D3329EBC27', '451B46BEBF0CDA1CC7AB2FA5CEC720F35BF740049228E5521EAF7D431ACF2DD3', '331673836E2B66B169A39F64B6E9674B75471225CD07F51DE23F26A387AD6FE6']),
    componentBootstrap('character-pre_sit', 'character/researcher-bridge-bay-pre-sit', '47611AC113C1A4E74E560E528D461656EEF49D4DFB79595DBCF20BFE2B5F1843', ['89AA5CC01B99452BDCEF3BB121A289210AA2EC2BC3BC18A1797BB8CE5DEB5553', '82A69A9F212D60071695642B2F2B704C802AD305E11364E5037339E8508ACB15'], ['788A1FE9247DF37043E19E906A1193B44B4A76124F29B43333250261696EBCC0', '4A4689A6005F72B1E500B2414BC19029AD1533092D6105191767034AA2C7C2B1', 'B40E8638392A9D518DEF0E92532F37E328EBFB830465756288581B75E657171A', '8FF3EC41FC2DC8D1F1FA711AE949E18BED7E08561E198136A38B996EAB27A416']),
    componentBootstrap('character-sit_out', 'character/researcher-bridge-bay-sit-out', 'AB938B972F619B619FE5574529EB9452528B6C16E79E55A5E20E6905880F3C91', ['1A599BAA7884C372575795CAD35D09275989DA576F1C3957A27EFEDFBD68E536', '702ED9889361C25CB94D4ACD4BC6F5BD2D4788DABEC320B0AD4DEB657960F0CB'], ['5A7D60AD51726B4F722EA794012E9E3465A32233C6B3ACF152A67A97989C349C', '97EB538DAF9E73F1C0C8A66747D7DF18BDCF8AE3A66F584D49E6F9BB4B91B305', '0AE24108CC89A1272F82AEED6370C08BB3676D1009E4B046A790AA6D273220C3', '28283ADF00868FDA37345BF27E4D0E6CDE74DE84B4D1AE261807CE793217B63C']),
    componentBootstrap('character-work', 'character/researcher-bridge-bay-work', 'D4BFF7259A252CE188BA0CE79BF079A093F39D226EC81F0C35A8BBD030928AA2', ['C653E08E954336E424514A5CCE070C0F19E175C018BEA478CDA9475F8EB11293', '470271245434D1E7A5B8021A7D1ACBE1A1C59E4E2DD0AC4F368C58240BDA9CFD'], ['0EE87742DF2D8A50EB5627718E169F2E2A08B856C90D25352D8FB61356FF90A4', '4ECCE959621874E1608CD81EC5DED3E0D4F8BB49B09FA4CDC507E442FB476AAB', '87C0E9E0A9970632509C178BD149F16DB99DEB29139E5A3922790B98A26F0084', 'E0CC2CB7FF48CB613B98406F8353F19EB63283B0AF365029C38EAD9537A74391']),
    componentBootstrap('character-exit_sit', 'character/researcher-bridge-bay-exit-sit', 'B66103157460F48F1C23F757BC38A9E6C4F55A3018D072852C498010ECEEA56C', ['87086A7F4570A7093CD0E73CB99A25701B3333891C1DEA73558A156D170FF717', '6EBB0E91C0B9AF6FF87E906565948ADB8CB5D17ED779829DEAE98669C2DCD044'], ['5A7D60AD51726B4F722EA794012E9E3465A32233C6B3ACF152A67A97989C349C', '97EB538DAF9E73F1C0C8A66747D7DF18BDCF8AE3A66F584D49E6F9BB4B91B305', '0AE24108CC89A1272F82AEED6370C08BB3676D1009E4B046A790AA6D273220C3', '28283ADF00868FDA37345BF27E4D0E6CDE74DE84B4D1AE261807CE793217B63C']),
    componentBootstrap('character-depart', 'character/researcher-bridge-bay-depart', '0E2B6EC9CEEC1714096870CBDEC570A29BB6C2ED062D7B53DB3E44FA0966CCA3', ['2DB8946DAA90454F9D1168845C5610462FC0D80287803ECCCC863CF5C0E7C50D', '7E523232D0C182AFCAB185926FD9A247657A349E3F1F0EE4E421B2DB15B0C9B1'], ['286318202417CF5B03074B367889E408396E4F7979A07147ED9E9590C58DBCDB', '08A348D4121AAA5E6945EB013E715DEAB1412EF8DD3331F550C070D3329EBC27', '451B46BEBF0CDA1CC7AB2FA5CEC720F35BF740049228E5521EAF7D431ACF2DD3', '331673836E2B66B169A39F64B6E9674B75471225CD07F51DE23F26A387AD6FE6']),
    componentBootstrap('work-static-visible', 'furniture/research-seat-work-visible', 'F63D7DACF5C79E8B339BDE9D21FBF3004736F2F386714B90B96465E69951D38F', ['7F88CA4716649CC27B82E38CB6B9C50ED0A77B205AA44953CE0FCDB1215E5F2B', 'D47D860C123C17CA37B27606214E6721098F26CF6DE8BAB019A7655163D2FF2A'], ['8634BF345FFEBE7FF3D20D717492A5F0908F46BE4C04BC1E8976FB2B35A12099', '32E0CAEFC78CDB51F1E4210B7D8457CA604C7C2CC50F3B3C8897E9BEE356FA30', 'D6D4B9959457BB798D268BB1B1DB5C396B53B05F2BEF45DE4F0C4917EC7B81CC', 'AE174B5AA908F23A4440927CA5E90591F3AD651128DCF174082B011E22F196C2']),
    componentBootstrap('work-chair-visible', 'furniture/research-seat-chair-in-work-visible', '0907643CCCC87FD404FF37AD62094A00F76332B840AF52F88406EE8BABF8B8E0', ['4AB58F313C8A06D2700C02C198B18227CA7AF713780AA71713BA38F7B82199FE', 'C9467CE325B276B8C58B603BCABD00A83B7EEB926C13C13FD8DEDD3A4EB34589'], ['14F80A8442D3DBA1AD61B1147C60B9B8BA53137008308D53999B216FEB25E5A8', 'B8586021B2DE9EEC183643342FCA801552C0988D51E16AD5BD37B6B3CB6E1A4F', '3E452976C677F9C593B8046F6DEE4ABA1027866132950694F2F274748FAE33A6', '5E29E3E795C439B8C9347DB12C451BF7F4275E5F72BD703DA0679D58B14EBE07']),
    componentBootstrap('work-character-visible', 'character/researcher-bridge-bay-work-visible', 'BA11D1843AC99248D2689A7B8911B65BA6A1856D0C66008D71AED54DE86A24FF', ['30A18425E741292DCCC3369BB3FC34A98F417A1019619A8C7053C9180F997D55', '17F10C23DB2DD3B1B0B0F2348DB55AA97C8F79163CDFF8D37DE08CC2E96D992D'], ['0851458E143C877F1E3411946818980F5191E4E89230331CA9DE3D25B8D407DC', 'CEFB569202FE40936C61EAF1C5FE8DD0B54B677F0058EE5F6A53DF53B782092E', 'C42E1BEAF1BE80F6DF223FB1F1C15DA1A95849818FEC0F6F569620ABBDA265BF', '47B589A4FD8103F8D7CABC9F883DCCB3FC2ADDBCC60D2BEBE8C49DB870251BD7']),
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
  readonly visualOnlyStateCompositions: Readonly<Record<Exclude<BridgeBayVisualPhase, 'empty'>, readonly BridgeBayComponentName[]>>;
  getStateComposition(state: string): null;
}

export interface BridgeBayRuntimePackageSource {
  readonly acceptance: unknown;
  readonly index: unknown;
  readonly authoritySyncManifest: unknown;
  readonly authoritySyncAcceptance: unknown;
  readonly components: readonly {
    readonly manifest: unknown;
    readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', unknown>>;
  }[];
}

export interface ParsedBridgeBayRuntimePackage {
  readonly index: ParsedBridgeBayIntegratedIndex;
  readonly authoritySync: Readonly<{
    readonly syncRevision: 'authority-pointer-sync-r02c01';
    readonly canonicalAuthoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';
  }>;
  readonly componentsByName: Readonly<Record<BridgeBayComponentName, ParsedRuntimePackage>>;
  readonly components: Readonly<{
    static: ParsedRuntimePackage;
    chairIn: ParsedRuntimePackage;
  }>;
}

export interface BridgeBayEmptySeatLayer {
  readonly component: BridgeBayComponentName;
  readonly representation: RuntimeImagePointer;
  readonly metadata: RuntimeOrientationMetadata;
  readonly displayScale: 1 | 0.5;
}

export function createBridgeBayPreloadPlan(bootstrap: BridgeBayRuntimeBootstrap, resolution: RuntimeAssetResolution): RuntimePreloadPlan {
  const texts = uniquePointers([
    bootstrap.acceptance,
    bootstrap.index,
    bootstrap.authoritySync.manifest,
    bootstrap.authoritySync.acceptance,
    ...bootstrap.components.flatMap((component) => [component.manifest, ...component.metadata]),
  ]);
  const images = bootstrap.components
    .filter((component) => component.component !== 'character-work')
    .flatMap((component) => component.images)
    .filter((entry) => entry.resolution === resolution)
    .map((entry) => ({
      key: entry.texture_key,
      url: entry.public_url,
      sha256: entry.sha256,
      binaryKey: `${entry.texture_key}::sha256`,
      displayScale: 1 / entry.pixel_scale,
    }));
  if (images.length !== 22) throw new Error(`Bridge Bay visual-state composition must provide exactly 22 ${resolution} images.`);
  if (images.some((entry) => entry.url.includes('master'))) {
    throw new Error('A master render entered the Bridge Bay runtime preload plan.');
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
  const authoritySync = parseBridgeBayAuthorityPointerSync(source.authoritySyncManifest, source.authoritySyncAcceptance);
  const pointers = [
    { label: 'integrated index', publicUrl: BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.url, sha256: BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.sha256 },
    ...BRIDGE_BAY_RUNTIME_BOOTSTRAP.components.flatMap((component) => [
      { label: 'component manifest', publicUrl: component.manifest.url, sha256: component.manifest.sha256 },
      ...component.metadata.map((pointer) => ({ label: `${pointer.orientation} metadata`, publicUrl: pointer.url, sha256: pointer.sha256 })),
      ...component.images.map((pointer) => ({ label: 'component image', publicUrl: pointer.public_url, sha256: pointer.sha256 })),
    ]),
  ];
  verifyBridgeBayAcceptanceLocks(source.acceptance, pointers);
  if (source.components.length !== BRIDGE_BAY_RUNTIME_BOOTSTRAP.components.length) {
    throw new Error('Bridge Bay source must provide the exact accepted component set.');
  }
  const componentsByName = Object.fromEntries(BRIDGE_BAY_RUNTIME_BOOTSTRAP.components.map((bootstrap, index) => [
    bootstrap.component,
    parseComponent(source.components[index]!, bootstrap, bootstrap.stableAssetId),
  ])) as Record<BridgeBayComponentName, ParsedRuntimePackage>;
  const staticComponent = componentsByName.static;
  const chairIn = componentsByName['chair-in'];
  const staticOrigin = staticComponent.metadataByOrientation.o000.pixelAuthoritativeOrigin1x;
  const chairOrigin = chairIn.metadataByOrientation.o000.pixelAuthoritativeOrigin1x;
  if (staticOrigin[0] !== chairOrigin[0] || staticOrigin[1] !== chairOrigin[1]) {
    throw new Error('Bridge Bay empty-seat layers must share one pixel-authoritative origin.');
  }
  for (const component of Object.values(componentsByName)) {
    for (const orientation of ['o000', 'o090'] as const) {
      const origin = component.metadataByOrientation[orientation].pixelAuthoritativeOrigin1x;
      const expected = staticComponent.metadataByOrientation[orientation].pixelAuthoritativeOrigin1x;
      if (origin[0] !== expected[0] || origin[1] !== expected[1]) {
        throw new Error(`Bridge Bay ${orientation} layers must share one pixel-authoritative origin.`);
      }
    }
  }
  return { index, authoritySync, componentsByName, components: { static: staticComponent, chairIn } };
}

export function resolveBridgeBayEmptySeatLayers(
  runtimePackage: ParsedBridgeBayRuntimePackage,
  resolution: RuntimeAssetResolution,
  orientation: Extract<RuntimeOrientation, 'o000' | 'o090'> = BRIDGE_BAY_RUNTIME_ORIENTATION,
): readonly [BridgeBayEmptySeatLayer, BridgeBayEmptySeatLayer] {
  const resolve = (component: 'static' | 'chair-in', parsed: ParsedRuntimePackage): BridgeBayEmptySeatLayer => {
    const representation = parsed.manifest.representations.find((candidate) => candidate.resolution === resolution
      && candidate.texture_key.includes(`::${orientation}::`));
    if (representation === undefined) throw new Error(`Missing ${component} ${orientation} ${resolution} representation.`);
    return {
      component,
      representation,
      metadata: parsed.metadataByOrientation[orientation],
      displayScale: resolution === '1x' ? 1 : 0.5,
    };
  };
  return [
    resolve('static', runtimePackage.components.static),
    resolve('chair-in', runtimePackage.components.chairIn),
  ];
}

export function resolveBridgeBayVisualStateLayers(
  runtimePackage: ParsedBridgeBayRuntimePackage,
  resolution: RuntimeAssetResolution,
  orientation: Extract<RuntimeOrientation, 'o000' | 'o090'>,
  phase: BridgeBayVisualPhase,
): readonly BridgeBayEmptySeatLayer[] {
  if (phase === 'empty') return resolveBridgeBayEmptySeatLayers(runtimePackage, resolution, orientation);
  return runtimePackage.index.visualOnlyStateCompositions[phase].map((component) => {
    const parsed = runtimePackage.componentsByName[component];
    const representation = parsed.manifest.representations.find((candidate) => candidate.resolution === resolution
      && candidate.texture_key.includes(`::${orientation}::`));
    if (representation === undefined) throw new Error(`Missing ${component} ${orientation} ${resolution} representation.`);
    return {
      component,
      representation,
      metadata: parsed.metadataByOrientation[orientation],
      displayScale: resolution === '1x' ? 1 : 0.5,
    };
  });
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
  const { unsupportedStates, visualOnlyStateCompositions } = parseStates(record.states);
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
    visualOnlyStateCompositions,
    getStateComposition: () => null,
  };
}

function parseBridgeBayAuthorityPointerSync(manifestValue: unknown, acceptanceValue: unknown): ParsedBridgeBayRuntimePackage['authoritySync'] {
  const manifest = object(manifestValue, 'Bridge Bay authority sync manifest');
  exactKeys(manifest, [
    'schema_version', 'record_type', 'status', 'stable_asset_id', 'package_revision', 'candidate_key', 'sync_revision',
    'historical_authority', 'canonical_authority', 'correction_chain', 'bridge_bay_authority',
    'predecessor_runtime_acceptance', 'unchanged_runtime_payload', 'authority_pointer', 'activation_rule', 'immutability',
  ], 'Bridge Bay authority sync manifest');
  literal(manifest.schema_version, 1, 'authority sync schema_version');
  literal(manifest.record_type, 'runtime-package-authority-pointer-sync-manifest', 'authority sync record_type');
  literal(manifest.status, 'validated-pointer-only-successor', 'authority sync status');
  literal(manifest.stable_asset_id, 'furniture/research-seat', 'authority sync stable_asset_id');
  literal(manifest.package_revision, BRIDGE_BAY_PACKAGE_REVISION, 'authority sync package_revision');
  literal(manifest.candidate_key, BRIDGE_BAY_PRIMARY_CANDIDATE_KEY, 'authority sync candidate_key');
  literal(manifest.sync_revision, 'authority-pointer-sync-r02c01', 'authority sync revision');

  const historical = object(manifest.historical_authority, 'historical_authority');
  exactKeys(historical, ['path', 'sha256', 'disposition'], 'historical_authority');
  literal(historical.sha256, '2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115', 'historical authority hash');
  literal(historical.disposition, 'preserved-invalid-YAML-history-do-not-edit', 'historical authority disposition');
  string(historical.path, 'historical authority path');

  const canonical = object(manifest.canonical_authority, 'canonical_authority');
  exactKeys(canonical, ['path', 'sha256', 'authority_revision', 'status'], 'canonical_authority');
  literal(canonical.sha256, '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928', 'canonical r02c01 authority hash');
  literal(canonical.authority_revision, 'r02c01', 'canonical authority revision');
  literal(canonical.status, 'active-production-authority', 'canonical authority status');
  string(canonical.path, 'canonical authority path');

  const correction = object(manifest.correction_chain, 'correction_chain');
  exactKeys(correction, ['approval', 'yaml_1_2_validation'], 'correction_chain');
  const approval = object(correction.approval, 'correction approval');
  exactKeys(approval, ['path', 'sha256'], 'correction approval');
  literal(approval.sha256, 'D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2', 'correction approval hash');
  string(approval.path, 'correction approval path');
  const validation = object(correction.yaml_1_2_validation, 'YAML 1.2 validation');
  exactKeys(validation, ['path', 'sha256', 'result', 'passed', 'failed'], 'YAML 1.2 validation');
  literal(validation.sha256, '3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990', 'YAML 1.2 validation hash');
  literal(validation.result, 'PASS', 'YAML 1.2 validation result');
  literal(validation.passed, 18, 'YAML 1.2 validation passed');
  literal(validation.failed, 0, 'YAML 1.2 validation failed');
  string(validation.path, 'YAML 1.2 validation path');

  const bridgeAuthority = object(manifest.bridge_bay_authority, 'bridge_bay_authority');
  exactKeys(bridgeAuthority, ['path', 'sha256'], 'bridge_bay_authority');
  literal(bridgeAuthority.sha256, '86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B', 'Bridge Bay authority hash');
  const predecessor = object(manifest.predecessor_runtime_acceptance, 'predecessor_runtime_acceptance');
  exactKeys(predecessor, ['path', 'sha256', 'disposition'], 'predecessor_runtime_acceptance');
  literal(predecessor.sha256, 'BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED', 'predecessor acceptance hash');
  const unchanged = object(manifest.unchanged_runtime_payload, 'unchanged_runtime_payload');
  exactKeys(unchanged, ['integrated_index_sha256', 'package_revision_unchanged', 'candidate_key_unchanged', 'texture_keys_unchanged', 'public_urls_unchanged', 'manifest_metadata_png_hashes_unchanged', 'payload_rebuild_required'], 'unchanged_runtime_payload');
  literal(unchanged.integrated_index_sha256, BRIDGE_BAY_RUNTIME_BOOTSTRAP.index.sha256, 'unchanged integrated index hash');
  for (const key of ['package_revision_unchanged', 'candidate_key_unchanged', 'texture_keys_unchanged', 'public_urls_unchanged', 'manifest_metadata_png_hashes_unchanged'] as const) literal(unchanged[key], true, `unchanged_runtime_payload.${key}`);
  literal(unchanged.payload_rebuild_required, false, 'payload_rebuild_required');
  const pointer = object(manifest.authority_pointer, 'authority_pointer');
  exactKeys(pointer, ['canonical_path', 'canonical_sha256', 'mapping_semantics'], 'authority_pointer');
  literal(pointer.canonical_sha256, canonical.sha256, 'authority pointer canonical hash');
  literal(pointer.mapping_semantics, 'compatibility-allowlist-not-individual-asset-assignment', 'authority pointer mapping semantics');
  string(pointer.canonical_path, 'authority pointer path');
  string(manifest.activation_rule, 'authority sync activation_rule');
  string(manifest.immutability, 'authority sync immutability');

  const acceptanceRecord = object(acceptanceValue, 'Bridge Bay authority sync acceptance');
  exactKeys(acceptanceRecord, [
    'schema_version', 'record_type', 'status', 'accepted_on', 'authority', 'stable_asset_id', 'package_revision',
    'candidate_key', 'sync_revision', 'sync_manifest', 'locked_chain', 'effects', 'historical_authority_disposition',
    'activation_rule', 'immutability',
  ], 'Bridge Bay authority sync acceptance');
  literal(acceptanceRecord.schema_version, 1, 'sync acceptance schema_version');
  literal(acceptanceRecord.record_type, 'runtime-package-authority-pointer-sync-acceptance', 'sync acceptance record_type');
  literal(acceptanceRecord.status, 'accepted', 'sync acceptance status');
  literal(acceptanceRecord.authority, 'runtime-package-promotion-authority', 'sync acceptance authority');
  literal(acceptanceRecord.stable_asset_id, 'furniture/research-seat', 'sync acceptance stable_asset_id');
  literal(acceptanceRecord.package_revision, BRIDGE_BAY_PACKAGE_REVISION, 'sync acceptance package_revision');
  literal(acceptanceRecord.candidate_key, BRIDGE_BAY_PRIMARY_CANDIDATE_KEY, 'sync acceptance candidate_key');
  literal(acceptanceRecord.sync_revision, 'authority-pointer-sync-r02c01', 'sync acceptance revision');
  string(acceptanceRecord.accepted_on, 'sync acceptance accepted_on');
  const manifestPointer = object(acceptanceRecord.sync_manifest, 'sync acceptance manifest pointer');
  exactKeys(manifestPointer, ['path', 'public_url', 'sha256'], 'sync acceptance manifest pointer');
  literal(manifestPointer.public_url, BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.manifest.url, 'sync manifest public URL');
  literal(manifestPointer.sha256, BRIDGE_BAY_RUNTIME_BOOTSTRAP.authoritySync.manifest.sha256, 'sync manifest hash');
  const expectedChain = new Map([
    ['predecessor-runtime-acceptance', 'BC9C14CF277E28C04C379D521EED3ECB0ADCEED9B384DA0D859EE425152A7EED'],
    ['canonical-production-material-authority', '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928'],
    ['authority-syntax-correction-approval', 'D371698B6207D7DBD7DE8E5081BA617D77CFF7FDEE817D4C16D16145CB1692F2'],
    ['authority-yaml-1.2-validation', '3EFAE2E1A6913AA73D36B3DDA53F4C53D9957B5194066BACF1AFCE46C8370990'],
    ['bridge-bay-active-authority', '86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B'],
  ]);
  const chain = array(acceptanceRecord.locked_chain, 'sync acceptance locked_chain');
  if (chain.length !== expectedChain.size) throw new Error('Sync acceptance must lock the exact r02c01 correction chain.');
  for (const value of chain) {
    const entry = object(value, 'sync acceptance chain entry');
    exactKeys(entry, ['role', 'path', 'sha256'], 'sync acceptance chain entry');
    const role = string(entry.role, 'sync chain role');
    const expectedHash = expectedChain.get(role);
    if (expectedHash === undefined || entry.sha256 !== expectedHash) throw new Error('Sync acceptance does not lock the canonical r02c01 correction chain.');
    expectedChain.delete(role);
  }
  if (expectedChain.size !== 0) throw new Error('Sync acceptance is missing the canonical r02c01 correction chain.');
  const effects = object(acceptanceRecord.effects, 'sync acceptance effects');
  exactKeys(effects, ['canonical_authority_pointer_updated', 'runtime_payload_rebuilt', 'runtime_payload_hashes_changed', 'texture_keys_changed', 'public_asset_urls_changed', 'geometry_origin_depth_shadow_changed', 'material_role_mapping_changed'], 'sync acceptance effects');
  literal(effects.canonical_authority_pointer_updated, true, 'canonical authority pointer update');
  for (const key of ['runtime_payload_rebuilt', 'runtime_payload_hashes_changed', 'texture_keys_changed', 'public_asset_urls_changed', 'geometry_origin_depth_shadow_changed', 'material_role_mapping_changed'] as const) literal(effects[key], false, `sync acceptance effects.${key}`);
  string(acceptanceRecord.historical_authority_disposition, 'historical authority disposition');
  string(acceptanceRecord.activation_rule, 'sync acceptance activation_rule');
  string(acceptanceRecord.immutability, 'sync acceptance immutability');
  return {
    syncRevision: 'authority-pointer-sync-r02c01',
    canonicalAuthoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
  };
}

function componentBootstrap(
  component: BridgeBayComponentName,
  stableAssetId: string,
  manifestSha256: string,
  metadataSha256: readonly [string, string],
  imageSha256: readonly [string, string, string, string],
): BridgeBayComponentBootstrap {
  const baseUrl = `/assets/runtime/${stableAssetId}/${BRIDGE_BAY_PACKAGE_REVISION}`;
  const fileStem = stableAssetId.replace('/', '_');
  return {
    component,
    stableAssetId,
    acceptance,
    manifest: {
      key: `runtime.package::${stableAssetId}::${BRIDGE_BAY_PACKAGE_REVISION}::manifest`,
      url: `${baseUrl}/${fileStem}_${BRIDGE_BAY_PACKAGE_REVISION}.manifest.json`,
      sha256: manifestSha256,
    },
    metadata: [
      { orientation: 'o000', key: `runtime.package::${stableAssetId}::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o000`, url: `${baseUrl}/${fileStem}_o000_${BRIDGE_BAY_PACKAGE_REVISION}.metadata.json`, sha256: metadataSha256[0] },
      { orientation: 'o090', key: `runtime.package::${stableAssetId}::${BRIDGE_BAY_PACKAGE_REVISION}::metadata::o090`, url: `${baseUrl}/${fileStem}_o090_${BRIDGE_BAY_PACKAGE_REVISION}.metadata.json`, sha256: metadataSha256[1] },
    ],
    images: [
      image(stableAssetId, baseUrl, fileStem, 'o000', '1x', imageSha256[0]),
      image(stableAssetId, baseUrl, fileStem, 'o000', '2x', imageSha256[1]),
      image(stableAssetId, baseUrl, fileStem, 'o090', '1x', imageSha256[2]),
      image(stableAssetId, baseUrl, fileStem, 'o090', '2x', imageSha256[3]),
    ],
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

function parseStates(value: unknown): {
  readonly unsupportedStates: readonly ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'];
  readonly visualOnlyStateCompositions: Readonly<Record<Exclude<BridgeBayVisualPhase, 'empty'>, readonly BridgeBayComponentName[]>>;
} {
  const expected = ['approach', 'pre_sit', 'sit_out', 'work', 'exit_sit', 'depart'] as const;
  const compositions = {} as Record<Exclude<BridgeBayVisualPhase, 'empty'>, readonly BridgeBayComponentName[]>;
  const entries = array(value, 'states');
  if (entries.length !== expected.length) throw new Error('states must preserve all six Bridge Bay states.');
  for (const [index, stateValue] of entries.entries()) {
    const state = object(stateValue, `states[${index}]`);
    exactKeys(state, ['state', 'frame', 'static_layer', 'chair_layer', 'assigned_workstation_character_layer', 'alpha_over_order', 'runtime_supported', 'production_visual_status'], `states[${index}]`);
    literal(state.state, expected[index], `states[${index}].state`);
    number(state.frame, `states[${index}].frame`); string(state.static_layer, 'state.static_layer'); string(state.chair_layer, 'state.chair_layer');
    string(state.assigned_workstation_character_layer, 'state.assigned_workstation_character_layer');
    const expectedComposition = expected[index] === 'work'
      ? ['work-static-visible', 'work-character-visible', 'work-chair-visible'] as const
      : ['static', `character-${expected[index]}`, 'chair-out'] as const;
    stringArray(state.alpha_over_order, expectedComposition, `states[${index}].alpha_over_order`);
    if (state.runtime_supported !== false) throw new Error(`${expected[index]} must remain runtime_supported=false until a new accepted package enables it.`);
    string(state.production_visual_status, 'state.production_visual_status');
    compositions[expected[index]] = expectedComposition;
  }
  return { unsupportedStates: expected, visualOnlyStateCompositions: compositions };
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
