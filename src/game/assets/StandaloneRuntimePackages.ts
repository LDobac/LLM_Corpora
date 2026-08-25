import {
  parseRuntimeAcceptance,
  parseRuntimeManifest,
  resolveRuntimeAssetFailure,
  type ParsedRuntimeManifest,
  type RuntimeAssetResolution,
  type RuntimeFilePointer,
  type RuntimeImagePointer,
  type RuntimeOcclusionAnchor,
  type RuntimeOrientationMetadata,
  type RuntimeShadowMetadata,
} from './RuntimeAssetContract';

export const STANDALONE_RUNTIME_PACKAGE_REGISTRY_KEY = 'standalone-runtime-packages';

const CANONICAL_R02C01_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';
const AUTHORITY_SEMANTICS = 'compatibility-allowlist-not-individual-asset-assignment' as const;

export interface StandaloneRuntimeBootstrap {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly acceptanceRevision: string;
  readonly payloadRevision: string;
  readonly logicalFootprint: readonly [number, number];
  readonly rotationPolicy: 'furniture-orientations' | 'fixed-o000';
  readonly authoritySemantics: typeof AUTHORITY_SEMANTICS;
  readonly acceptance: RuntimeFilePointer;
  readonly authoritySync: RuntimeFilePointer;
  readonly index: RuntimeFilePointer;
  readonly manifest: RuntimeFilePointer;
  readonly metadata: readonly (RuntimeFilePointer & { readonly orientation: 'o000' | 'o090' })[];
  readonly images: readonly StandaloneRuntimeImagePointer[];
}

export type StandaloneRuntimeImageLayer = 'body' | 'foreground-frame';

export interface StandaloneRuntimeImagePointer extends RuntimeImagePointer {
  readonly layer?: StandaloneRuntimeImageLayer;
}

export interface StandaloneRuntimePackageSource {
  readonly bootstrap: StandaloneRuntimeBootstrap;
  readonly acceptance: unknown;
  readonly manifest: unknown;
  readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', unknown>>;
}

export interface ParsedStandaloneRuntimePackage {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly payloadRevision: string;
  readonly rotationPolicy: StandaloneRuntimeBootstrap['rotationPolicy'];
  readonly authoritySemantics: typeof AUTHORITY_SEMANTICS;
  readonly manifest: ParsedStandaloneRuntimeManifest;
  readonly metadataByOrientation: Readonly<Record<'o000' | 'o090', StandaloneRuntimeOrientationMetadata>>;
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
  readonly visualKey?: string;
  readonly defaultResolution: RuntimeAssetResolution;
  readonly representations: readonly StandaloneRuntimeImagePointer[];
  readonly foregroundRepresentations: readonly StandaloneRuntimeImagePointer[];
  readonly layerCompositionOrder?: readonly ['body', 'mounted-servers', 'foreground-frame'];
}

export interface ParsedStandaloneRuntimePackages {
  readonly byVisualKey: Readonly<Record<string, ParsedStandaloneRuntimePackage>>;
}

export interface StandaloneRuntimePreloadPlan {
  readonly texts: readonly RuntimeFilePointer[];
  readonly images: readonly {
    readonly key: string;
    readonly url: string;
    readonly sha256: string;
    readonly binaryKey: string;
    readonly displayScale: number;
    readonly dimensions: readonly [number, number];
  }[];
}

const sofaBase = '/assets/runtime/furniture/sofa/c1-r02p02';
const coffeeBase = '/assets/runtime/furniture/coffee-machine/c2-b-r01p02';
const rackBase = '/assets/runtime/equipment/compact-rack/c3-b-r02p01';
const dataCenterHvacBase = '/assets/runtime/furniture/data-center-hvac/facility-fixture-r01';
const dataCenterVentBase = '/assets/runtime/furniture/data-center-vent/facility-fixture-r01';
const oceanSupportColumnBase = '/assets/runtime/furniture/ocean-support-column/facility-fixture-r01';

export const STANDALONE_RUNTIME_BOOTSTRAPS: readonly StandaloneRuntimeBootstrap[] = Object.freeze([
  bootstrap({
    visualKey: 'sofa', stableAssetId: 'furniture/sofa', acceptanceRevision: 'c1-r02p02c01', payloadRevision: 'c1-r02p02',
    logicalFootprint: [2, 2], rotationPolicy: 'furniture-orientations', base: sofaBase,
    acceptanceSha256: '14893804BF3F3B88CC16712D7C075F62E256C79B93BE57182EEB7C69A0ACD2BF',
    authoritySyncSha256: '5A75ACA5599E68CA12D9486DCEAE8F03AC06E7F91C6EEF7B719BC573C2BA8FF4',
    indexSha256: '59874591BB1B529FD62435CAA3CABC5AD83BE788D2E2919EADB74139FE0C938C',
    manifestSha256: 'B6B20CBA592DF951C44AC2ED1295FDB24CB5889A3C87C8A7A7505A965F4BFFF3',
    fileStem: 'furniture_sofa',
    metadataHashes: ['5B25A4725F500DAE42E256AFCC74A659E8034AD1CDB591AA2280DEC454080ECA', '0D2B5B3261CC8EA34A9408A8C523A8B17A257C5A93ECC7644A5B28F5D19836F2'],
    imageHashes: [
      'D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13',
      'B083B7556DCF668306F64BCEAECFD74BBEA953E794841E56BC0F7881FC1A9938',
      'D9B403D2AF3FB09569ECCD3154B53D6F161E1B02AB1E37C1B2B72F978ABC14E6',
      'ABA89B3057AC3FE79AA5D340305C1886191E851D84C0C5DD0FF6074A0FBCA074',
    ],
  }),
  bootstrap({
    visualKey: 'coffee-machine', stableAssetId: 'furniture/coffee-machine', acceptanceRevision: 'c2-b-r01p02', payloadRevision: 'c2-b-r01p02',
    logicalFootprint: [1, 1], rotationPolicy: 'furniture-orientations', base: coffeeBase,
    acceptanceSha256: '5D290C7F82A9825D641E037A027A20C7A798B76035326AC0058B7A4FE56E18E5',
    authoritySyncSha256: '52FCFD70537E0BA1189A1E0BB83974D21567E2869EB43FB4FACD7AF72B8B2111',
    indexSha256: 'D95EFBCBCFE31240E408DC560F0C2093F164C6ED033290F9612D3429BD6E3828',
    manifestSha256: 'FE090BDD3222B0D27B465B1EC118A5C4CB3E1FA5BA877DEE334BDD32348CB2EF',
    fileStem: 'furniture_coffee-machine',
    metadataHashes: ['356E2204FD9A3E6B8864F7C1265C0D3CAD59A514AE00B329261E10EB70E7E9D3', '7119729F8D3FEE32B1F49397E5673905D7E5765D48AC0C4F384E9745C58AEA08'],
    imageHashes: [
      'FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2',
      '380C53DC5DE31CD7DD65ADD812590E440242494A59822DCA9C115C685C0E54CD',
      '03838A036A45D46A800D47CF411B7EF3DDC1A7B3F9AE1040B5BE183D7040608F',
      '4E44A9F2D842A3BC1189C9C74515E8A5BF3D8D70354859D842F3ED8CC84E3F76',
    ],
  }),
  layeredCompactRackBootstrap({
    base: rackBase,
    acceptanceSha256: 'D3235CB496BE7636267BD8ED766F4FFE6742CE6F4BD03D8CA58B5DCFE4B80C27',
    authoritySyncSha256: '34B27C45285B4F2D1904A93C2E90B68DB46337E354595E5A9F9F54A0DB497346',
    indexSha256: '1EF92FC679C01790CC19A20399458BCD920A77F83D72E55C9C6A2FFAF04B7CDE',
    manifestSha256: '4E6F4F3768031B961F6BDDC389EC41DB1EF0D2A7B186607B15FE4B057FBA35AC',
    metadataHashes: ['18167D75149F6F8C6AF8C70C2C001172C85E32705D48EE066BF29B6326A81399', '76E9356B6D20448A00C8C691CA5B7AD7EC75E3366650601D74C6DC59F20E511F'],
    imageHashes: [
      '8AC544F4A72903ACA63A7128C4043DC11891E5E40D62CD322505FDD4890A5F77',
      '902EAC71417AD58F2A086CDFFA68347C263B8BF15DD90BBD72FB5150CCF23C39',
      '05506E389F7AFB7D233595938B9E72E67EAE5DC7F125235DCCD3F82A10942C1F',
      '5DF00C63001E87CAB0773173F9B47846D6E2741E01B49D4DEB07626E1352D9CD',
      'E1EAECF166FED99C7B05EB495E4F2E51CCBD95ACD080582CF679CE70804D2157',
      'DD7FBD7D8C09C82B50881B68C7FF016F5D3DF291170EE0F75BDE6DA0C9A4AE7C',
      '1ECDF7DE89123F0CA49EDB36275F7B29862DB7AA2971364623CF649768D23D21',
      'EB4D3A29B2A59A1FB803DCD75B1DD92CFE7085E95C5D6F46A890C3BB9DD8BE50',
    ],
  }),
  bootstrap({
    visualKey: 'data-center-hvac', stableAssetId: 'furniture/data-center-hvac', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
    logicalFootprint: [2, 1], rotationPolicy: 'fixed-o000', base: dataCenterHvacBase,
    acceptanceSha256: '52DE5D0135CCEED7D35CEAA6EBAE46A9F5908C31C494C52B8543E791E2EB9DA4',
    authoritySyncSha256: 'F67EF516AA0B32EA765896B25BBDEBA87161CE1FE8746A18846DD0B1864A6685',
    indexSha256: '2C3EAAA7756A8D2637D01F9B24FD45C4B60F8F6826FAEA84B5940E1231ACD571',
    manifestSha256: '6700F46745DF1738F9E74BD333CCA23A13406543CC242DC0ADC75CD9584A9059',
    fileStem: 'furniture_data-center-hvac',
    metadataHashes: ['C39D35F1F3968DB82B6CBD38F98980AE1B29D1808A20197A40C6B1EB0CCE05C4', '8BD5CA9C527922497611146D1921B531A2011FDA2905C6F99E8B3FEC7F5F42DB'],
    imageHashes: [
      'BDC60F6AF06FC8C432C1042369FC7E8F96A9593EE64459EABC48DC016FF2BA11',
      'F8806B87336CD6D922CA2C6955FFA2769CDA074C343287ACC0185DFBE91E6D10',
      'BDC60F6AF06FC8C432C1042369FC7E8F96A9593EE64459EABC48DC016FF2BA11',
      'F8806B87336CD6D922CA2C6955FFA2769CDA074C343287ACC0185DFBE91E6D10',
    ],
  }),
  bootstrap({
    visualKey: 'data-center-vent', stableAssetId: 'furniture/data-center-vent', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
    logicalFootprint: [1, 1], rotationPolicy: 'fixed-o000', base: dataCenterVentBase,
    acceptanceSha256: '8F8F7D43B5289AA5EBEE79699DC050A39082F6576D1D6349E2B5119BA5215E0B',
    authoritySyncSha256: '6C8C234583BE162CD7D66E8E2A26784757F543F8279C04B095CFA0E694002289',
    indexSha256: 'C033299D7EE6815CD6BA16CB8C598E63EDA2DCA49B6F2190FB58DB2983CC0808',
    manifestSha256: '9607D384E4B6D0F90883466FA000831FE68CB3E02F8165F176676B1E67038EFE',
    fileStem: 'furniture_data-center-vent',
    metadataHashes: ['02B35094B54B7EC216F3F25927E5A7E3919421F96BE9BA1DB7F0DBD587A0C76D', 'B3A4BB673577EE2443A47C3A9030CC9DC183C17C483D52DB6A724BF4A2BCF148'],
    imageHashes: [
      '7FE078C3627935D1E461FA563FA0AB49DC6145FFF22D34459A8F9F0214049F55',
      '3D7886C2E67D1EFD174FF0EF567A9EE2EBC17C70F520451883A1D69F1B67EFBC',
      '7FE078C3627935D1E461FA563FA0AB49DC6145FFF22D34459A8F9F0214049F55',
      '3D7886C2E67D1EFD174FF0EF567A9EE2EBC17C70F520451883A1D69F1B67EFBC',
    ],
  }),
  bootstrap({
    visualKey: 'ocean-support-column', stableAssetId: 'furniture/ocean-support-column', acceptanceRevision: 'facility-fixture-r01', payloadRevision: 'facility-fixture-r01',
    logicalFootprint: [1, 1], rotationPolicy: 'fixed-o000', base: oceanSupportColumnBase,
    acceptanceSha256: '85EFB2262F2CCCE662D30E18F1681E5D560B4D959F0FF9B07D3F49FD1045299B',
    authoritySyncSha256: '27FF9AF7B5FBBEE3104ABC0533602F00CA80F512ED3CB2EEF07289B01AC7037A',
    indexSha256: 'F0D97644E067140061EC26641DCC786191FD243EDEB5C234F5DA9FD8454ACC58',
    manifestSha256: '8A1B70E9255ECA549C67A9C92282825159A363A2B41837782C2DEE8DA84C497E',
    fileStem: 'furniture_ocean-support-column',
    metadataHashes: ['9E79701730BEB4EB2E2153E785F09C9B3727FE0C793A98CA0CEC7684B2044B85', '583933E69D5D7D0416ED5E3AEDC6ED64B78C2E061320AB55E74847CBEEE50200'],
    imageHashes: [
      '22CF5B484837319FC7E2C3DFE94EC900C1E27710344C81094932D0CBA8729A11',
      '7CD79F47FCA8EC21F74B8EA2B927E4EB19E9177994EF9CADBEB1A0B588681D64',
      '22CF5B484837319FC7E2C3DFE94EC900C1E27710344C81094932D0CBA8729A11',
      '7CD79F47FCA8EC21F74B8EA2B927E4EB19E9177994EF9CADBEB1A0B588681D64',
    ],
  }),
]);

export function createStandaloneRuntimePreloadPlan(
  bootstraps: readonly StandaloneRuntimeBootstrap[],
  resolution: RuntimeAssetResolution,
): StandaloneRuntimePreloadPlan {
  const stableIds = new Set<string>();
  const textKeys = new Set<string>();
  const textureKeys = new Set<string>();
  const urls = new Set<string>();
  const texts: RuntimeFilePointer[] = [];
  const images: StandaloneRuntimePreloadPlan['images'][number][] = [];
  for (const item of bootstraps) {
    if (stableIds.has(item.stableAssetId)) throw new Error(`Standalone runtime supersession collision for stable asset '${item.stableAssetId}'.`);
    stableIds.add(item.stableAssetId);
    for (const pointer of [item.acceptance, item.authoritySync, item.index, item.manifest, ...item.metadata]) {
      if (textKeys.has(pointer.key)) throw new Error(`Runtime text key collision '${pointer.key}'.`);
      if (urls.has(pointer.url)) throw new Error(`Runtime URL collision '${pointer.url}'.`);
      if (pointer.url.includes('master')) throw new Error('Authoring masters are forbidden in runtime preload plans.');
      textKeys.add(pointer.key);
      urls.add(pointer.url);
      texts.push(pointer);
    }
    const orientations = item.rotationPolicy === 'fixed-o000' ? ['o000'] : ['o000', 'o090'];
    for (const image of item.images.filter((candidate) => candidate.resolution === resolution && orientations.some((orientation) => candidate.texture_key.includes(`::${orientation}::`)))) {
      if (textureKeys.has(image.texture_key)) throw new Error(`Runtime texture key collision '${image.texture_key}'.`);
      if (urls.has(image.public_url)) throw new Error(`Runtime URL collision '${image.public_url}'.`);
      if (image.public_url.includes('master')) throw new Error('Authoring masters are forbidden in runtime preload plans.');
      textureKeys.add(image.texture_key);
      urls.add(image.public_url);
      images.push({
        key: image.texture_key,
        url: image.public_url,
        sha256: image.sha256,
        binaryKey: `${image.texture_key}::sha256`,
        displayScale: 1 / image.pixel_scale,
        dimensions: image.dimensions,
      });
    }
  }
  return { texts, images };
}

export function parseStandaloneRuntimePackages(sources: readonly StandaloneRuntimePackageSource[]): ParsedStandaloneRuntimePackages {
  const byVisualKey: Record<string, ParsedStandaloneRuntimePackage> = {};
  const stableIds = new Set<string>();
  for (const source of sources) {
    const bootstrap = source.bootstrap;
    if (byVisualKey[bootstrap.visualKey] !== undefined || stableIds.has(bootstrap.stableAssetId)) throw new Error(`Duplicate standalone runtime package '${bootstrap.stableAssetId}'.`);
    stableIds.add(bootstrap.stableAssetId);
    const acceptance = parseRuntimeAcceptance(source.acceptance);
    if (acceptance.stableAssetId !== bootstrap.stableAssetId || acceptance.packageRevision !== bootstrap.acceptanceRevision) {
      throw new Error(`Successor acceptance identity mismatch for '${bootstrap.stableAssetId}'.`);
    }
    requireAcceptanceHash(acceptance.lockedFiles, CANONICAL_R02C01_SHA256, 'canonical r02c01 authority');
    requireAcceptanceHash(acceptance.lockedFiles, bootstrap.authoritySync.sha256, 'authority sync');
    requireAcceptanceHash(acceptance.lockedFiles, bootstrap.index.sha256, 'runtime index');
    requireAcceptanceHash(acceptance.lockedFiles, bootstrap.manifest.sha256, 'runtime manifest');

    const manifest = isLayeredStandaloneManifest(source.manifest)
      ? parseLayeredRackManifest(source.manifest, bootstrap)
      : normalizeLegacyManifest(parseRuntimeManifest(source.manifest));
    if (manifest.stableAssetId !== bootstrap.stableAssetId || manifest.packageRevision !== bootstrap.payloadRevision) {
      throw new Error(`Immutable payload identity mismatch for '${bootstrap.stableAssetId}'.`);
    }
    const manifestImages = [...manifest.representations, ...manifest.foregroundRepresentations];
    if (manifestImages.length !== bootstrap.images.length || manifestImages.some((representation) => !bootstrap.images.some((image) => sameImagePointer(image, representation)))) {
      throw new Error(`Manifest representations for '${bootstrap.stableAssetId}' do not match the accepted bootstrap.`);
    }

    const o000 = parseStandaloneMetadata(source.metadataByOrientation.o000, 'o000', manifest);
    const o090 = parseStandaloneMetadata(source.metadataByOrientation.o090, 'o090', manifest);
    for (const metadata of [o000, o090]) {
      if (metadata.stableAssetId !== bootstrap.stableAssetId || metadata.packageRevision !== bootstrap.payloadRevision || metadata.candidateKey !== manifest.candidateKey) {
        throw new Error(`Metadata identity mismatch for '${bootstrap.stableAssetId}'.`);
      }
      if (metadata.logicalFootprint[0] !== bootstrap.logicalFootprint[0] || metadata.logicalFootprint[1] !== bootstrap.logicalFootprint[1]) {
        throw new Error(`${metadata.orientation} logical footprint does not match the accepted package.`);
      }
    }
    assertLayeredRackMetadataMatchesManifest(manifest, { o000, o090 });
    byVisualKey[bootstrap.visualKey] = {
      visualKey: bootstrap.visualKey,
      stableAssetId: bootstrap.stableAssetId,
      payloadRevision: bootstrap.payloadRevision,
      rotationPolicy: bootstrap.rotationPolicy,
      authoritySemantics: bootstrap.authoritySemantics,
      manifest,
      metadataByOrientation: { o000, o090 },
    };
  }
  return { byVisualKey };
}

export function resolveStandaloneRuntimeProjection(
  packages: ParsedStandaloneRuntimePackages,
  visualKey: string,
  requestedOrientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
): {
  readonly orientation: 'o000' | 'o090';
  readonly representation: StandaloneRuntimeImagePointer;
  readonly metadata: StandaloneRuntimeOrientationMetadata;
  readonly rackMount?: StandaloneRackMountMetadata;
  readonly displayScale: number;
} {
  const runtimePackage = packages.byVisualKey[visualKey];
  if (runtimePackage === undefined) throw new Error(`No accepted standalone runtime package for '${visualKey}'.`);
  const orientation = runtimePackage.rotationPolicy === 'fixed-o000' ? 'o000' : requestedOrientation;
  const representation = runtimePackage.manifest.representations.find((image) => image.texture_key.endsWith(`::${orientation}::${resolution}`));
  const layeredRepresentation = runtimePackage.manifest.representations.find((image) => (
    image.texture_key.endsWith(`::${orientation}::body::${resolution}`)
  ));
  const resolvedRepresentation = representation ?? layeredRepresentation;
  if (resolvedRepresentation === undefined) throw new Error(`Missing ${orientation} ${resolution} body representation for '${visualKey}'.`);
  return {
    orientation,
    representation: resolvedRepresentation,
    metadata: runtimePackage.metadataByOrientation[orientation],
    rackMount: runtimePackage.metadataByOrientation[orientation].rackMount,
    displayScale: 1 / resolvedRepresentation.pixel_scale,
  };
}

export function resolveStandaloneRackForegroundProjection(
  packages: ParsedStandaloneRuntimePackages,
  visualKey: string,
  requestedOrientation: 'o000' | 'o090',
  resolution: RuntimeAssetResolution,
): {
  readonly orientation: 'o000' | 'o090';
  readonly representation: StandaloneRuntimeImagePointer;
  readonly displayScale: number;
} {
  const runtimePackage = packages.byVisualKey[visualKey];
  if (runtimePackage === undefined) throw new Error(`No accepted standalone runtime package for '${visualKey}'.`);
  const orientation = runtimePackage.rotationPolicy === 'fixed-o000' ? 'o000' : requestedOrientation;
  const representation = runtimePackage.manifest.foregroundRepresentations.find((image) => (
    image.texture_key.endsWith(`::${orientation}::foreground-frame::${resolution}`)
  ));
  if (representation === undefined) {
    throw new Error(`Standalone rack '${visualKey}' is missing its ${orientation} ${resolution} foreground frame.`);
  }
  return { orientation, representation, displayScale: 1 / representation.pixel_scale };
}

export function resolveStandaloneRuntimeFailure(options: { readonly production: boolean; readonly explicitDevelopmentFallback: boolean }): 'fail-closed' | 'graphics-fallback' {
  return resolveRuntimeAssetFailure(options);
}

function layeredCompactRackBootstrap(input: {
  readonly base: string;
  readonly acceptanceSha256: string;
  readonly authoritySyncSha256: string;
  readonly indexSha256: string;
  readonly manifestSha256: string;
  readonly metadataHashes: readonly [string, string];
  readonly imageHashes: readonly [string, string, string, string, string, string, string, string];
}): StandaloneRuntimeBootstrap {
  const stableAssetId = 'equipment/compact-rack';
  const visualKey = 'compact-rack';
  const revision = 'c3-b-r02p01';
  const prefix = `standalone.runtime::${stableAssetId}::${revision}`;
  const fileStem = 'equipment_compact-rack';
  const metadata = (['o000', 'o090'] as const).map((orientation, index) => ({
    orientation,
    key: `${prefix}::metadata::${orientation}`,
    url: `${input.base}/${fileStem}_${orientation}_${revision}.metadata.json`,
    sha256: input.metadataHashes[index],
  }));
  const images = (['o000', 'o090'] as const).flatMap((orientation, orientationIndex) => (
    (['body', 'foreground-frame'] as const).flatMap((layer, layerIndex) => (
      (['1x', '2x'] as const).map((resolution, resolutionIndex): StandaloneRuntimeImagePointer => {
        const pixelScale = resolution === '1x' ? 1 : 2;
        const hashIndex = orientationIndex * 4 + layerIndex * 2 + resolutionIndex;
        return {
          layer,
          resolution,
          pixel_scale: pixelScale,
          texture_key: `llm.asset::${stableAssetId}::${revision}::${orientation}::${layer}::${resolution}`,
          public_url: `${input.base}/${fileStem}_${orientation}_${revision}_${layer.replace('-', '_')}_${resolution}.png`,
          sha256: input.imageHashes[hashIndex],
          dimensions: resolution === '1x' ? [256, 205] : [512, 410],
        };
      })
    ))
  ));
  return Object.freeze({
    visualKey,
    stableAssetId,
    acceptanceRevision: revision,
    payloadRevision: revision,
    logicalFootprint: [1, 1] as const,
    rotationPolicy: 'furniture-orientations',
    authoritySemantics: AUTHORITY_SEMANTICS,
    acceptance: { key: `${prefix}::acceptance`, url: `${input.base}/acceptance.json`, sha256: input.acceptanceSha256 },
    authoritySync: { key: `${prefix}::authority-sync`, url: `${input.base}/authority-sync.json`, sha256: input.authoritySyncSha256 },
    index: { key: `${prefix}::index`, url: `${input.base}/runtime-index.json`, sha256: input.indexSha256 },
    manifest: { key: `${prefix}::manifest`, url: `${input.base}/manifest.json`, sha256: input.manifestSha256 },
    metadata,
    images,
  });
}

function bootstrap(input: {
  readonly visualKey: string;
  readonly stableAssetId: string;
  readonly acceptanceRevision: string;
  readonly payloadRevision: string;
  readonly logicalFootprint: readonly [number, number];
  readonly rotationPolicy: StandaloneRuntimeBootstrap['rotationPolicy'];
  readonly base: string;
  readonly acceptanceSha256: string;
  readonly authoritySyncSha256: string;
  readonly indexSha256: string;
  readonly manifestSha256: string;
  readonly fileStem: string;
  readonly metadataHashes: readonly [string, string];
  readonly imageHashes: readonly [string, string, string, string];
}): StandaloneRuntimeBootstrap {
  const prefix = `standalone.runtime::${input.stableAssetId}::${input.payloadRevision}`;
  const metadata = (['o000', 'o090'] as const).map((orientation, index) => ({
    orientation,
    key: `${prefix}::metadata::${orientation}`,
    url: `${input.base}/${input.fileStem}_${orientation}_${input.payloadRevision}.metadata.json`,
    sha256: input.metadataHashes[index],
  }));
  const images = (['o000', 'o090'] as const).flatMap((orientation, orientationIndex) => (
    (['1x', '2x'] as const).map((resolution, resolutionIndex) => {
      const pixelScale = resolution === '1x' ? 1 : 2;
      return {
        resolution,
        pixel_scale: pixelScale,
        texture_key: `llm.asset::${input.stableAssetId}::${input.payloadRevision}::${orientation}::${resolution}`,
        public_url: `${input.base}/${input.fileStem}_${orientation}_${input.payloadRevision}_${resolution}.png`,
        sha256: input.imageHashes[orientationIndex * 2 + resolutionIndex],
        dimensions: resolution === '1x' ? [256, 205] : [512, 410],
      } as RuntimeImagePointer;
    })
  ));
  return Object.freeze({
    visualKey: input.visualKey,
    stableAssetId: input.stableAssetId,
    acceptanceRevision: input.acceptanceRevision,
    payloadRevision: input.payloadRevision,
    logicalFootprint: input.logicalFootprint,
    rotationPolicy: input.rotationPolicy,
    authoritySemantics: AUTHORITY_SEMANTICS,
    acceptance: { key: `${prefix}::acceptance`, url: `${input.base}/acceptance.json`, sha256: input.acceptanceSha256 },
    authoritySync: { key: `${prefix}::authority-sync`, url: `${input.base}/authority-sync.json`, sha256: input.authoritySyncSha256 },
    index: { key: `${prefix}::index`, url: `${input.base}/runtime-index.json`, sha256: input.indexSha256 },
    manifest: { key: `${prefix}::manifest`, url: `${input.base}/manifest.json`, sha256: input.manifestSha256 },
    metadata,
    images,
  });
}

function isLayeredStandaloneManifest(value: unknown): boolean {
  return object(value, 'manifest').schema_version === '1.1.0';
}

function normalizeLegacyManifest(manifest: ParsedRuntimeManifest): ParsedStandaloneRuntimeManifest {
  return {
    ...manifest,
    representations: manifest.representations,
    foregroundRepresentations: [],
  };
}

function parseLayeredRackManifest(
  value: unknown,
  bootstrap: StandaloneRuntimeBootstrap,
): ParsedStandaloneRuntimeManifest {
  const record = object(value, 'layered rack manifest');
  exactKeys(record, [
    'schema_version', 'record_type', 'stable_asset_id', 'visual_key', 'package_revision', 'candidate_key',
    'status', 'logical_pixel_unit', 'tile_basis_1x', 'logical_footprint', 'default_resolution',
    'master_runtime_allowed', 'layer_composition_order', 'orientations',
  ], 'layered rack manifest');
  literal(record.schema_version, '1.1.0', 'layered rack manifest.schema_version');
  literal(record.record_type, 'runtime-package-manifest', 'layered rack manifest.record_type');
  literal(record.stable_asset_id, bootstrap.stableAssetId, 'layered rack manifest.stable_asset_id');
  literal(record.visual_key, bootstrap.visualKey, 'layered rack manifest.visual_key');
  literal(record.package_revision, bootstrap.payloadRevision, 'layered rack manifest.package_revision');
  const candidateKey = nonEmptyString(record.candidate_key, 'layered rack manifest.candidate_key');
  literal(candidateKey, `${bootstrap.stableAssetId}.${bootstrap.payloadRevision}`, 'layered rack manifest.candidate_key');
  literal(record.status, 'accepted', 'layered rack manifest.status');
  literal(record.logical_pixel_unit, '1x-pixel', 'layered rack manifest.logical_pixel_unit');
  if (JSON.stringify(record.tile_basis_1x) !== '[64,32]') throw new Error('Layered rack manifest must preserve the 64x32 tile basis.');
  const logicalFootprint = positiveIntegerTuple(record.logical_footprint, 'layered rack manifest.logical_footprint');
  if (!closePoint(logicalFootprint, bootstrap.logicalFootprint)) throw new Error('Layered rack manifest logical footprint does not match its bootstrap.');
  literal(record.default_resolution, '1x', 'layered rack manifest.default_resolution');
  literal(record.master_runtime_allowed, false, 'layered rack manifest.master_runtime_allowed');
  const layerCompositionOrder = parseLayerCompositionOrder(record.layer_composition_order, 'layered rack manifest.layer_composition_order');

  const orientationValues = array(record.orientations, 'layered rack manifest.orientations');
  if (orientationValues.length !== 2) throw new Error('Layered rack manifest must provide exactly o000 and o090.');
  const representations: StandaloneRuntimeImagePointer[] = [];
  const foregroundRepresentations: StandaloneRuntimeImagePointer[] = [];
  const found = new Set<string>();
  for (const [index, value] of orientationValues.entries()) {
    const orientationRecord = object(value, `layered rack manifest.orientations[${index}]`);
    exactKeys(orientationRecord, ['orientation', 'metadata_public_url', 'representations', 'foreground_representations'], `layered rack manifest.orientations[${index}]`);
    const orientation = nonEmptyString(orientationRecord.orientation, `layered rack manifest.orientations[${index}].orientation`);
    if (orientation !== 'o000' && orientation !== 'o090') throw new Error(`Layered rack manifest orientation '${orientation}' is unsupported.`);
    if (found.has(orientation)) throw new Error(`Duplicate layered rack orientation '${orientation}'.`);
    found.add(orientation);
    const expectedMetadataUrl = bootstrap.metadata.find((pointer) => pointer.orientation === orientation)?.url;
    literal(orientationRecord.metadata_public_url, expectedMetadataUrl, `layered rack ${orientation} metadata_public_url`);
    representations.push(...parseLayeredRepresentations(
      orientationRecord.representations,
      bootstrap.stableAssetId,
      bootstrap.payloadRevision,
      orientation,
      'body',
    ));
    foregroundRepresentations.push(...parseLayeredRepresentations(
      orientationRecord.foreground_representations,
      bootstrap.stableAssetId,
      bootstrap.payloadRevision,
      orientation,
      'foreground-frame',
    ));
  }
  for (const orientation of ['o000', 'o090'] as const) {
    if (!found.has(orientation)) throw new Error(`Layered rack manifest is missing ${orientation}.`);
  }
  return {
    schemaVersion: '1.1.0',
    stableAssetId: bootstrap.stableAssetId,
    visualKey: bootstrap.visualKey,
    packageRevision: bootstrap.payloadRevision,
    candidateKey,
    defaultResolution: '1x',
    representations,
    foregroundRepresentations,
    layerCompositionOrder,
  };
}

function parseLayeredRepresentations(
  value: unknown,
  stableAssetId: string,
  packageRevision: string,
  orientation: 'o000' | 'o090',
  layer: StandaloneRuntimeImageLayer,
): readonly StandaloneRuntimeImagePointer[] {
  const values = array(value, `${orientation}.${layer} representations`);
  if (values.length !== 2) throw new Error(`${orientation} ${layer} must provide exactly 1x and 2x representations.`);
  const parsed = values.map((entry, index) => {
    const record = object(entry, `${orientation}.${layer}[${index}]`);
    exactKeys(record, ['layer', 'resolution', 'pixel_scale', 'texture_key', 'public_url', 'sha256', 'dimensions'], `${orientation}.${layer}[${index}]`);
    literal(record.layer, layer, `${orientation}.${layer}[${index}].layer`);
    const resolutionValue = nonEmptyString(record.resolution, `${orientation}.${layer}[${index}].resolution`);
    if (resolutionValue !== '1x' && resolutionValue !== '2x') throw new Error(`Unsupported layered rack resolution '${resolutionValue}'.`);
    const resolution: RuntimeAssetResolution = resolutionValue;
    const pixelScale = integer(record.pixel_scale, `${orientation}.${layer}[${index}].pixel_scale`);
    const expectedScale = resolution === '1x' ? 1 : 2;
    if (pixelScale !== expectedScale) throw new Error(`${orientation} ${layer} ${resolution} pixel scale must be ${expectedScale}.`);
    const textureKey = nonEmptyString(record.texture_key, `${orientation}.${layer}[${index}].texture_key`);
    const expectedTextureKey = `llm.asset::${stableAssetId}::${packageRevision}::${orientation}::${layer}::${resolution}`;
    if (textureKey !== expectedTextureKey) throw new Error(`Invalid layered rack texture key '${textureKey}'.`);
    const publicUrl = nonEmptyString(record.public_url, `${orientation}.${layer}[${index}].public_url`);
    if (!publicUrl.startsWith('/assets/runtime/') || publicUrl.includes('..') || publicUrl.includes('master')) {
      throw new Error(`Invalid layered rack public URL '${publicUrl}'.`);
    }
    const dimensions = positiveIntegerTuple(record.dimensions, `${orientation}.${layer}[${index}].dimensions`);
    const expectedDimensions: readonly [number, number] = resolution === '1x' ? [256, 205] : [512, 410];
    if (!closePoint(dimensions, expectedDimensions)) {
      throw new Error(`${orientation} ${layer} ${resolution} must use the full rack canvas.`);
    }
    return {
      layer,
      resolution,
      pixel_scale: pixelScale as 1 | 2,
      texture_key: textureKey,
      public_url: publicUrl,
      sha256: uppercaseSha256(record.sha256, `${orientation}.${layer}[${index}].sha256`),
      dimensions,
    };
  });
  if (!parsed.some((entry) => entry.resolution === '1x') || !parsed.some((entry) => entry.resolution === '2x')) {
    throw new Error(`${orientation} ${layer} must provide both 1x and 2x representations.`);
  }
  return parsed;
}

function parseLayerCompositionOrder(
  value: unknown,
  label: string,
): readonly ['body', 'mounted-servers', 'foreground-frame'] {
  if (JSON.stringify(value) !== '["body","mounted-servers","foreground-frame"]') {
    throw new Error(`${label} must be body, mounted-servers, foreground-frame.`);
  }
  return ['body', 'mounted-servers', 'foreground-frame'];
}

function parseStandaloneMetadata(
  value: unknown,
  expectedOrientation: 'o000' | 'o090',
  manifest: ParsedStandaloneRuntimeManifest,
): StandaloneRuntimeOrientationMetadata {
  const record = object(value, `metadata.${expectedOrientation}`);
  const layeredRack = manifest.schemaVersion === '1.1.0';
  exactKeys(record, layeredRack ? [
    'schema_version', 'record_type', 'stable_asset_id', 'visual_key', 'package_revision', 'candidate_key', 'orientation',
    'logical_footprint', 'canvas_pixels_1x', 'pixel_authoritative_origin_1x', 'runtime_footprint_polygon_1x',
    'ground_contact', 'alpha_geometry', 'depth_anchor', 'occlusion', 'shadow', 'axis_mapping', 'rack_mount',
    'layer_composition', 'source_metadata',
  ] : [
    'schema_version', 'record_type', 'stable_asset_id', 'package_revision', 'candidate_key', 'orientation',
    'logical_footprint', 'canvas_pixels_1x', 'pixel_authoritative_origin_1x', 'runtime_footprint_polygon_1x',
    'ground_contact', 'alpha_geometry', 'depth_anchor', 'occlusion', 'shadow', 'axis_mapping', 'source_metadata',
  ], `metadata.${expectedOrientation}`);
  literal(record.schema_version, '1.0.0', 'metadata.schema_version');
  literal(record.record_type, 'runtime-orientation-metadata', 'metadata.record_type');
  literal(record.orientation, expectedOrientation, 'metadata.orientation');
  const stableAssetId = nonEmptyString(record.stable_asset_id, 'metadata.stable_asset_id');
  const packageRevision = nonEmptyString(record.package_revision, 'metadata.package_revision');
  const candidateKey = nonEmptyString(record.candidate_key, 'metadata.candidate_key');
  const logicalFootprint = positiveIntegerTuple(record.logical_footprint, 'metadata.logical_footprint');
  const canvasPixels1x = positiveIntegerTuple(record.canvas_pixels_1x, 'metadata.canvas_pixels_1x');
  if (canvasPixels1x[0] !== 256 || canvasPixels1x[1] !== 205) throw new Error('Standalone runtime canvas must be 256x205 at 1x.');
  const pixelAuthoritativeOrigin1x = point(record.pixel_authoritative_origin_1x, 'metadata.pixel_authoritative_origin_1x');
  const runtimeFootprintPolygon1x = points(record.runtime_footprint_polygon_1x, 4, 'metadata.runtime_footprint_polygon_1x');
  if (runtimeFootprintPolygon1x.length !== 4) throw new Error('metadata.runtime_footprint_polygon_1x must contain exactly four points.');
  validateFootprintPolygon(pixelAuthoritativeOrigin1x, logicalFootprint, runtimeFootprintPolygon1x);
  parseGroundContact(record.ground_contact);
  const alpha = parseAlphaGeometry(record.alpha_geometry, canvasPixels1x);
  const depthAnchorPixels1x = parseDepthAnchor(record.depth_anchor);
  const anchor = parseSingleOcclusionAnchor(record.occlusion);
  if (!closePoint(anchor.pixels1x, depthAnchorPixels1x)) throw new Error('Occlusion anchor must match the depth anchor.');
  const shadow = parseS2Shadow(record.shadow);
  parseAxisMapping(record.axis_mapping);
  parseSourceMetadata(record.source_metadata, layeredRack);
  const rackMount = layeredRack
    ? parseStandaloneRackMount(record.rack_mount, pixelAuthoritativeOrigin1x, canvasPixels1x)
    : undefined;
  if (layeredRack) {
    literal(record.visual_key, manifest.visualKey, 'metadata.visual_key');
    parseMetadataLayerComposition(record.layer_composition, manifest, expectedOrientation);
  }
  return {
    stableAssetId,
    packageRevision,
    candidateKey,
    orientation: expectedOrientation,
    logicalFootprint,
    canvasPixels1x,
    pixelAuthoritativeOrigin1x,
    runtimeFootprintPolygon1x,
    visibleBoundsPixels1x: alpha.visibleBoundsPixels1x,
    hitPolygonPixels1x: alpha.hitPolygonPixels1x,
    depthAnchorPixels1x,
    occlusion: { strategy: 'single-anchor', anchors: [anchor] },
    shadow,
    ...(rackMount === undefined ? {} : { rackMount }),
  };
}

function parseGroundContact(value: unknown): void {
  const record = object(value, 'ground_contact');
  exactKeys(record, ['plane_z_bu', 'footprint_center_pixels_1x', 'physical_support_count', 'all_supports_inside_footprint'], 'ground_contact');
  literal(record.plane_z_bu, 0, 'ground_contact.plane_z_bu');
  point(record.footprint_center_pixels_1x, 'ground_contact.footprint_center_pixels_1x');
  if (integer(record.physical_support_count, 'ground_contact.physical_support_count') < 1) throw new Error('Ground contact requires physical support.');
  literal(record.all_supports_inside_footprint, true, 'ground_contact.all_supports_inside_footprint');
}

function parseAlphaGeometry(value: unknown, canvas: readonly [number, number]): {
  readonly visibleBoundsPixels1x: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly hitPolygonPixels1x: readonly (readonly [number, number])[];
} {
  const record = object(value, 'alpha_geometry');
  exactKeys(record, ['visible_bounds_1x', 'opaque_bounds_1x', 'hit_polygon_pixels_1x', 'visible_threshold', 'opaque_threshold', 'transparent_rgb'], 'alpha_geometry');
  const visibleBoundsPixels1x = parseBounds(record.visible_bounds_1x, canvas, 'alpha_geometry.visible_bounds_1x');
  parseBounds(record.opaque_bounds_1x, canvas, 'alpha_geometry.opaque_bounds_1x');
  literal(record.visible_threshold, 1, 'alpha_geometry.visible_threshold');
  literal(record.opaque_threshold, 128, 'alpha_geometry.opaque_threshold');
  const transparent = array(record.transparent_rgb, 'alpha_geometry.transparent_rgb');
  if (transparent.length !== 3 || transparent.some((entry) => entry !== 0)) throw new Error('Transparent RGB must be [0,0,0].');
  return {
    visibleBoundsPixels1x,
    hitPolygonPixels1x: points(record.hit_polygon_pixels_1x, 3, 'alpha_geometry.hit_polygon_pixels_1x'),
  };
}

function parseDepthAnchor(value: unknown): readonly [number, number] {
  const record = object(value, 'depth_anchor');
  exactKeys(record, ['reference', 'object', 'pixels_1x'], 'depth_anchor');
  literal(record.reference, 'physical-ground-support-with-maximum-grid-x-plus-y', 'depth_anchor.reference');
  nonEmptyString(record.object, 'depth_anchor.object');
  return point(record.pixels_1x, 'depth_anchor.pixels_1x');
}

function parseSingleOcclusionAnchor(value: unknown): RuntimeOcclusionAnchor {
  const record = object(value, 'occlusion');
  exactKeys(record, ['strategy', 'anchors'], 'occlusion');
  literal(record.strategy, 'single-anchor', 'occlusion.strategy');
  const anchors = array(record.anchors, 'occlusion.anchors');
  if (anchors.length !== 1) throw new Error('Standalone runtime occlusion requires exactly one anchor.');
  const anchor = object(anchors[0], 'occlusion.anchor');
  exactKeys(anchor, ['id', 'pixels_1x'], 'occlusion.anchor');
  return { id: nonEmptyString(anchor.id, 'occlusion.anchor.id'), pixels1x: point(anchor.pixels_1x, 'occlusion.anchor.pixels_1x') };
}

function parseS2Shadow(value: unknown): RuntimeShadowMetadata {
  const record = object(value, 'shadow');
  exactKeys(record, ['enabled', 'shape', 'center_pixels_1x', 'radius_pixels_1x', 'soft_radius_pixels_1x', 'alpha', 'color_srgb', 'blend_mode', 'ring_count', 'baked_into_body_png'], 'shadow');
  if (typeof record.enabled !== 'boolean') throw new Error('shadow.enabled must be boolean.');
  literal(record.shape, 'ellipse', 'shadow.shape');
  literal(record.color_srgb, '#0B1722', 'shadow.color_srgb');
  literal(record.blend_mode, 'normal-source-over', 'shadow.blend_mode');
  literal(record.ring_count, 8, 'shadow.ring_count');
  if (record.baked_into_body_png !== false) throw new Error('S2 shadow cannot be baked into the runtime body PNG.');
  const alpha = finiteNumber(record.alpha, 'shadow.alpha');
  if (alpha < 0 || alpha > 1) throw new Error('shadow.alpha must be between zero and one.');
  const softRadiusPixels1x = finiteNumber(record.soft_radius_pixels_1x, 'shadow.soft_radius_pixels_1x');
  if (softRadiusPixels1x < 0) throw new Error('shadow.soft_radius_pixels_1x must be zero or greater.');
  return {
    enabled: record.enabled,
    centerPixels1x: point(record.center_pixels_1x, 'shadow.center_pixels_1x'),
    radiusPixels1x: point(record.radius_pixels_1x, 'shadow.radius_pixels_1x'),
    softRadiusPixels1x,
    alpha,
    color: 0x0b1722,
    ringCount: 8,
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

function parseStandaloneRackMount(
  value: unknown,
  origin1x: readonly [number, number],
  canvas1x: readonly [number, number],
): StandaloneRackMountMetadata {
  const record = object(value, 'rack_mount');
  exactKeys(record, ['capacity_u', 'coordinate_space', 'mount_bays_1x'], 'rack_mount');
  const capacityU = integer(record.capacity_u, 'rack_mount.capacity_u');
  if (capacityU !== 6) throw new Error('Compact rack mount capacity must be exactly 6U.');
  literal(
    record.coordinate_space,
    'logical-1x-top-left-offset-from-rack-world-origin',
    'rack_mount.coordinate_space',
  );
  const values = array(record.mount_bays_1x, 'rack_mount.mount_bays_1x');
  if (values.length !== 1) throw new Error('Compact rack must provide exactly one authored mount bay.');
  const mountBays1x = values.map((entry, index) => {
    const bay = object(entry, `rack_mount.mount_bays_1x[${index}]`);
    exactKeys(bay, ['bay_index', 'x', 'y', 'width', 'height'], `rack_mount.mount_bays_1x[${index}]`);
    const bayIndex = integer(bay.bay_index, `rack_mount.mount_bays_1x[${index}].bay_index`);
    if (bayIndex !== index) throw new Error('Compact rack mount bay indexes must be contiguous from zero.');
    const result = {
      bayIndex,
      x: finiteNumber(bay.x, `rack_mount.mount_bays_1x[${index}].x`),
      y: finiteNumber(bay.y, `rack_mount.mount_bays_1x[${index}].y`),
      width: finiteNumber(bay.width, `rack_mount.mount_bays_1x[${index}].width`),
      height: finiteNumber(bay.height, `rack_mount.mount_bays_1x[${index}].height`),
    };
    if (result.width <= 0 || result.height <= 0) throw new Error('Compact rack mount bay dimensions must be positive.');
    const canvasX = origin1x[0] + result.x;
    const canvasY = origin1x[1] + result.y;
    if (canvasX < 0 || canvasY < 0 || canvasX + result.width > canvas1x[0] || canvasY + result.height > canvas1x[1]) {
      throw new Error('Compact rack mount bay must stay inside the full rack canvas.');
    }
    return result;
  });
  return {
    capacityU,
    coordinateSpace: 'logical-1x-top-left-offset-from-rack-world-origin',
    mountBays1x,
  };
}

function parseMetadataLayerComposition(
  value: unknown,
  manifest: ParsedStandaloneRuntimeManifest,
  orientation: 'o000' | 'o090',
): void {
  const record = object(value, 'metadata.layer_composition');
  exactKeys(record, ['order', 'body_representations', 'foreground_representations'], 'metadata.layer_composition');
  parseLayerCompositionOrder(record.order, 'metadata.layer_composition.order');
  const body = parseLayeredRepresentations(
    record.body_representations,
    manifest.stableAssetId,
    manifest.packageRevision,
    orientation,
    'body',
  );
  const foreground = parseLayeredRepresentations(
    record.foreground_representations,
    manifest.stableAssetId,
    manifest.packageRevision,
    orientation,
    'foreground-frame',
  );
  const manifestBody = manifest.representations.filter((entry) => entry.texture_key.includes(`::${orientation}::body::`));
  const manifestForeground = manifest.foregroundRepresentations.filter((entry) => entry.texture_key.includes(`::${orientation}::foreground-frame::`));
  if (!sameImagePointerSet(body, manifestBody) || !sameImagePointerSet(foreground, manifestForeground)) {
    throw new Error(`Metadata ${orientation} layer representations do not match the layered rack manifest.`);
  }
}

function assertLayeredRackMetadataMatchesManifest(
  manifest: ParsedStandaloneRuntimeManifest,
  metadataByOrientation: Readonly<Record<'o000' | 'o090', StandaloneRuntimeOrientationMetadata>>,
): void {
  if (manifest.schemaVersion === '1.0.0') {
    if (manifest.foregroundRepresentations.length !== 0 || Object.values(metadataByOrientation).some((metadata) => metadata.rackMount !== undefined)) {
      throw new Error('Legacy standalone packages cannot declare layered rack metadata.');
    }
    return;
  }
  if (manifest.foregroundRepresentations.length !== 4 || manifest.layerCompositionOrder === undefined) {
    throw new Error('Layered rack package must preserve four foreground representations and its composition order.');
  }
  for (const orientation of ['o000', 'o090'] as const) {
    if (metadataByOrientation[orientation].rackMount === undefined) {
      throw new Error(`Layered rack package is missing ${orientation} mount metadata.`);
    }
  }
}

function parseSourceMetadata(value: unknown, layeredRack: boolean): void {
  const record = object(value, 'source_metadata');
  exactKeys(record, layeredRack ? ['path', 'sha256', 'successor_of'] : ['path', 'sha256'], 'source_metadata');
  nonEmptyString(record.path, 'source_metadata.path');
  uppercaseSha256(record.sha256, 'source_metadata.sha256');
  if (layeredRack) literal(record.successor_of, 'equipment/compact-rack.c3-b-r01p02', 'source_metadata.successor_of');
}

function validateFootprintPolygon(origin: readonly [number, number], footprint: readonly [number, number], polygon: readonly (readonly [number, number])[]): void {
  const expected = [
    [origin[0], origin[1] - footprint[1] * 16],
    [origin[0] + footprint[0] * 32, origin[1]],
    [origin[0], origin[1] + footprint[1] * 16],
    [origin[0] - footprint[0] * 32, origin[1]],
  ] as const;
  if (!expected.every((candidate) => polygon.some((vertex) => closePoint(candidate, vertex)))) {
    throw new Error('Runtime footprint polygon does not match its logical footprint.');
  }
}

function parseBounds(
  value: unknown,
  canvas: readonly [number, number],
  label: string,
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  const record = object(value, label);
  exactKeys(record, ['x', 'y', 'width', 'height'], label);
  const x = integer(record.x, `${label}.x`);
  const y = integer(record.y, `${label}.y`);
  const width = integer(record.width, `${label}.width`);
  const height = integer(record.height, `${label}.height`);
  if (x < 0 || y < 0 || width < 1 || height < 1 || x + width > canvas[0] || y + height > canvas[1]) throw new Error(`${label} must stay inside the accepted canvas.`);
  return { x, y, width, height };
}

function requireAcceptanceHash(lockedFiles: readonly { readonly sha256: string }[], hash: string, label: string): void {
  if (!lockedFiles.some((file) => file.sha256 === hash)) throw new Error(`Detached acceptance does not lock the ${label}.`);
}

function sameImagePointer(left: RuntimeImagePointer, right: RuntimeImagePointer): boolean {
  return left.resolution === right.resolution
    && left.pixel_scale === right.pixel_scale
    && left.texture_key === right.texture_key
    && left.public_url === right.public_url
    && left.sha256 === right.sha256
    && left.dimensions[0] === right.dimensions[0]
    && left.dimensions[1] === right.dimensions[1];
}

function sameImagePointerSet(
  left: readonly RuntimeImagePointer[],
  right: readonly RuntimeImagePointer[],
): boolean {
  return left.length === right.length
    && left.every((entry) => right.some((candidate) => sameImagePointer(entry, candidate)));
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

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
  return value;
}

function integer(value: unknown, label: string): number {
  const result = finiteNumber(value, label);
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
  const result = [integer(values[0], `${label}[0]`), integer(values[1], `${label}[1]`)] as const;
  if (result[0] < 1 || result[1] < 1) throw new Error(`${label} values must be positive.`);
  return result;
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

function closePoint(left: readonly [number, number], right: readonly [number, number]): boolean {
  return Math.abs(left[0] - right[0]) <= 1e-5 && Math.abs(left[1] - right[1]) <= 1e-5;
}
