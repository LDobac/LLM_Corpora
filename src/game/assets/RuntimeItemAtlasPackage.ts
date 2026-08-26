import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY = 'runtime-item-atlas-package';
export const RUNTIME_ITEM_ATLAS_MANIFEST_URL =
  '/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json';
export const RUNTIME_ITEM_ATLAS_MANIFEST_CACHE_KEY =
  'runtime-item-atlas::r01::manifest';
export const RUNTIME_ITEM_ATLAS_MANIFEST_SHA256 =
  'BD37B70D524C1F7852F6887613347055886159244A58823CFD801484B33A847C';

export type RuntimeItemFamily =
  | 'bridge-bay'
  | 'standalone'
  | 'personal-pc-desk'
  | 'visual-production';

export interface RuntimeItemAtlasPage {
  readonly pageIndex: number;
  readonly textureKey: string;
  readonly imageUrl: string;
  readonly imageSha256: string;
  readonly atlasUrl: string;
  readonly atlasSha256: string;
  readonly dimensions: readonly [number, number];
  readonly paddingPixels: number;
  readonly frameNames: readonly string[];
}

export interface RuntimeItemAtlasFrame {
  readonly family: RuntimeItemFamily;
  readonly sourceId: string;
  readonly sourcePackageRevision: string;
  readonly sourceManifestSha256: string;
  readonly sourceTextureKey: string;
  readonly sourceSha256: string;
  readonly sourceRgbaSha256: string;
  readonly trimmedRgbaSha256: string;
  readonly frameName: string;
  readonly pageIndex: number;
  readonly textureKey: string;
  readonly sourceSize: readonly [number, number];
  readonly trimmed: boolean;
  readonly spriteSourceSize: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly frame: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

export interface RuntimeItemAtlasResolution {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly logicalFrameCount: 96;
  readonly uniqueTrimmedRectCount: number;
  readonly pages: readonly RuntimeItemAtlasPage[];
  readonly frames: readonly RuntimeItemAtlasFrame[];
  readonly framesBySourceTextureKey: Readonly<Record<string, RuntimeItemAtlasFrame>>;
}

export interface RuntimeItemSemanticCatalog {
  readonly bridgeBay: unknown;
  readonly standalone: unknown;
  readonly personalPcDeskR02: unknown;
  readonly visualProduction: unknown;
  readonly personalPcDeskR03: unknown;
}

export interface RuntimeItemAtlasPackage {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'runtime-item-atlas-package';
  readonly packageRevision: 'runtime-item-atlas-r01';
  readonly status: 'runtime-derived-source-authority-overlay';
  readonly sourceAuthorities: readonly {
    readonly sourceId: string;
    readonly family: RuntimeItemFamily;
    readonly packageRevision: string;
    readonly manifestSha256: string;
    readonly authoritySha256?: string;
  }[];
  readonly semanticCatalog: RuntimeItemSemanticCatalog;
  readonly optimization: {
    readonly logicalFrameCountPerResolution: 96;
    readonly logicalPadding1x: 2;
    readonly maximumPageEdgePixels: 2048;
    readonly dedupeIdentity: 'exact-trimmed-rgba-and-trim-offset';
  };
  readonly resolutionsById: Readonly<Record<RuntimeAssetResolution, RuntimeItemAtlasResolution>>;
}

export interface RuntimeItemAtlasPreloadPage extends RuntimeItemAtlasPage {
  readonly key: string;
  readonly imageBinaryKey: string;
  readonly atlasTextKey: string;
  readonly frames: Readonly<Record<string, RuntimeItemAtlasFrame>>;
}

export interface RuntimeItemAtlasPreloadPlan {
  readonly atlases: readonly RuntimeItemAtlasPreloadPage[];
}

export interface RuntimeItemAtlasFrameProjection {
  readonly textureKey: string;
  readonly frameName: string;
  readonly sourceTextureKey: string;
  readonly sourceSha256: string;
  readonly sourceSize: readonly [number, number];
  readonly pixelScale: 1 | 2;
  readonly displayScale: 1 | 0.5;
}

const SHA256 = /^[A-F0-9]{64}$/;
const PUBLIC_URL = /^\/assets\/runtime\/item-atlas\/r01\/runtime-item-atlas-r01_(?:1x|2x)_p\d{2}\.(?:webp|atlas\.json)$/;
const TEXTURE_KEY = /^llm\.runtime::item-atlas::runtime-item-atlas-r01::(?:1x|2x)::page-\d{2}$/;
const SOURCE_TEXTURE_KEY = /^(?:llm\.asset|llm\.visual)::.+::(?:1x|2x)$/;
const EXPECTED_FAMILY_COUNTS: Readonly<Record<RuntimeItemFamily, number>> = {
  'bridge-bay': 4,
  standalone: 11,
  'personal-pc-desk': 2,
  'visual-production': 79,
};

export function parseRuntimeItemAtlasPackage(value: unknown): RuntimeItemAtlasPackage {
  const root = object(value, 'runtime item atlas manifest');
  exactKeys(root, [
    'schemaVersion', 'recordType', 'packageRevision', 'status', 'sourceAuthorities',
    'semanticCatalog', 'optimization', 'resolutions',
  ], 'runtime item atlas manifest');
  literal(root.schemaVersion, '1.0.0', 'schemaVersion');
  literal(root.recordType, 'runtime-item-atlas-package', 'recordType');
  literal(root.packageRevision, 'runtime-item-atlas-r01', 'packageRevision');
  literal(root.status, 'runtime-derived-source-authority-overlay', 'status');

  const sourceAuthorities = array(root.sourceAuthorities, 'sourceAuthorities').map((entry, index) => {
    const record = object(entry, `sourceAuthorities[${index}]`);
    exactKeys(record, record.authoritySha256 === undefined
      ? ['sourceId', 'family', 'packageRevision', 'manifestSha256']
      : ['sourceId', 'family', 'packageRevision', 'manifestSha256', 'authoritySha256'], `sourceAuthorities[${index}]`);
    const authority = {
      sourceId: nonEmptyString(record.sourceId, `sourceAuthorities[${index}].sourceId`),
      family: family(record.family, `sourceAuthorities[${index}].family`),
      packageRevision: nonEmptyString(record.packageRevision, `sourceAuthorities[${index}].packageRevision`),
      manifestSha256: hash(record.manifestSha256, `sourceAuthorities[${index}].manifestSha256`),
      ...(record.authoritySha256 === undefined ? {} : {
        authoritySha256: hash(record.authoritySha256, `sourceAuthorities[${index}].authoritySha256`),
      }),
    };
    if (authority.sourceId === 'visual-production/r01') {
      literal(authority.authoritySha256, '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928', 'visual-production authority');
    }
    return authority;
  });
  if (sourceAuthorities.length !== 10 || new Set(sourceAuthorities.map(({ sourceId }) => sourceId)).size !== 10) {
    throw new Error('Runtime item atlas must preserve ten unique source manifest authorities.');
  }
  const authorityById = new Map(sourceAuthorities.map((authority) => [authority.sourceId, authority]));

  const semanticCatalogRecord = object(root.semanticCatalog, 'semanticCatalog');
  exactKeys(semanticCatalogRecord, [
    'bridgeBay', 'standalone', 'personalPcDeskR02', 'visualProduction', 'personalPcDeskR03',
  ], 'semanticCatalog');
  if (JSON.stringify(semanticCatalogRecord).includes('/assets/runtime/')) {
    throw new Error('Shipping semantic catalog must not retain predecessor runtime URLs.');
  }
  const semanticCatalog: RuntimeItemSemanticCatalog = {
    bridgeBay: object(semanticCatalogRecord.bridgeBay, 'semanticCatalog.bridgeBay'),
    standalone: object(semanticCatalogRecord.standalone, 'semanticCatalog.standalone'),
    personalPcDeskR02: object(semanticCatalogRecord.personalPcDeskR02, 'semanticCatalog.personalPcDeskR02'),
    visualProduction: object(semanticCatalogRecord.visualProduction, 'semanticCatalog.visualProduction'),
    personalPcDeskR03: object(semanticCatalogRecord.personalPcDeskR03, 'semanticCatalog.personalPcDeskR03'),
  };

  const optimizationRecord = object(root.optimization, 'optimization');
  exactKeys(optimizationRecord, [
    'logicalFrameCountPerResolution', 'logicalPadding1x', 'maximumPageEdgePixels', 'dedupeIdentity',
  ], 'optimization');
  literal(optimizationRecord.logicalFrameCountPerResolution, 96, 'logicalFrameCountPerResolution');
  literal(optimizationRecord.logicalPadding1x, 2, 'logicalPadding1x');
  literal(optimizationRecord.maximumPageEdgePixels, 2048, 'maximumPageEdgePixels');
  literal(optimizationRecord.dedupeIdentity, 'exact-trimmed-rgba-and-trim-offset', 'dedupeIdentity');
  const optimization = {
    logicalFrameCountPerResolution: 96 as const,
    logicalPadding1x: 2 as const,
    maximumPageEdgePixels: 2048 as const,
    dedupeIdentity: 'exact-trimmed-rgba-and-trim-offset' as const,
  };

  const resolutionsById = {} as Record<RuntimeAssetResolution, RuntimeItemAtlasResolution>;
  for (const [index, entry] of array(root.resolutions, 'resolutions').entries()) {
    const parsed = parseResolution(entry, index, authorityById);
    if (resolutionsById[parsed.resolution] !== undefined) throw new Error(`Duplicate ${parsed.resolution} item atlas.`);
    resolutionsById[parsed.resolution] = parsed;
  }
  if (resolutionsById['1x'] === undefined || resolutionsById['2x'] === undefined) {
    throw new Error('Runtime item atlas must provide 1x and 2x resolutions.');
  }
  validateResolutionPairs(resolutionsById);
  return {
    schemaVersion: '1.0.0',
    recordType: 'runtime-item-atlas-package',
    packageRevision: 'runtime-item-atlas-r01',
    status: 'runtime-derived-source-authority-overlay',
    sourceAuthorities,
    semanticCatalog,
    optimization,
    resolutionsById,
  };
}

export function createRuntimeItemAtlasPreloadPlan(
  runtimePackage: RuntimeItemAtlasPackage,
  resolution: RuntimeAssetResolution,
): RuntimeItemAtlasPreloadPlan {
  const selected = runtimePackage.resolutionsById[resolution];
  const seenKeys = new Set<string>();
  const seenUrls = new Set<string>();
  const atlases = selected.pages.map((page) => {
    if (seenKeys.has(page.textureKey) || seenUrls.has(page.imageUrl) || seenUrls.has(page.atlasUrl)) {
      throw new Error(`Duplicate ${resolution} runtime item atlas page '${page.textureKey}'.`);
    }
    seenKeys.add(page.textureKey);
    seenUrls.add(page.imageUrl);
    seenUrls.add(page.atlasUrl);
    const frames = Object.fromEntries(page.frameNames.map((frameName) => {
      const frame = selected.framesBySourceTextureKey[frameName];
      if (frame === undefined) throw new Error(`Atlas page references missing item frame '${frameName}'.`);
      return [frameName, frame];
    }));
    return {
      ...page,
      key: page.textureKey,
      imageBinaryKey: `${page.textureKey}::integrity-image`,
      atlasTextKey: `${page.textureKey}::integrity-atlas`,
      frames,
    };
  });
  return { atlases };
}

export function resolveRuntimeItemAtlasFrame(
  runtimePackage: RuntimeItemAtlasPackage,
  sourceTextureKey: string,
  resolution: RuntimeAssetResolution,
): RuntimeItemAtlasFrameProjection {
  const frame = runtimePackage.resolutionsById[resolution].framesBySourceTextureKey[sourceTextureKey];
  if (frame === undefined) throw new Error(`Missing ${resolution} runtime item atlas frame for '${sourceTextureKey}'.`);
  return {
    textureKey: frame.textureKey,
    frameName: frame.frameName,
    sourceTextureKey: frame.sourceTextureKey,
    sourceSha256: frame.sourceSha256,
    sourceSize: frame.sourceSize,
    pixelScale: resolution === '1x' ? 1 : 2,
    displayScale: resolution === '1x' ? 1 : 0.5,
  };
}

export function assertRuntimeItemAtlasTextureContract(
  plan: RuntimeItemAtlasPreloadPlan,
  inspect: (textureKey: string) => {
    readonly dimensions: readonly [number, number];
    readonly frames: Readonly<Record<string, {
      readonly frame: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
      readonly trimmed: boolean;
      readonly spriteSourceSize: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
      readonly sourceSize: readonly [number, number];
    }>>;
  } | undefined,
): void {
  for (const atlas of plan.atlases) {
    const loaded = inspect(atlas.textureKey);
    if (loaded === undefined) throw new Error(`Missing loaded runtime item atlas '${atlas.textureKey}'.`);
    if (!sameTuple(loaded.dimensions, atlas.dimensions)) throw new Error(`${atlas.textureKey} dimensions drifted.`);
    for (const frame of Object.values(atlas.frames)) {
      const actual = loaded.frames[frame.frameName];
      if (actual === undefined
        || !sameRect(actual.frame, frame.frame)
        || actual.trimmed !== frame.trimmed
        || !sameRect(actual.spriteSourceSize, frame.spriteSourceSize)
        || !sameTuple(actual.sourceSize, frame.sourceSize)) {
        throw new Error(`${atlas.textureKey} frame '${frame.frameName}' trim contract drifted.`);
      }
    }
  }
}

function parseResolution(
  value: unknown,
  index: number,
  authorityById: ReadonlyMap<string, { readonly manifestSha256: string }>,
): RuntimeItemAtlasResolution {
  const record = object(value, `resolutions[${index}]`);
  exactKeys(record, [
    'resolution', 'pixelScale', 'logicalFrameCount', 'uniqueTrimmedRectCount', 'pages', 'frames',
  ], `resolutions[${index}]`);
  const resolution = resolutionValue(record.resolution, `resolutions[${index}].resolution`);
  const pixelScale = resolution === '1x' ? 1 : 2;
  literal(record.pixelScale, pixelScale, `${resolution}.pixelScale`);
  literal(record.logicalFrameCount, 96, `${resolution}.logicalFrameCount`);
  const uniqueTrimmedRectCount = positiveInteger(record.uniqueTrimmedRectCount, `${resolution}.uniqueTrimmedRectCount`);
  const pages = array(record.pages, `${resolution}.pages`).map((page, pageIndex) => parsePage(page, pageIndex, resolution, pixelScale));
  if (pages.length === 0) throw new Error(`${resolution} must provide at least one atlas page.`);
  const pageByIndex = new Map(pages.map((page) => [page.pageIndex, page]));
  if (pageByIndex.size !== pages.length || pages.some((page, pageIndex) => page.pageIndex !== pageIndex)) {
    throw new Error(`${resolution} page indexes must be unique and contiguous.`);
  }
  const frames = array(record.frames, `${resolution}.frames`).map((frame, frameIndex) => (
    parseFrame(frame, frameIndex, resolution, pageByIndex, authorityById)
  ));
  if (frames.length !== 96 || new Set(frames.map(({ sourceTextureKey }) => sourceTextureKey)).size !== 96) {
    throw new Error(`${resolution} must provide 96 unique source texture frames.`);
  }
  const counts = Object.fromEntries(Object.keys(EXPECTED_FAMILY_COUNTS).map((key) => [
    key,
    frames.filter(({ family: frameFamily }) => frameFamily === key).length,
  ])) as Record<RuntimeItemFamily, number>;
  if (Object.keys(EXPECTED_FAMILY_COUNTS).some((key) => counts[key as RuntimeItemFamily] !== EXPECTED_FAMILY_COUNTS[key as RuntimeItemFamily])) {
    throw new Error(`${resolution} item family frame inventory drifted.`);
  }
  const frameNames = new Set(frames.map(({ frameName }) => frameName));
  const pageFrameNames = pages.flatMap(({ frameNames: names }) => names);
  if (pageFrameNames.length !== 96 || new Set(pageFrameNames).size !== 96
    || pageFrameNames.some((name) => !frameNames.has(name))) {
    throw new Error(`${resolution} page frame coverage drifted.`);
  }
  const rectAliases = new Map<string, RuntimeItemAtlasFrame[]>();
  for (const frame of frames) {
    const key = `${frame.pageIndex}:${frame.frame.x}:${frame.frame.y}:${frame.frame.width}:${frame.frame.height}`;
    rectAliases.set(key, [...(rectAliases.get(key) ?? []), frame]);
  }
  if (rectAliases.size !== uniqueTrimmedRectCount) throw new Error(`${resolution} unique trimmed rectangle count drifted.`);
  for (const aliases of rectAliases.values()) {
    const reference = aliases[0]!;
    if (aliases.some((frame) => frame.trimmedRgbaSha256 !== reference.trimmedRgbaSha256
      || frame.spriteSourceSize.x !== reference.spriteSourceSize.x
      || frame.spriteSourceSize.y !== reference.spriteSourceSize.y)) {
      throw new Error(`${resolution} rectangle aliases must preserve exact pixels and trim offsets.`);
    }
  }
  return {
    resolution,
    pixelScale,
    logicalFrameCount: 96,
    uniqueTrimmedRectCount,
    pages,
    frames,
    framesBySourceTextureKey: Object.fromEntries(frames.map((frame) => [frame.sourceTextureKey, frame])),
  };
}

function parsePage(value: unknown, index: number, resolution: RuntimeAssetResolution, pixelScale: 1 | 2): RuntimeItemAtlasPage {
  const record = object(value, `${resolution}.pages[${index}]`);
  exactKeys(record, [
    'pageIndex', 'textureKey', 'imageUrl', 'imageSha256', 'atlasUrl', 'atlasSha256',
    'dimensions', 'paddingPixels', 'frameNames',
  ], `${resolution}.pages[${index}]`);
  const pageIndex = nonNegativeInteger(record.pageIndex, `${resolution}.pages[${index}].pageIndex`);
  const textureKey = nonEmptyString(record.textureKey, `${resolution}.pages[${index}].textureKey`);
  if (!TEXTURE_KEY.test(textureKey) || !textureKey.includes(`::${resolution}::page-${String(pageIndex).padStart(2, '0')}`)) {
    throw new Error(`${resolution} page ${pageIndex} texture key is invalid.`);
  }
  const imageUrl = itemUrl(record.imageUrl, `${resolution}.pages[${index}].imageUrl`);
  const atlasUrl = itemUrl(record.atlasUrl, `${resolution}.pages[${index}].atlasUrl`);
  const dimensions = positiveIntegerTuple(record.dimensions, `${resolution}.pages[${index}].dimensions`);
  if (dimensions.some((dimension) => dimension > 2048)) throw new Error(`${resolution} page dimensions exceed 2048.`);
  literal(record.paddingPixels, 2 * pixelScale, `${resolution}.pages[${index}].paddingPixels`);
  const frameNames = array(record.frameNames, `${resolution}.pages[${index}].frameNames`).map((name, frameIndex) => (
    nonEmptyString(name, `${resolution}.pages[${index}].frameNames[${frameIndex}]`)
  ));
  return {
    pageIndex,
    textureKey,
    imageUrl,
    imageSha256: hash(record.imageSha256, `${resolution}.pages[${index}].imageSha256`),
    atlasUrl,
    atlasSha256: hash(record.atlasSha256, `${resolution}.pages[${index}].atlasSha256`),
    dimensions,
    paddingPixels: 2 * pixelScale,
    frameNames,
  };
}

function parseFrame(
  value: unknown,
  index: number,
  resolution: RuntimeAssetResolution,
  pageByIndex: ReadonlyMap<number, RuntimeItemAtlasPage>,
  authorityById: ReadonlyMap<string, { readonly manifestSha256: string }>,
): RuntimeItemAtlasFrame {
  const label = `${resolution}.frames[${index}]`;
  const record = object(value, label);
  exactKeys(record, [
    'family', 'sourceId', 'sourcePackageRevision', 'sourceManifestSha256', 'sourceTextureKey',
    'sourceSha256', 'sourceRgbaSha256', 'trimmedRgbaSha256', 'frameName', 'pageIndex',
    'sourceSize', 'trimmed', 'spriteSourceSize', 'frame', 'textureKey',
  ], label);
  const sourceId = nonEmptyString(record.sourceId, `${label}.sourceId`);
  const sourceManifestSha256 = hash(record.sourceManifestSha256, `${label}.sourceManifestSha256`);
  if (authorityById.get(sourceId)?.manifestSha256 !== sourceManifestSha256) {
    throw new Error(`${label} is detached from its source manifest authority.`);
  }
  const sourceTextureKey = nonEmptyString(record.sourceTextureKey, `${label}.sourceTextureKey`);
  if (!SOURCE_TEXTURE_KEY.test(sourceTextureKey) || !sourceTextureKey.endsWith(`::${resolution}`)) {
    throw new Error(`${label}.sourceTextureKey does not match ${resolution}.`);
  }
  const frameName = nonEmptyString(record.frameName, `${label}.frameName`);
  if (frameName !== sourceTextureKey) throw new Error(`${label}.frameName must preserve the exact source texture key.`);
  const pageIndex = nonNegativeInteger(record.pageIndex, `${label}.pageIndex`);
  const page = pageByIndex.get(pageIndex);
  if (page === undefined) throw new Error(`${label} references missing page ${pageIndex}.`);
  const textureKey = nonEmptyString(record.textureKey, `${label}.textureKey`);
  if (textureKey !== page.textureKey) throw new Error(`${label}.textureKey does not match page ${pageIndex}.`);
  const sourceSize = positiveIntegerTuple(record.sourceSize, `${label}.sourceSize`);
  const spriteSourceSize = rectangle(record.spriteSourceSize, `${label}.spriteSourceSize`);
  const frame = rectangle(record.frame, `${label}.frame`);
  if (spriteSourceSize.width !== frame.width || spriteSourceSize.height !== frame.height
    || spriteSourceSize.x + spriteSourceSize.width > sourceSize[0]
    || spriteSourceSize.y + spriteSourceSize.height > sourceSize[1]
    || frame.x + frame.width > page.dimensions[0]
    || frame.y + frame.height > page.dimensions[1]) {
    throw new Error(`${label} trim metadata exceeds its source canvas or atlas page.`);
  }
  if (typeof record.trimmed !== 'boolean') throw new Error(`${label}.trimmed must be boolean.`);
  const expectedTrimmed = spriteSourceSize.x !== 0 || spriteSourceSize.y !== 0
    || spriteSourceSize.width !== sourceSize[0] || spriteSourceSize.height !== sourceSize[1];
  if (record.trimmed !== expectedTrimmed) throw new Error(`${label}.trimmed disagrees with spriteSourceSize.`);
  return {
    family: family(record.family, `${label}.family`),
    sourceId,
    sourcePackageRevision: nonEmptyString(record.sourcePackageRevision, `${label}.sourcePackageRevision`),
    sourceManifestSha256,
    sourceTextureKey,
    sourceSha256: hash(record.sourceSha256, `${label}.sourceSha256`),
    sourceRgbaSha256: hash(record.sourceRgbaSha256, `${label}.sourceRgbaSha256`),
    trimmedRgbaSha256: hash(record.trimmedRgbaSha256, `${label}.trimmedRgbaSha256`),
    frameName,
    pageIndex,
    textureKey,
    sourceSize,
    trimmed: record.trimmed,
    spriteSourceSize,
    frame,
  };
}

function validateResolutionPairs(resolutions: Readonly<Record<RuntimeAssetResolution, RuntimeItemAtlasResolution>>): void {
  const oneX = resolutions['1x'];
  const twoX = resolutions['2x'];
  const semanticKey = (key: string) => key.replace(/::(?:1x|2x)$/, '');
  const twoXBySemanticKey = new Map(twoX.frames.map((frame) => [semanticKey(frame.sourceTextureKey), frame]));
  for (const frame of oneX.frames) {
    const pair = twoXBySemanticKey.get(semanticKey(frame.sourceTextureKey));
    if (pair === undefined || pair.sourceId !== frame.sourceId
      || pair.sourcePackageRevision !== frame.sourcePackageRevision
      || pair.sourceManifestSha256 !== frame.sourceManifestSha256
      || pair.sourceSize[0] !== frame.sourceSize[0] * 2
      || pair.sourceSize[1] !== frame.sourceSize[1] * 2) {
      throw new Error(`1x/2x runtime item source pair drifted for '${frame.sourceTextureKey}'.`);
    }
  }
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
  return value;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], label: string): void {
  const actual = Object.keys(record).sort();
  const sortedExpected = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(sortedExpected)) throw new Error(`${label} keys drifted.`);
}

function literal(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) throw new Error(`${label} must be '${String(expected)}'.`);
}

function nonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${label} must be a non-empty string.`);
  return value;
}

function hash(value: unknown, label: string): string {
  const result = nonEmptyString(value, label);
  if (!SHA256.test(result)) throw new Error(`${label} must be an uppercase SHA-256.`);
  return result;
}

function family(value: unknown, label: string): RuntimeItemFamily {
  if (value !== 'bridge-bay' && value !== 'standalone' && value !== 'personal-pc-desk' && value !== 'visual-production') {
    throw new Error(`${label} is unsupported.`);
  }
  return value;
}

function resolutionValue(value: unknown, label: string): RuntimeAssetResolution {
  if (value !== '1x' && value !== '2x') throw new Error(`${label} must be 1x or 2x.`);
  return value;
}

function positiveInteger(value: unknown, label: string): number {
  if (!Number.isInteger(value) || (value as number) <= 0) throw new Error(`${label} must be a positive integer.`);
  return value as number;
}

function nonNegativeInteger(value: unknown, label: string): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw new Error(`${label} must be a non-negative integer.`);
  return value as number;
}

function positiveIntegerTuple(value: unknown, label: string): readonly [number, number] {
  const values = array(value, label);
  if (values.length !== 2) throw new Error(`${label} must contain two integers.`);
  return [positiveInteger(values[0], `${label}[0]`), positiveInteger(values[1], `${label}[1]`)];
}

function rectangle(value: unknown, label: string): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  const record = object(value, label);
  exactKeys(record, ['x', 'y', 'width', 'height'], label);
  return {
    x: nonNegativeInteger(record.x, `${label}.x`),
    y: nonNegativeInteger(record.y, `${label}.y`),
    width: positiveInteger(record.width, `${label}.width`),
    height: positiveInteger(record.height, `${label}.height`),
  };
}

function itemUrl(value: unknown, label: string): string {
  const result = nonEmptyString(value, label);
  if (!PUBLIC_URL.test(result)) throw new Error(`${label} must point only to the r01 item atlas.`);
  return result;
}

function sameTuple(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function sameRect(
  a: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  b: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
