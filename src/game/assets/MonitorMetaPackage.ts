import type { RuntimeAssetResolution } from './RuntimeAssetContract';

export const MONITOR_META_MANIFEST_URL = '/assets/runtime/monitor-meta/r02/monitor-meta-r02.manifest.json';
export const MONITOR_META_MANIFEST_CACHE_KEY = 'llm.monitor-meta::manifest::monitor-meta-r02';
export const MONITOR_META_MANIFEST_SHA256 = '50EDF66F073E85B28259CF3A986171C1E4C56EDDE8A602C74C998B7F055B9170';
export const MONITOR_META_PACKAGE_REGISTRY_KEY = 'monitor-meta-runtime-package';

export const MONITOR_META_VIEW_IDS = ['monitor-close', 'monitor-mid', 'room-wide'] as const;
export const MONITOR_META_STATES = ['live', 'black'] as const;

export type MonitorMetaViewId = typeof MONITOR_META_VIEW_IDS[number];
export type MonitorMetaState = typeof MONITOR_META_STATES[number];

export interface MonitorMetaRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MonitorMetaRepresentation {
  readonly state: MonitorMetaState;
  readonly screenSignal: 'procedural-static' | 'unlit-black';
  readonly powerIndicator: 'cyan-on' | 'off';
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly displayScale: 1 | 0.5;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface MonitorMetaView {
  readonly viewId: MonitorMetaViewId;
  readonly screenRect1x: MonitorMetaRectangle;
  readonly safeAreaRect1x: MonitorMetaRectangle;
  readonly representations: readonly MonitorMetaRepresentation[];
}

export interface MonitorMetaPackage {
  readonly schemaVersion: '1.0.0';
  readonly recordType: 'monitor-meta-package';
  readonly packageRevision: 'monitor-meta-r02';
  readonly status: 'first-pass-integrated';
  readonly viewsById: Readonly<Record<MonitorMetaViewId, MonitorMetaView>>;
}

export interface MonitorMetaPreloadImage {
  readonly viewId: MonitorMetaViewId;
  readonly state: MonitorMetaState;
  readonly resolution: RuntimeAssetResolution;
  readonly key: string;
  readonly url: string;
  readonly sha256: string;
  readonly binaryKey: string;
  readonly dimensions: readonly [number, number];
  readonly displayScale: 1 | 0.5;
}

export interface MonitorMetaPreloadPlan {
  readonly images: readonly MonitorMetaPreloadImage[];
  readonly titleRoom: MonitorMetaPreloadImage;
}

export type MonitorMetaTitlePreloadPlan = MonitorMetaPreloadPlan;

export interface MonitorMetaEndingPreloadPlan {
  readonly images: readonly MonitorMetaPreloadImage[];
}

const AUTHORITY_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';
const VIEW_ROLES: Readonly<Record<MonitorMetaViewId, string>> = {
  'monitor-close': 'title-and-screen-threshold',
  'monitor-mid': 'entry-ending-transition-bridge',
  'room-wide': 'bright-starter-home-workstation-reveal',
};

const MONITOR_META_TITLE_FRAMES: readonly (readonly [MonitorMetaViewId, MonitorMetaState])[] = [
  ['monitor-close', 'live'],
];

const MONITOR_META_ENDING_FRAMES: readonly (readonly [MonitorMetaViewId, MonitorMetaState])[] = [
  ['monitor-mid', 'live'],
  ['room-wide', 'live'],
  ['room-wide', 'black'],
];

const HOME_OFFICE_REQUIRED_CUES = [
  'starter-personal-pc-desk-form',
  'side-desktop-tower',
  'empty-chair',
  'adjacent-compact-rack',
  'warm-paneled-home-shell',
] as const;

const HOME_OFFICE_PALETTE = [
  'warm-cream',
  'light-natural-wood',
  'home-tile',
  'sage',
  'steel-blue',
  'monitor-cyan',
] as const;

export function parseMonitorMetaPackage(value: unknown): MonitorMetaPackage {
  const root = object(value, 'monitor meta manifest');
  exactKeys(root, [
    'schemaVersion', 'recordType', 'packageRevision', 'status', 'authoritySha256', 'logicalCanvas1x',
    'qualityTiers', 'cameraPath', 'proceduralOverlay', 'environmentDesign', 'bezelGeometry', 'views', 'source',
  ], 'monitor meta manifest');
  literal(root.schemaVersion, '1.0.0', 'schemaVersion');
  literal(root.recordType, 'monitor-meta-package', 'recordType');
  literal(root.packageRevision, 'monitor-meta-r02', 'packageRevision');
  literal(root.status, 'first-pass-integrated', 'status');
  literal(root.authoritySha256, AUTHORITY_SHA256, 'authoritySha256');
  tuple(root.logicalCanvas1x, [1280, 720], 'logicalCanvas1x');
  parseQualityTiers(root.qualityTiers);
  parseCameraPath(root.cameraPath);
  parseProceduralOverlay(root.proceduralOverlay);
  parseEnvironmentDesign(root.environmentDesign);
  parseBezelGeometry(root.bezelGeometry);
  parseSource(root.source);

  if (!Array.isArray(root.views)) throw new Error('Monitor meta views must be an array.');
  const views = root.views.map((entry, index) => parseView(entry, `views[${index}]`));
  const viewsById = Object.fromEntries(views.map((view) => [view.viewId, view])) as Record<MonitorMetaViewId, MonitorMetaView>;
  if (views.length !== MONITOR_META_VIEW_IDS.length || MONITOR_META_VIEW_IDS.some((viewId) => viewsById[viewId] === undefined)) {
    throw new Error(`Monitor meta package must contain exactly: ${MONITOR_META_VIEW_IDS.join(', ')}.`);
  }
  if (new Set(views.map((view) => view.viewId)).size !== views.length) throw new Error('Monitor meta view IDs must be unique.');
  const close = viewsById['monitor-close'];
  if (!sameRectangle(close.screenRect1x, { x: 190, y: 107, width: 900, height: 506 })) {
    throw new Error('monitor-close screenRect1x must preserve the accepted title-screen aperture.');
  }
  return {
    schemaVersion: '1.0.0',
    recordType: 'monitor-meta-package',
    packageRevision: 'monitor-meta-r02',
    status: 'first-pass-integrated',
    viewsById: Object.freeze(viewsById),
  };
}

export function createMonitorMetaPreloadPlan(runtimePackage: MonitorMetaPackage, resolution: RuntimeAssetResolution): MonitorMetaPreloadPlan {
  const title = createMonitorMetaTitlePreloadPlan(runtimePackage, resolution);
  const ending = createMonitorMetaEndingPreloadPlan(runtimePackage, resolution);
  return { images: [...title.images, ...ending.images], titleRoom: title.titleRoom };
}

export function createMonitorMetaTitlePreloadPlan(
  runtimePackage: MonitorMetaPackage,
  resolution: RuntimeAssetResolution,
): MonitorMetaTitlePreloadPlan {
  const images = createMonitorMetaImages(runtimePackage, resolution, MONITOR_META_TITLE_FRAMES);
  const titleRoom = images[0];
  if (titleRoom === undefined || titleRoom.viewId !== 'monitor-close' || titleRoom.state !== 'live') {
    throw new Error('Monitor meta title preload plan is missing monitor-close/live.');
  }
  return { images, titleRoom };
}

export function createMonitorMetaEndingPreloadPlan(
  runtimePackage: MonitorMetaPackage,
  resolution: RuntimeAssetResolution,
): MonitorMetaEndingPreloadPlan {
  const images = createMonitorMetaImages(runtimePackage, resolution, MONITOR_META_ENDING_FRAMES);
  if (images.length !== 3) throw new Error('Monitor meta ending preload plan must contain exactly three images.');
  return { images };
}

function createMonitorMetaImages(
  runtimePackage: MonitorMetaPackage,
  resolution: RuntimeAssetResolution,
  frames: readonly (readonly [MonitorMetaViewId, MonitorMetaState])[],
): MonitorMetaPreloadImage[] {
  return frames.map(([viewId, state]) => {
    const representation = runtimePackage.viewsById[viewId].representations
      .find((candidate) => candidate.state === state && candidate.resolution === resolution);
    if (representation === undefined) throw new Error(`Missing ${viewId} ${state} ${resolution} monitor representation.`);
    return {
      viewId,
      state,
      resolution,
      key: representation.textureKey,
      url: representation.publicUrl,
      sha256: representation.sha256,
      binaryKey: `${representation.textureKey}::integrity-image`,
      dimensions: representation.dimensions,
      displayScale: representation.displayScale,
    };
  });
}

export function resolveMonitorMetaProjection(
  runtimePackage: MonitorMetaPackage,
  viewId: MonitorMetaViewId,
  state: MonitorMetaState,
  resolution: RuntimeAssetResolution,
) {
  const view = runtimePackage.viewsById[viewId];
  const representation = view.representations.find((candidate) => candidate.state === state && candidate.resolution === resolution);
  if (representation === undefined) throw new Error(`Missing ${viewId} ${state} ${resolution} monitor representation.`);
  return { view, representation, displayScale: representation.displayScale };
}

export function assertMonitorMetaTextureDimensions(
  plan: Pick<MonitorMetaPreloadPlan, 'images'> | MonitorMetaEndingPreloadPlan,
  getDimensions: (textureKey: string) => readonly [number, number] | undefined,
): void {
  for (const image of plan.images) {
    const actual = getDimensions(image.key);
    if (actual === undefined) throw new Error(`Missing loaded monitor meta texture '${image.key}'.`);
    if (actual[0] !== image.dimensions[0] || actual[1] !== image.dimensions[1]) {
      throw new Error(`${image.key} dimensions ${actual[0]}x${actual[1]} do not match the manifest ${image.dimensions[0]}x${image.dimensions[1]}.`);
    }
  }
}

function parseQualityTiers(value: unknown): void {
  const record = object(value, 'qualityTiers');
  exactKeys(record, ['default', '1x', '2x'], 'qualityTiers');
  literal(record.default, '1x', 'qualityTiers.default');
  parseQualityTier(record['1x'], '1x', [1280, 720], 1);
  parseQualityTier(record['2x'], '2x', [2560, 1440], 0.5);
}

function parseQualityTier(value: unknown, label: string, dimensions: readonly [number, number], displayScale: 1 | 0.5): void {
  const record = object(value, `qualityTiers.${label}`);
  exactKeys(record, ['dimensions', 'displayScale'], `qualityTiers.${label}`);
  tuple(record.dimensions, dimensions, `qualityTiers.${label}.dimensions`);
  literal(record.displayScale, displayScale, `qualityTiers.${label}.displayScale`);
}

function parseCameraPath(value: unknown): void {
  const record = object(value, 'cameraPath');
  exactKeys(record, ['type', 'viewOrder', 'entryOrder', 'endingOrder', 'sharedLensMm', 'sensorWidthMm', 'targetWorld', 'axisWorld', 'interpolation'], 'cameraPath');
  literal(record.type, 'perspective-dolly', 'cameraPath.type');
  tuple(record.viewOrder, MONITOR_META_VIEW_IDS, 'cameraPath.viewOrder');
  tuple(record.entryOrder, ['room-wide', 'monitor-mid', 'monitor-close', 'in-game'], 'cameraPath.entryOrder');
  tuple(record.endingOrder, ['in-game', 'monitor-close', 'monitor-mid', 'room-wide', 'room-wide/black'], 'cameraPath.endingOrder');
  literal(record.sharedLensMm, 50, 'cameraPath.sharedLensMm');
  literal(record.sensorWidthMm, 36, 'cameraPath.sensorWidthMm');
  finiteTuple(record.targetWorld, 3, 'cameraPath.targetWorld');
  tuple(record.axisWorld, [0, -1, 0], 'cameraPath.axisWorld');
  literal(record.interpolation, 'screen-normal-dolly', 'cameraPath.interpolation');
}

function parseProceduralOverlay(value: unknown): void {
  const record = object(value, 'proceduralOverlay');
  exactKeys(record, ['staticNoiseBaked', 'screenUiBaked', 'liveSignal', 'blackSignal', 'clipRegion', 'uiRegion', 'recommendedLayers'], 'proceduralOverlay');
  literal(record.staticNoiseBaked, false, 'proceduralOverlay.staticNoiseBaked');
  literal(record.screenUiBaked, false, 'proceduralOverlay.screenUiBaked');
  literal(record.liveSignal, 'procedural-static', 'proceduralOverlay.liveSignal');
  literal(record.blackSignal, 'unlit-black', 'proceduralOverlay.blackSignal');
  literal(record.clipRegion, 'screenRect1x', 'proceduralOverlay.clipRegion');
  literal(record.uiRegion, 'safeAreaRect1x', 'proceduralOverlay.uiRegion');
  tuple(record.recommendedLayers, ['blue-black-signal', 'static-noise', 'scanlines', 'chromatic-drift', 'title-ui'], 'proceduralOverlay.recommendedLayers');
}

function parseEnvironmentDesign(value: unknown): void {
  const record = object(value, 'environmentDesign');
  exactKeys(record, [
    'setting', 'recognitionPriority', 'monitorRole', 'observerCue', 'humanPresence',
    'readableText', 'requiredCues', 'palette', 'spatialComposition', 'lightingDesign',
    'continuityReference',
  ], 'environmentDesign');
  literal(record.setting, 'bright-warm-starter-home-office', 'environmentDesign.setting');
  literal(record.recognitionPriority, 'first-pass-broad-silhouettes', 'environmentDesign.recognitionPriority');
  literal(record.monitorRole, 'physical-counterpart-of-founder-workstation', 'environmentDesign.monitorRole');
  literal(record.observerCue, 'empty-chair-facing-starter-workstation', 'environmentDesign.observerCue');
  literal(record.humanPresence, 'absent', 'environmentDesign.humanPresence');
  literal(record.readableText, false, 'environmentDesign.readableText');
  tuple(record.requiredCues, HOME_OFFICE_REQUIRED_CUES, 'environmentDesign.requiredCues');
  tuple(record.palette, HOME_OFFICE_PALETTE, 'environmentDesign.palette');

  const spatial = object(record.spatialComposition, 'environmentDesign.spatialComposition');
  exactKeys(spatial, ['rackSide', 'relationVisibleInViews', 'scaleAuthority', 'ratioContracts'], 'environmentDesign.spatialComposition');
  literal(spatial.rackSide, 'screen-left-of-workstation', 'environmentDesign.spatialComposition.rackSide');
  tuple(spatial.relationVisibleInViews, ['monitor-mid', 'room-wide'], 'environmentDesign.spatialComposition.relationVisibleInViews');
  literal(spatial.scaleAuthority, 'starter-home-runtime-assets', 'environmentDesign.spatialComposition.scaleAuthority');
  const ratios = object(spatial.ratioContracts, 'environmentDesign.spatialComposition.ratioContracts');
  exactKeys(ratios, [
    'rackWidthToDeskWidth', 'rackHeightToDesktopTowerHeight', 'rackTopToMonitorTop',
    'monitorWidthToDeskWidth', 'chairSeatTopToDeskTop', 'chairBackTopToDeskTop',
  ], 'environmentDesign.spatialComposition.ratioContracts');
  tuple(ratios.rackWidthToDeskWidth, [0.45, 0.60], 'environmentDesign.spatialComposition.ratioContracts.rackWidthToDeskWidth');
  tuple(ratios.rackHeightToDesktopTowerHeight, [2.2, 2.9], 'environmentDesign.spatialComposition.ratioContracts.rackHeightToDesktopTowerHeight');
  tuple(ratios.rackTopToMonitorTop, [1.15, 1.45], 'environmentDesign.spatialComposition.ratioContracts.rackTopToMonitorTop');
  tuple(ratios.monitorWidthToDeskWidth, [0.30, 0.45], 'environmentDesign.spatialComposition.ratioContracts.monitorWidthToDeskWidth');
  tuple(ratios.chairSeatTopToDeskTop, [0.45, 0.55], 'environmentDesign.spatialComposition.ratioContracts.chairSeatTopToDeskTop');
  tuple(ratios.chairBackTopToDeskTop, [0.95, 1.15], 'environmentDesign.spatialComposition.ratioContracts.chairBackTopToDeskTop');

  const lighting = object(record.lightingDesign, 'environmentDesign.lightingDesign');
  exactKeys(lighting, ['mode', 'windowState', 'exposureEv', 'blackScreenRemainsUnlit'], 'environmentDesign.lightingDesign');
  literal(lighting.mode, 'bright-warm-starter-home', 'environmentDesign.lightingDesign.mode');
  literal(lighting.windowState, 'soft-daylight', 'environmentDesign.lightingDesign.windowState');
  literal(lighting.exposureEv, -0.25, 'environmentDesign.lightingDesign.exposureEv');
  literal(lighting.blackScreenRemainsUnlit, true, 'environmentDesign.lightingDesign.blackScreenRemainsUnlit');

  const continuity = object(record.continuityReference, 'environmentDesign.continuityReference');
  exactKeys(continuity, ['facilityId', 'fixedItems', 'formPackages', 'interpretation'], 'environmentDesign.continuityReference');
  literal(continuity.facilityId, 'home', 'environmentDesign.continuityReference.facilityId');
  tuple(continuity.fixedItems, ['home-personal-pc-desk:o000@(0,0)', 'home-compact-rack:o000@(0,2)'], 'environmentDesign.continuityReference.fixedItems');
  tuple(continuity.formPackages, ['personal-pc-desk-r02', 'compact-rack-c3-b-r01p02'], 'environmentDesign.continuityReference.formPackages');
  literal(continuity.interpretation, 'real-world-counterpart-not-exact-copy', 'environmentDesign.continuityReference.interpretation');
}

function parseBezelGeometry(value: unknown): void {
  const record = object(value, 'bezelGeometry');
  exactKeys(record, [
    'construction', 'objectName', 'cornerJoin', 'continuousCorners', 'innerBoundsWorld',
    'railWidthWorld', 'depthWorld', 'centerY',
  ], 'bezelGeometry');
  literal(record.construction, 'single-continuous-rectangular-ring', 'bezelGeometry.construction');
  literal(record.objectName, 'Bezel_Continuous_Rail', 'bezelGeometry.objectName');
  literal(record.cornerJoin, 'coplanar-continuous', 'bezelGeometry.cornerJoin');
  tuple(record.continuousCorners, ['top-left', 'top-right', 'bottom-right', 'bottom-left'], 'bezelGeometry.continuousCorners');
  const bounds = object(record.innerBoundsWorld, 'bezelGeometry.innerBoundsWorld');
  exactKeys(bounds, ['left', 'right', 'bottom', 'top'], 'bezelGeometry.innerBoundsWorld');
  literal(bounds.left, -0.22, 'bezelGeometry.innerBoundsWorld.left');
  literal(bounds.right, 0.22, 'bezelGeometry.innerBoundsWorld.right');
  literal(bounds.bottom, 1.096311111, 'bezelGeometry.innerBoundsWorld.bottom');
  literal(bounds.top, 1.343688889, 'bezelGeometry.innerBoundsWorld.top');
  literal(record.railWidthWorld, 0.022, 'bezelGeometry.railWidthWorld');
  literal(record.depthWorld, 0.012, 'bezelGeometry.depthWorld');
  literal(record.centerY, -0.075, 'bezelGeometry.centerY');
}

function parseView(value: unknown, context: string): MonitorMetaView {
  const record = object(value, context);
  exactKeys(record, ['viewId', 'narrativeRole', 'camera', 'screenQuad1x', 'screenRect1x', 'screenCenter1x', 'safeAreaRect1x', 'powerLed1x', 'representations'], context);
  if (!MONITOR_META_VIEW_IDS.includes(record.viewId as MonitorMetaViewId)) throw new Error(`${context}.viewId is invalid.`);
  const viewId = record.viewId as MonitorMetaViewId;
  literal(record.narrativeRole, VIEW_ROLES[viewId], `${context}.narrativeRole`);
  parseCamera(record.camera, `${context}.camera`);
  parseQuad(record.screenQuad1x, `${context}.screenQuad1x`);
  const screenRect1x = rectangle(record.screenRect1x, `${context}.screenRect1x`);
  finiteTuple(record.screenCenter1x, 2, `${context}.screenCenter1x`);
  const safeAreaRect1x = rectangle(record.safeAreaRect1x, `${context}.safeAreaRect1x`);
  parsePowerLed(record.powerLed1x, `${context}.powerLed1x`);
  const requiredStates: readonly MonitorMetaState[] = viewId === 'room-wide'
    ? MONITOR_META_STATES
    : ['live'];
  const requiredRepresentationCount = requiredStates.length * 2;
  if (!Array.isArray(record.representations) || record.representations.length !== requiredRepresentationCount) {
    throw new Error(`${context}.representations must contain exactly the shipping state and resolution pairs.`);
  }
  const representations = record.representations.map((entry, index) => parseRepresentation(entry, viewId, `${context}.representations[${index}]`));
  const identities = representations.map((entry) => `${entry.state}:${entry.resolution}`);
  if (new Set(identities).size !== requiredRepresentationCount
    || requiredStates.some((state) => !(['1x', '2x'] as const).every((resolution) => identities.includes(`${state}:${resolution}`)))) {
    throw new Error(`${context}.representations must provide unique state and resolution pairs.`);
  }
  if (representations.some(({ state }) => !requiredStates.includes(state))) {
    throw new Error(`${context}.representations include a non-shipping monitor state.`);
  }
  return { viewId, screenRect1x, safeAreaRect1x, representations };
}

function parseCamera(value: unknown, context: string): void {
  const record = object(value, context);
  exactKeys(record, ['location', 'target', 'lensMm', 'distanceFromScreen'], context);
  finiteTuple(record.location, 3, `${context}.location`);
  finiteTuple(record.target, 3, `${context}.target`);
  literal(record.lensMm, 50, `${context}.lensMm`);
  positiveNumber(record.distanceFromScreen, `${context}.distanceFromScreen`);
}

function parseRepresentation(value: unknown, viewId: MonitorMetaViewId, context: string): MonitorMetaRepresentation {
  const record = object(value, context);
  exactKeys(record, ['state', 'screenSignal', 'powerIndicator', 'resolution', 'pixelScale', 'displayScale', 'textureKey', 'publicUrl', 'sha256', 'dimensions'], context);
  if (!MONITOR_META_STATES.includes(record.state as MonitorMetaState)) throw new Error(`${context}.state is invalid.`);
  const state = record.state as MonitorMetaState;
  if (record.resolution !== '1x' && record.resolution !== '2x') throw new Error(`${context}.resolution is invalid.`);
  const resolution = record.resolution;
  const pixelScale = resolution === '1x' ? 1 : 2;
  const displayScale = resolution === '1x' ? 1 : 0.5;
  literal(record.pixelScale, pixelScale, `${context}.pixelScale`);
  literal(record.displayScale, displayScale, `${context}.displayScale`);
  literal(record.screenSignal, state === 'live' ? 'procedural-static' : 'unlit-black', `${context}.screenSignal`);
  literal(record.powerIndicator, state === 'live' ? 'cyan-on' : 'off', `${context}.powerIndicator`);
  const expected = representationIdentity(viewId, state, resolution);
  literal(record.textureKey, expected.textureKey, `${context}.textureKey`);
  literal(record.publicUrl, expected.publicUrl, `${context}.publicUrl`);
  const dimensions = finiteTuple(record.dimensions, 2, `${context}.dimensions`);
  tuple(dimensions, resolution === '1x' ? [1280, 720] : [2560, 1440], `${context}.dimensions`);
  return {
    state,
    screenSignal: state === 'live' ? 'procedural-static' : 'unlit-black',
    powerIndicator: state === 'live' ? 'cyan-on' : 'off',
    resolution,
    pixelScale,
    displayScale,
    textureKey: expected.textureKey,
    publicUrl: expected.publicUrl,
    sha256: sha256(record.sha256, `${context}.sha256`),
    dimensions: dimensions as readonly [number, number],
  };
}

function representationIdentity(viewId: MonitorMetaViewId, state: MonitorMetaState, resolution: RuntimeAssetResolution): { textureKey: string; publicUrl: string } {
  if (viewId === 'monitor-close' && state === 'live') return {
    textureKey: `llm.presentation::monitor-meta/room::monitor-meta-r02::${resolution}`,
    publicUrl: `/assets/runtime/monitor-meta/r02/monitor-meta-room_${resolution}.webp`,
  };
  if ((viewId === 'monitor-close' || viewId === 'monitor-mid') && state !== 'live') {
    throw new Error(`${viewId}/${state} is not part of the shipping monitor package.`);
  }
  return {
    textureKey: `llm.presentation::monitor-meta/${viewId}/${state}::monitor-meta-r02::${resolution}`,
    publicUrl: `/assets/runtime/monitor-meta/r02/monitor-meta-${viewId}_${state}_${resolution}.webp`,
  };
}

function parseQuad(value: unknown, context: string): void {
  if (!Array.isArray(value) || value.length !== 4) throw new Error(`${context} must contain four points.`);
  value.forEach((point, index) => finiteTuple(point, 2, `${context}[${index}]`));
}

function parsePowerLed(value: unknown, context: string): void {
  const record = object(value, context);
  exactKeys(record, ['center', 'radius'], context);
  finiteTuple(record.center, 2, `${context}.center`);
  positiveNumber(record.radius, `${context}.radius`);
}

function parseSource(value: unknown): void {
  const record = object(value, 'source');
  exactKeys(record, ['blendFile', 'buildScript', 'imageGenerationUsed'], 'source');
  nonEmptyString(record.blendFile, 'source.blendFile');
  nonEmptyString(record.buildScript, 'source.buildScript');
  literal(record.imageGenerationUsed, false, 'source.imageGenerationUsed');
}

function rectangle(value: unknown, context: string): MonitorMetaRectangle {
  const record = object(value, context);
  exactKeys(record, ['x', 'y', 'width', 'height'], context);
  return {
    x: finiteNumber(record.x, `${context}.x`),
    y: finiteNumber(record.y, `${context}.y`),
    width: positiveNumber(record.width, `${context}.width`),
    height: positiveNumber(record.height, `${context}.height`),
  };
}

function sameRectangle(left: MonitorMetaRectangle, right: MonitorMetaRectangle): boolean {
  return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height;
}

function object(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${context} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], context: string): void {
  const actual = Object.keys(record).sort();
  const wanted = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) throw new Error(`${context} keys must be exactly ${wanted.join(', ')}.`);
}

function literal<T extends string | number | boolean>(value: unknown, expected: T, context: string): asserts value is T {
  if (value !== expected) throw new Error(`${context} must be ${String(expected)}.`);
}

function finiteNumber(value: unknown, context: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be a finite number.`);
  return value;
}

function positiveNumber(value: unknown, context: string): number {
  const result = finiteNumber(value, context);
  if (result <= 0) throw new Error(`${context} must be positive.`);
  return result;
}

function nonEmptyString(value: unknown, context: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${context} must be a non-empty string.`);
  return value;
}

function finiteTuple(value: unknown, length: number, context: string): readonly number[] {
  if (!Array.isArray(value) || value.length !== length || value.some((entry) => typeof entry !== 'number' || !Number.isFinite(entry))) {
    throw new Error(`${context} must contain ${length} finite numbers.`);
  }
  return value as number[];
}

function tuple(value: unknown, expected: readonly unknown[], context: string): void {
  if (!Array.isArray(value) || JSON.stringify(value) !== JSON.stringify(expected)) throw new Error(`${context} must be ${JSON.stringify(expected)}.`);
}

function sha256(value: unknown, context: string): string {
  const digest = nonEmptyString(value, context);
  if (!/^[0-9A-F]{64}$/.test(digest)) throw new Error(`${context} must be an uppercase SHA-256 digest.`);
  return digest;
}
