import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import type { RuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';
import {
  WORKSTATION_ACTOR_SOCKET_NAMES,
  WORKSTATION_SEMANTIC_SOCKET_PAIRS,
  WORKSTATION_STATION_SOCKET_NAMES,
  assertSemanticWorkstationAttachmentContract,
  resolveSemanticWorkstationActorPresentation,
  resolveSemanticWorkstationCompositionDepthAnchor,
  type CharacterAuthorityReference,
  type SemanticWorkstationActorFrame,
  type SemanticWorkstationAttachment,
  type SemanticWorkstationClipAuthority,
  type SemanticWorkstationWorldSockets,
  type WorkstationActorSocketName,
  type WorkstationPoint1x,
  type WorkstationPointBU,
  type WorkstationStationSocketName,
} from './WorkstationAttachment';

export const PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_CACHE_KEY =
  'llm.personal-pc-desk::candidate-manifest::personal-pc-desk-r03';
export const PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256 =
  'AF44F49FA857A0CF79D715C7BCAB3794B6CDE1CC3785C072C3C1C55CE16778C6';
export const PERSONAL_PC_DESK_R03_ATTACHMENT_PROFILE_SHA256 =
  'A3F08324E2847F94417FED61A4ECB2507590AD5BD34EDB2E0201B8A7279DF3ED';
export const PERSONAL_PC_DESK_R03_POSE_PROFILE_SHA256 =
  '89141F710C86DEB7A0232CEA8B5D6300A996686260AC7FA7F40373EC74E2C170';
export const PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256 =
  '285ED7D985554C7A32CA0006A7DB64B64AC2BAEFEEF67C552CD3D64F12AE2B89';

export const PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY = Object.freeze({
  stableAssetId: 'pilot/character-c-3d-structure',
  revision: 'r04',
  candidateId: 'G-connected-human',
  sourceBlendSha256: '89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D',
  meshSha256: '50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F',
  rigRestSha256: 'E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F',
} as const satisfies CharacterAuthorityReference);

export interface PersonalPcDeskR03WorkstationAuthority {
  readonly stableAssetId: 'equipment/personal-pc-desk';
  readonly packageRevision: 'personal-pc-desk-r03';
  readonly attachmentSchemaRevision: 'r01';
  readonly attachmentProfileSha256: string;
}

export interface PersonalPcDeskR03Representation {
  readonly resolution: RuntimeAssetResolution;
  readonly pixelScale: 1 | 2;
  readonly textureKey: string;
  readonly publicUrl: string;
  readonly sha256: string;
  readonly dimensions: readonly [number, number];
}

export interface PersonalPcDeskR03ActorFrame extends SemanticWorkstationActorFrame {
  readonly frameIndex: number;
  readonly representations: readonly PersonalPcDeskR03Representation[];
}

export interface PersonalPcDeskR03ActorClip extends SemanticWorkstationClipAuthority {
  readonly frameRate: 8;
  readonly repeat: -1;
  readonly frames: readonly PersonalPcDeskR03ActorFrame[];
}

export interface PersonalPcDeskR03CandidatePackage {
  readonly schemaVersion: '2.0.0';
  readonly recordType: 'personal-pc-desk-semantic-character-package';
  readonly packageRevision: 'personal-pc-desk-r03';
  readonly status: 'candidate-awaiting-user-work-pose-visual-review' | 'runtime-ready';
  readonly runtimeAccepted: boolean;
  readonly visualKey: 'personal-pc-desk';
  readonly stableAssetId: 'equipment/personal-pc-desk';
  readonly orientation: 'o000';
  readonly orientationIntent: {
    readonly chairAdjacentBoundary: 'rear-y';
    readonly deskToChairWorldDirection: readonly [0, -1];
    readonly chairToWorkSurfaceWorldDirection: readonly [0, 1];
  };
  readonly logicalFootprint: readonly [2, 2];
  readonly projection: {
    readonly tileBasis1x: readonly [64, 32];
    readonly sourceBasis1x: readonly [WorkstationPoint1x, WorkstationPoint1x];
    readonly runtimeBasis1x: readonly [WorkstationPoint1x, WorkstationPoint1x];
    readonly canvas1x: readonly [256, 205];
    readonly canvas2x: readonly [512, 410];
  };
  readonly origin1x: WorkstationPoint1x;
  readonly hitPolygon1x: readonly WorkstationPoint1x[];
  readonly depthAnchor1x: WorkstationPoint1x;
  readonly depthAnchorRole: 'historical-furniture-selection-sort-only; semantic actor depth is separate';
  readonly shadow: PersonalPcDeskR03Shadow;
  readonly workstationAuthority: PersonalPcDeskR03WorkstationAuthority;
  readonly actorAttachment: SemanticWorkstationAttachment;
  readonly semanticComposition: {
    readonly layerOrder: readonly ['static', 'actor', 'chair-in'];
    readonly sharedCanvas: true;
    readonly alphaBottomPlacement: 'forbidden';
    readonly magicScreenOffset: 'forbidden';
  };
  readonly layersById: Readonly<Record<'static' | 'chair-in', readonly PersonalPcDeskR03Representation[]>>;
  readonly actorWorkClip: PersonalPcDeskR03ActorClip;
  readonly semanticSocketsWorldBU: {
    readonly station: SemanticWorkstationWorldSockets['station'];
    readonly actorFrames: readonly {
      readonly frameIndex: number;
      readonly actor: SemanticWorkstationWorldSockets['actor'];
    }[];
  };
  readonly technicalAcceptance: {
    readonly status: 'pass';
    readonly validationPublicUrl?: string;
    readonly validationSha256: string;
    readonly runtimePromotionGate: 'status-runtime-ready-and-runtimeAccepted-true-required';
  };
}

export type PersonalPcDeskR03RuntimePackage = Omit<
  PersonalPcDeskR03CandidatePackage,
  'status' | 'runtimeAccepted'
> & {
  readonly status: 'runtime-ready';
  readonly runtimeAccepted: true;
};

export interface PersonalPcDeskR03Shadow {
  readonly enabled: true;
  readonly centerPixels1x: WorkstationPoint1x;
  readonly radiusPixels1x: WorkstationPoint1x;
  readonly softRadiusPixels1x: number;
  readonly alpha: number;
  readonly color: '#0B1722';
  readonly ringCount: 8;
  readonly bakedIntoLayers: false;
}

export interface PersonalPcDeskR03PreloadImage extends PersonalPcDeskR03Representation {
  readonly component: 'static' | 'actor' | 'chair-in';
  readonly frameIndex?: number;
  readonly key: string;
  readonly url: string;
  readonly binaryKey: string;
  readonly displayScale: 1 | 0.5;
}

export interface PersonalPcDeskR03CandidatePresentation {
  readonly staticLayer: PersonalPcDeskR03PreloadImage;
  readonly chairInLayer: PersonalPcDeskR03PreloadImage;
  readonly actorFrames: readonly (PersonalPcDeskR03PreloadImage & { readonly frameIndex: number })[];
  readonly actorPresentation: ReturnType<typeof resolveSemanticWorkstationActorPresentation>;
  readonly actorAnimation: { readonly frameRate: 8; readonly repeat: -1 };
  readonly semanticCompositionOrder: readonly ['static', 'actor', 'chair-in'];
  readonly nativeStationDisplayOrigin: WorkstationPoint1x;
  readonly nativeHitPolygon: readonly WorkstationPoint1x[];
  readonly stationDisplayScale: 1 | 0.5;
  readonly worldCompositionDepthAnchor: { readonly x: number; readonly y: number };
  readonly shadow: PersonalPcDeskR03Shadow;
}

export type PersonalPcDeskR03SemanticPresentation = Omit<
  PersonalPcDeskR03CandidatePresentation,
  'staticLayer' | 'chairInLayer' | 'actorFrames'
>;

const SHA256 = /^[A-F0-9]{64}$/;
const FURNITURE_COMPONENTS = ['static', 'chair-in'] as const;
const EXPECTED_ROOT_KEYS = [
  'schemaVersion', 'recordType', 'packageRevision', 'status', 'runtimeAccepted', 'visualKey',
  'stableAssetId', 'orientation', 'orientationIntent', 'logicalFootprint', 'projection',
  'origin1x', 'hitPolygon1x', 'depthAnchor1x', 'depthAnchorRole', 'shadow',
  'workstationAuthority', 'workstationAttachmentProfile', 'poseProfile', 'actorAttachment',
  'semanticComposition', 'layers', 'actorWorkClip', 'semanticSocketsWorldBU', 'source',
  'review', 'technicalAcceptance',
] as const;

export function parsePersonalPcDeskR03CandidatePackage(
  value: unknown,
): PersonalPcDeskR03CandidatePackage {
  const root = object(value, 'personal PC desk r03 candidate manifest');
  exactKeys(root, EXPECTED_ROOT_KEYS, 'personal PC desk r03 candidate manifest');
  literal(root.schemaVersion, '2.0.0', 'schemaVersion');
  literal(root.recordType, 'personal-pc-desk-semantic-character-package', 'recordType');
  literal(root.packageRevision, 'personal-pc-desk-r03', 'packageRevision');
  const status = enumValue(root.status, [
    'candidate-awaiting-user-work-pose-visual-review',
    'runtime-ready',
  ] as const, 'status');
  if (typeof root.runtimeAccepted !== 'boolean') throw new Error('runtimeAccepted must be boolean.');
  if ((status === 'runtime-ready') !== root.runtimeAccepted) {
    throw new Error('Personal PC desk r03 status and runtimeAccepted must change together.');
  }
  const technicalAcceptance = parseTechnicalAcceptance(root.technicalAcceptance);
  literal(root.visualKey, 'personal-pc-desk', 'visualKey');
  literal(root.stableAssetId, 'equipment/personal-pc-desk', 'stableAssetId');
  literal(root.orientation, 'o000', 'orientation');
  const orientationIntent = parseOrientationIntent(root.orientationIntent);
  tuple(root.logicalFootprint, [2, 2], 'logicalFootprint');
  const projection = parseProjection(root.projection);
  const origin1x = point1x(root.origin1x, 'origin1x');
  const hitPolygon1x = points1x(root.hitPolygon1x, 4, 'hitPolygon1x');
  const depthAnchor1x = point1x(root.depthAnchor1x, 'depthAnchor1x');
  literal(
    root.depthAnchorRole,
    'historical-furniture-selection-sort-only; semantic actor depth is separate',
    'depthAnchorRole',
  );
  const shadow = parseShadow(root.shadow);
  const workstationAuthority = parseWorkstationAuthority(root.workstationAuthority);
  const semanticComposition = parseSemanticComposition(root.semanticComposition);
  const attachment = parseAttachment(
    root.actorAttachment,
    workstationAuthority,
    semanticComposition.layerOrder,
  );
  const actorWorkClip = parseActorClip(root.actorWorkClip);
  assertCharacterAuthority(attachment.characterAuthority, 'actorAttachment.characterAuthority');
  assertCharacterAuthority(actorWorkClip.characterAuthority, 'actorWorkClip.characterAuthority');
  const workstationProfile = parseHashedProfile(root.workstationAttachmentProfile, 'workstationAttachmentProfile');
  if (workstationProfile.sha256 !== workstationAuthority.attachmentProfileSha256) {
    throw new Error('Workstation attachment profile SHA-256 does not match workstation authority.');
  }
  const poseProfile = parseHashedProfile(root.poseProfile, 'poseProfile');
  if (poseProfile.sha256 !== attachment.poseProfileSha256) {
    throw new Error('Pose profile SHA-256 does not match actor attachment.');
  }
  assertProfilePayloadIdentity(workstationProfile.payload, poseProfile.payload, workstationAuthority, attachment);
  const layersById = parseFurnitureLayers(root.layers);
  const semanticSocketsWorldBU = parseSemanticWorldSockets(root.semanticSocketsWorldBU);
  parseSource(root.source);
  parseReview(root.review);

  actorWorkClip.frames.forEach((frame, index) => {
    const evidence = semanticSocketsWorldBU.actorFrames[index];
    if (evidence === undefined || evidence.frameIndex !== frame.frameIndex) {
      throw new Error(`Missing matching world-BU socket evidence for actor frame ${frame.frameIndex}.`);
    }
    assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: orientationIntent.chairToWorkSurfaceWorldDirection,
      actorClip: actorWorkClip,
      actorFrame: frame,
      semanticSocketsWorldBU: { station: semanticSocketsWorldBU.station, actor: evidence.actor },
    });
  });
  assertStableActorProjectionSockets(actorWorkClip.frames);

  return {
    schemaVersion: '2.0.0',
    recordType: 'personal-pc-desk-semantic-character-package',
    packageRevision: 'personal-pc-desk-r03',
    status,
    runtimeAccepted: root.runtimeAccepted,
    visualKey: 'personal-pc-desk',
    stableAssetId: 'equipment/personal-pc-desk',
    orientation: 'o000',
    orientationIntent,
    logicalFootprint: [2, 2],
    projection,
    origin1x,
    hitPolygon1x,
    depthAnchor1x,
    depthAnchorRole: 'historical-furniture-selection-sort-only; semantic actor depth is separate',
    shadow,
    workstationAuthority,
    actorAttachment: attachment,
    semanticComposition,
    layersById,
    actorWorkClip,
    semanticSocketsWorldBU,
    technicalAcceptance,
  };
}

export function createPersonalPcDeskR03SemanticPackageFromItemAtlas(
  itemAtlas: RuntimeItemAtlasPackage,
): PersonalPcDeskR03CandidatePackage {
  const root = object(itemAtlas.semanticCatalog.personalPcDeskR03, 'item atlas personal PC desk r03 semantics');
  exactKeys(root, [
    'schemaVersion', 'recordType', 'packageRevision', 'status', 'runtimeAccepted', 'visualKey',
    'stableAssetId', 'orientation', 'orientationIntent', 'logicalFootprint', 'projection',
    'origin1x', 'hitPolygon1x', 'depthAnchor1x', 'depthAnchorRole', 'shadow',
    'workstationAuthority', 'workstationAttachmentProfile', 'poseProfile', 'actorAttachment',
    'semanticComposition', 'semanticSocketsWorldBU', 'actorWorkClip', 'technicalAcceptance',
  ], 'item atlas personal PC desk r03 semantics');
  literal(root.schemaVersion, '2.0.0', 'derived r03 schemaVersion');
  literal(root.recordType, 'personal-pc-desk-semantic-character-package', 'derived r03 recordType');
  literal(root.packageRevision, 'personal-pc-desk-r03', 'derived r03 packageRevision');
  literal(root.status, 'candidate-awaiting-user-work-pose-visual-review', 'derived r03 status');
  literal(root.runtimeAccepted, false, 'derived r03 runtimeAccepted');
  literal(root.visualKey, 'personal-pc-desk', 'derived r03 visualKey');
  literal(root.stableAssetId, 'equipment/personal-pc-desk', 'derived r03 stableAssetId');
  literal(root.orientation, 'o000', 'derived r03 orientation');
  const orientationIntent = parseOrientationIntent(root.orientationIntent);
  tuple(root.logicalFootprint, [2, 2], 'derived r03 logicalFootprint');
  const projection = parseProjection(root.projection);
  const origin1x = point1x(root.origin1x, 'derived r03 origin1x');
  const hitPolygon1x = points1x(root.hitPolygon1x, 4, 'derived r03 hitPolygon1x');
  const depthAnchor1x = point1x(root.depthAnchor1x, 'derived r03 depthAnchor1x');
  literal(
    root.depthAnchorRole,
    'historical-furniture-selection-sort-only; semantic actor depth is separate',
    'derived r03 depthAnchorRole',
  );
  const shadow = parseShadow(root.shadow);
  const workstationAuthority = parseWorkstationAuthority(root.workstationAuthority);
  const semanticComposition = parseSemanticComposition(root.semanticComposition);
  const attachment = parseAttachment(root.actorAttachment, workstationAuthority, semanticComposition.layerOrder);
  const actorWorkClip = parseSemanticActorClip(root.actorWorkClip);
  assertCharacterAuthority(attachment.characterAuthority, 'derived actorAttachment.characterAuthority');
  assertCharacterAuthority(actorWorkClip.characterAuthority, 'derived actorWorkClip.characterAuthority');
  const workstationProfile = parseHashedProfile(root.workstationAttachmentProfile, 'derived workstationAttachmentProfile');
  if (workstationProfile.sha256 !== workstationAuthority.attachmentProfileSha256) {
    throw new Error('Derived workstation attachment profile SHA-256 does not match workstation authority.');
  }
  const poseProfile = parseHashedProfile(root.poseProfile, 'derived poseProfile');
  if (poseProfile.sha256 !== attachment.poseProfileSha256) {
    throw new Error('Derived pose profile SHA-256 does not match actor attachment.');
  }
  assertProfilePayloadIdentity(workstationProfile.payload, poseProfile.payload, workstationAuthority, attachment);
  const semanticSocketsWorldBU = parseSemanticWorldSockets(root.semanticSocketsWorldBU);
  actorWorkClip.frames.forEach((frame, index) => {
    const evidence = semanticSocketsWorldBU.actorFrames[index];
    if (evidence === undefined || evidence.frameIndex !== frame.frameIndex) {
      throw new Error(`Missing derived world-BU socket evidence for actor frame ${frame.frameIndex}.`);
    }
    assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: orientationIntent.chairToWorkSurfaceWorldDirection,
      actorClip: actorWorkClip,
      actorFrame: frame,
      semanticSocketsWorldBU: { station: semanticSocketsWorldBU.station, actor: evidence.actor },
    });
  });
  assertStableActorProjectionSockets(actorWorkClip.frames);
  const technical = object(root.technicalAcceptance, 'derived r03 technicalAcceptance');
  exactKeys(technical, ['status', 'validationSha256', 'runtimePromotionGate'], 'derived r03 technicalAcceptance');
  literal(technical.status, 'pass', 'derived technicalAcceptance.status');
  literal(
    technical.validationSha256,
    PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
    'derived technicalAcceptance.validationSha256',
  );
  literal(
    technical.runtimePromotionGate,
    'status-runtime-ready-and-runtimeAccepted-true-required',
    'derived technicalAcceptance.runtimePromotionGate',
  );
  return {
    schemaVersion: '2.0.0',
    recordType: 'personal-pc-desk-semantic-character-package',
    packageRevision: 'personal-pc-desk-r03',
    status: 'candidate-awaiting-user-work-pose-visual-review',
    runtimeAccepted: false,
    visualKey: 'personal-pc-desk',
    stableAssetId: 'equipment/personal-pc-desk',
    orientation: 'o000',
    orientationIntent,
    logicalFootprint: [2, 2],
    projection,
    origin1x,
    hitPolygon1x,
    depthAnchor1x,
    depthAnchorRole: 'historical-furniture-selection-sort-only; semantic actor depth is separate',
    shadow,
    workstationAuthority,
    actorAttachment: attachment,
    semanticComposition,
    layersById: { static: [], 'chair-in': [] },
    actorWorkClip,
    semanticSocketsWorldBU,
    technicalAcceptance: {
      status: 'pass',
      validationSha256: PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
      runtimePromotionGate: 'status-runtime-ready-and-runtimeAccepted-true-required',
    },
  };
}

export function createPersonalPcDeskR03CandidatePreloadPlan(
  runtimePackage: PersonalPcDeskR03CandidatePackage,
  resolution: RuntimeAssetResolution,
): { readonly images: readonly PersonalPcDeskR03PreloadImage[] } {
  const furniture = FURNITURE_COMPONENTS.map((component) => toPreloadImage(
    component,
    requireRepresentation(runtimePackage.layersById[component], resolution, component),
  ));
  const actorFrames = runtimePackage.actorWorkClip.frames.map((frame) => toPreloadImage(
    'actor',
    requireRepresentation(frame.representations, resolution, `actor frame ${frame.frameIndex}`),
    frame.frameIndex,
  ));
  return { images: [furniture[0], ...actorFrames, furniture[1]] };
}

export function assertPersonalPcDeskR03RuntimeRegistrationApproved(
  runtimePackage: PersonalPcDeskR03CandidatePackage,
): asserts runtimePackage is PersonalPcDeskR03RuntimePackage {
  if (runtimePackage.status !== 'runtime-ready' || runtimePackage.runtimeAccepted !== true) {
    throw new Error('Personal PC desk r03 runtime registration remains unapproved; candidate presentation only.');
  }
}

export function resolvePersonalPcDeskR03CandidatePresentation(
  runtimePackage: PersonalPcDeskR03CandidatePackage,
  resolution: RuntimeAssetResolution,
  stationWorldPosition: { readonly x: number; readonly y: number },
): PersonalPcDeskR03CandidatePresentation {
  const plan = createPersonalPcDeskR03CandidatePreloadPlan(runtimePackage, resolution);
  const staticLayer = requirePreloadComponent(plan.images, 'static');
  const chairInLayer = requirePreloadComponent(plan.images, 'chair-in');
  const actorFrames = plan.images.filter(
    (image): image is PersonalPcDeskR03PreloadImage & { readonly frameIndex: number } => (
      image.component === 'actor' && image.frameIndex !== undefined
    ),
  );
  const frame = runtimePackage.actorWorkClip.frames[0]!;
  const evidence = runtimePackage.semanticSocketsWorldBU.actorFrames[0]!;
  const actorPresentation = resolveSemanticWorkstationActorPresentation({
    stationWorldPosition,
    stationDisplayOrigin1x: runtimePackage.origin1x,
    pixelScale: staticLayer.pixelScale,
    attachment: runtimePackage.actorAttachment,
    workstationForwardWorldDirection: runtimePackage.orientationIntent.chairToWorkSurfaceWorldDirection,
    actorClip: runtimePackage.actorWorkClip,
    actorFrame: frame,
    semanticSocketsWorldBU: {
      station: runtimePackage.semanticSocketsWorldBU.station,
      actor: evidence.actor,
    },
  });
  return {
    staticLayer,
    chairInLayer,
    actorFrames,
    actorPresentation,
    actorAnimation: {
      frameRate: runtimePackage.actorWorkClip.frameRate,
      repeat: runtimePackage.actorWorkClip.repeat,
    },
    semanticCompositionOrder: runtimePackage.semanticComposition.layerOrder,
    nativeStationDisplayOrigin: [
      runtimePackage.origin1x[0] * staticLayer.pixelScale,
      runtimePackage.origin1x[1] * staticLayer.pixelScale,
    ],
    nativeHitPolygon: runtimePackage.hitPolygon1x.map(([x, y]) => [
      x * staticLayer.pixelScale,
      y * staticLayer.pixelScale,
    ]),
    stationDisplayScale: staticLayer.displayScale,
    worldCompositionDepthAnchor: resolveSemanticWorkstationCompositionDepthAnchor({
      stationWorldPosition,
      stationDisplayOrigin1x: runtimePackage.origin1x,
      attachment: runtimePackage.actorAttachment,
    }),
    shadow: runtimePackage.shadow,
  };
}

export function resolvePersonalPcDeskR03SemanticPresentation(
  runtimePackage: PersonalPcDeskR03CandidatePackage,
  resolution: RuntimeAssetResolution,
  stationWorldPosition: { readonly x: number; readonly y: number },
): PersonalPcDeskR03SemanticPresentation {
  const pixelScale = resolution === '1x' ? 1 : 2;
  const frame = runtimePackage.actorWorkClip.frames[0]!;
  const evidence = runtimePackage.semanticSocketsWorldBU.actorFrames[0]!;
  const actorPresentation = resolveSemanticWorkstationActorPresentation({
    stationWorldPosition,
    stationDisplayOrigin1x: runtimePackage.origin1x,
    pixelScale,
    attachment: runtimePackage.actorAttachment,
    workstationForwardWorldDirection: runtimePackage.orientationIntent.chairToWorkSurfaceWorldDirection,
    actorClip: runtimePackage.actorWorkClip,
    actorFrame: frame,
    semanticSocketsWorldBU: {
      station: runtimePackage.semanticSocketsWorldBU.station,
      actor: evidence.actor,
    },
  });
  return {
    actorPresentation,
    actorAnimation: {
      frameRate: runtimePackage.actorWorkClip.frameRate,
      repeat: runtimePackage.actorWorkClip.repeat,
    },
    semanticCompositionOrder: runtimePackage.semanticComposition.layerOrder,
    nativeStationDisplayOrigin: [
      runtimePackage.origin1x[0] * pixelScale,
      runtimePackage.origin1x[1] * pixelScale,
    ],
    nativeHitPolygon: runtimePackage.hitPolygon1x.map(([x, y]) => [x * pixelScale, y * pixelScale]),
    stationDisplayScale: (1 / pixelScale) as 1 | 0.5,
    worldCompositionDepthAnchor: resolveSemanticWorkstationCompositionDepthAnchor({
      stationWorldPosition,
      stationDisplayOrigin1x: runtimePackage.origin1x,
      attachment: runtimePackage.actorAttachment,
    }),
    shadow: runtimePackage.shadow,
  };
}

export function assertPersonalPcDeskR03CandidateTextureDimensions(
  plan: { readonly images: readonly PersonalPcDeskR03PreloadImage[] },
  getDimensions: (textureKey: string) => readonly [number, number] | undefined,
): void {
  for (const image of plan.images) {
    const actual = getDimensions(image.key);
    if (actual === undefined) throw new Error(`Missing loaded personal PC desk r03 texture '${image.key}'.`);
    if (actual[0] !== image.dimensions[0] || actual[1] !== image.dimensions[1]) {
      throw new Error(`${image.key} dimensions do not match the r03 manifest.`);
    }
  }
}

function parseOrientationIntent(value: unknown): PersonalPcDeskR03CandidatePackage['orientationIntent'] {
  const record = object(value, 'orientationIntent');
  exactKeys(record, [
    'chairAdjacentBoundary', 'deskToChairWorldDirection', 'chairToWorkSurfaceWorldDirection',
  ], 'orientationIntent');
  literal(record.chairAdjacentBoundary, 'rear-y', 'orientationIntent.chairAdjacentBoundary');
  tuple(record.deskToChairWorldDirection, [0, -1], 'orientationIntent.deskToChairWorldDirection');
  tuple(record.chairToWorkSurfaceWorldDirection, [0, 1], 'orientationIntent.chairToWorkSurfaceWorldDirection');
  return {
    chairAdjacentBoundary: 'rear-y',
    deskToChairWorldDirection: [0, -1],
    chairToWorkSurfaceWorldDirection: [0, 1],
  };
}

function parseProjection(value: unknown): PersonalPcDeskR03CandidatePackage['projection'] {
  const record = object(value, 'projection');
  exactKeys(record, [
    'tileBasis1x', 'sourceBasis1x', 'runtimeBasis1x', 'canvas1x', 'canvas2x',
  ], 'projection');
  tuple(record.tileBasis1x, [64, 32], 'projection.tileBasis1x');
  const sourceBasis1x = pairOfPoints(record.sourceBasis1x, 'projection.sourceBasis1x');
  const runtimeBasis1x = pairOfPoints(record.runtimeBasis1x, 'projection.runtimeBasis1x');
  assertClosePoints(sourceBasis1x, [[32, -16], [-32, -16]], 'projection.sourceBasis1x');
  assertClosePoints(runtimeBasis1x, [[32, 16], [-32, 16]], 'projection.runtimeBasis1x');
  tuple(record.canvas1x, [256, 205], 'projection.canvas1x');
  tuple(record.canvas2x, [512, 410], 'projection.canvas2x');
  return {
    tileBasis1x: [64, 32],
    sourceBasis1x,
    runtimeBasis1x,
    canvas1x: [256, 205],
    canvas2x: [512, 410],
  };
}

function parseWorkstationAuthority(value: unknown): PersonalPcDeskR03WorkstationAuthority {
  const record = object(value, 'workstationAuthority');
  exactKeys(record, [
    'stableAssetId', 'packageRevision', 'attachmentSchemaRevision', 'attachmentProfileSha256',
  ], 'workstationAuthority');
  literal(record.stableAssetId, 'equipment/personal-pc-desk', 'workstationAuthority.stableAssetId');
  literal(record.packageRevision, 'personal-pc-desk-r03', 'workstationAuthority.packageRevision');
  literal(record.attachmentSchemaRevision, 'r01', 'workstationAuthority.attachmentSchemaRevision');
  const attachmentProfileSha256 = literal(
    record.attachmentProfileSha256,
    PERSONAL_PC_DESK_R03_ATTACHMENT_PROFILE_SHA256,
    'workstationAuthority.attachmentProfileSha256',
  );
  return {
    stableAssetId: 'equipment/personal-pc-desk',
    packageRevision: 'personal-pc-desk-r03',
    attachmentSchemaRevision: 'r01',
    attachmentProfileSha256,
  };
}

function parseAttachment(
  value: unknown,
  expectedWorkstationAuthority: PersonalPcDeskR03WorkstationAuthority,
  semanticCompositionOrder: readonly ['static', 'actor', 'chair-in'],
): SemanticWorkstationAttachment {
  const record = object(value, 'actorAttachment');
  exactKeys(record, [
    'poseProfileId', 'poseProfileRevision', 'poseProfileSha256', 'facing', 'bindingMode',
    'characterAuthority', 'workstationAuthority', 'stationSockets1x',
    'stationSocketRegionsWorldBU', 'pairedSockets', 'gazeBinding', 'rootBinding', 'depthBinding',
  ], 'actorAttachment');
  literal(record.poseProfileId, 'character-c/G-connected-human/work-seated-personal-pc-r03', 'actorAttachment.poseProfileId');
  literal(record.poseProfileRevision, 'r03', 'actorAttachment.poseProfileRevision');
  const poseProfileSha256 = literal(
    record.poseProfileSha256,
    PERSONAL_PC_DESK_R03_POSE_PROFILE_SHA256,
    'actorAttachment.poseProfileSha256',
  );
  const facing = parseFacing(record.facing);
  literal(record.bindingMode, 'paired-semantic-sockets', 'actorAttachment.bindingMode');
  const characterAuthority = parseCharacterAuthority(record.characterAuthority, 'actorAttachment.characterAuthority');
  const workstationAuthority = parseWorkstationAuthority(record.workstationAuthority);
  assertSameRecord(workstationAuthority, expectedWorkstationAuthority, 'actor attachment workstation authority');
  const stationSockets1x = parsePointRecord1x(
    record.stationSockets1x,
    WORKSTATION_STATION_SOCKET_NAMES,
    'actorAttachment.stationSockets1x',
  );
  parseStationSocketRegions(record.stationSocketRegionsWorldBU);
  const pairedSockets = parseSocketPairs(record.pairedSockets);
  const gazeBinding = parseGazeBinding(record.gazeBinding);
  const rootBinding = parseRootBinding(record.rootBinding);
  const depthBinding = parseDepthBinding(record.depthBinding);
  return {
    poseProfileId: 'character-c/G-connected-human/work-seated-personal-pc-r03',
    poseProfileRevision: 'r03',
    poseProfileSha256,
    facing,
    bindingMode: 'paired-semantic-sockets',
    characterAuthority,
    stationSockets1x,
    pairedSockets,
    gazeBinding,
    rootBinding,
    depthBinding,
    semanticCompositionOrder,
  };
}

function parseActorClip(value: unknown): PersonalPcDeskR03ActorClip {
  const record = object(value, 'actorWorkClip');
  exactKeys(record, [
    'state', 'poseProfileId', 'poseProfileRevision', 'poseProfileSha256',
    'characterAuthority', 'frameRate', 'repeat', 'frames',
  ], 'actorWorkClip');
  literal(record.state, 'work', 'actorWorkClip.state');
  literal(record.poseProfileId, 'character-c/G-connected-human/work-seated-personal-pc-r03', 'actorWorkClip.poseProfileId');
  literal(record.poseProfileRevision, 'r03', 'actorWorkClip.poseProfileRevision');
  const poseProfileSha256 = literal(
    record.poseProfileSha256,
    PERSONAL_PC_DESK_R03_POSE_PROFILE_SHA256,
    'actorWorkClip.poseProfileSha256',
  );
  const characterAuthority = parseCharacterAuthority(record.characterAuthority, 'actorWorkClip.characterAuthority');
  literal(record.frameRate, 8, 'actorWorkClip.frameRate');
  literal(record.repeat, -1, 'actorWorkClip.repeat');
  if (!Array.isArray(record.frames) || record.frames.length !== 8) {
    throw new Error('actorWorkClip.frames must contain exactly eight frames.');
  }
  const frames = record.frames.map((entry, index) => parseActorFrame(entry, index));
  return {
    state: 'work',
    poseProfileId: 'character-c/G-connected-human/work-seated-personal-pc-r03',
    poseProfileRevision: 'r03',
    poseProfileSha256,
    characterAuthority,
    frameRate: 8,
    repeat: -1,
    frames,
  };
}

function parseSemanticActorClip(value: unknown): PersonalPcDeskR03ActorClip {
  const record = object(value, 'derived actorWorkClip');
  exactKeys(record, [
    'state', 'poseProfileId', 'poseProfileRevision', 'poseProfileSha256',
    'characterAuthority', 'frameRate', 'repeat', 'frames',
  ], 'derived actorWorkClip');
  literal(record.state, 'work', 'derived actorWorkClip.state');
  literal(record.poseProfileId, 'character-c/G-connected-human/work-seated-personal-pc-r03', 'derived actorWorkClip.poseProfileId');
  literal(record.poseProfileRevision, 'r03', 'derived actorWorkClip.poseProfileRevision');
  const poseProfileSha256 = literal(
    record.poseProfileSha256,
    PERSONAL_PC_DESK_R03_POSE_PROFILE_SHA256,
    'derived actorWorkClip.poseProfileSha256',
  );
  const characterAuthority = parseCharacterAuthority(record.characterAuthority, 'derived actorWorkClip.characterAuthority');
  literal(record.frameRate, 8, 'derived actorWorkClip.frameRate');
  literal(record.repeat, -1, 'derived actorWorkClip.repeat');
  if (!Array.isArray(record.frames) || record.frames.length !== 8) {
    throw new Error('Derived actorWorkClip.frames must contain exactly eight semantic frames.');
  }
  const frames = record.frames.map((entry, index): PersonalPcDeskR03ActorFrame => {
    const frame = object(entry, `derived actorWorkClip.frames[${index}]`);
    exactKeys(frame, ['frameIndex', 'actorSockets1x'], `derived actorWorkClip.frames[${index}]`);
    literal(frame.frameIndex, index, `derived actorWorkClip.frames[${index}].frameIndex`);
    return {
      frameIndex: index,
      representations: [],
      actorSockets1x: parsePointRecord1x(
        frame.actorSockets1x,
        WORKSTATION_ACTOR_SOCKET_NAMES,
        `derived actorWorkClip.frames[${index}].actorSockets1x`,
      ),
    };
  });
  return {
    state: 'work',
    poseProfileId: 'character-c/G-connected-human/work-seated-personal-pc-r03',
    poseProfileRevision: 'r03',
    poseProfileSha256,
    characterAuthority,
    frameRate: 8,
    repeat: -1,
    frames,
  };
}

function parseActorFrame(value: unknown, expectedFrameIndex: number): PersonalPcDeskR03ActorFrame {
  const record = object(value, `actorWorkClip.frames[${expectedFrameIndex}]`);
  exactKeys(record, ['frameIndex', 'representations', 'actorSockets1x'], `actorWorkClip.frames[${expectedFrameIndex}]`);
  literal(record.frameIndex, expectedFrameIndex, `actorWorkClip.frames[${expectedFrameIndex}].frameIndex`);
  return {
    frameIndex: expectedFrameIndex,
    representations: parseRepresentations(record.representations, 'actor-work', expectedFrameIndex),
    actorSockets1x: parsePointRecord1x(
      record.actorSockets1x,
      WORKSTATION_ACTOR_SOCKET_NAMES,
      `actorWorkClip.frames[${expectedFrameIndex}].actorSockets1x`,
    ),
  };
}

function parseFurnitureLayers(
  value: unknown,
): Readonly<Record<'static' | 'chair-in', readonly PersonalPcDeskR03Representation[]>> {
  if (!Array.isArray(value) || value.length !== 2) throw new Error('r03 layers must contain static and chair-in exactly once.');
  const rows = value.map((entry, index) => {
    const record = object(entry, `layers[${index}]`);
    exactKeys(record, ['layer', 'representations'], `layers[${index}]`);
    const layer = enumValue(record.layer, FURNITURE_COMPONENTS, `layers[${index}].layer`);
    return { layer, representations: parseRepresentations(record.representations, layer) };
  });
  if (rows[0]?.layer !== 'static' || rows[1]?.layer !== 'chair-in') {
    throw new Error('r03 furniture layer order must be static then chair-in.');
  }
  return { static: rows[0].representations, 'chair-in': rows[1].representations };
}

function parseRepresentations(
  value: unknown,
  kind: 'static' | 'chair-in' | 'actor-work',
  frameIndex?: number,
): readonly PersonalPcDeskR03Representation[] {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${kind} must provide exactly 1x and 2x representations.`);
  return value.map((entry, index) => {
    const context = `${kind}.representations[${index}]`;
    const record = object(entry, context);
    exactKeys(record, ['resolution', 'pixelScale', 'textureKey', 'publicUrl', 'sha256', 'dimensions'], context);
    const resolution = enumValue(record.resolution, ['1x', '2x'] as const, `${context}.resolution`);
    if (resolution !== (index === 0 ? '1x' : '2x')) throw new Error(`${kind} representation order must be 1x then 2x.`);
    const pixelScale = resolution === '1x' ? 1 : 2;
    literal(record.pixelScale, pixelScale, `${context}.pixelScale`);
    const actorToken = frameIndex === undefined ? kind : `actor-work::${String(frameIndex).padStart(2, '0')}`;
    const expectedKey = `llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::${actorToken}::${resolution}`;
    literal(record.textureKey, expectedKey, `${context}.textureKey`);
    const filename = frameIndex === undefined
      ? `personal-pc-desk_o000_${kind}_${resolution}.png`
      : `personal-pc-desk_o000_actor-work-${String(frameIndex).padStart(2, '0')}_${resolution}.png`;
    const expectedUrl = legacyPersonalPcDeskR03Url(filename);
    literal(record.publicUrl, expectedUrl, `${context}.publicUrl`);
    const dimensions = tuple(
      record.dimensions,
      resolution === '1x' ? [256, 205] : [512, 410],
      `${context}.dimensions`,
    ) as readonly [number, number];
    return {
      resolution,
      pixelScale,
      textureKey: expectedKey,
      publicUrl: expectedUrl,
      sha256: sha256(record.sha256, `${context}.sha256`),
      dimensions,
    };
  });
}

function parseSemanticWorldSockets(value: unknown): PersonalPcDeskR03CandidatePackage['semanticSocketsWorldBU'] {
  const record = object(value, 'semanticSocketsWorldBU');
  exactKeys(record, ['station', 'actorFrames'], 'semanticSocketsWorldBU');
  const station = parseWorldSocketRecord(
    record.station,
    WORKSTATION_STATION_SOCKET_NAMES,
    'monitor-screen-normal',
    'semanticSocketsWorldBU.station',
  );
  if (!Array.isArray(record.actorFrames) || record.actorFrames.length !== 8) {
    throw new Error('semanticSocketsWorldBU.actorFrames must contain exactly eight frames.');
  }
  const actorFrames = record.actorFrames.map((entry, index) => {
    const row = object(entry, `semanticSocketsWorldBU.actorFrames[${index}]`);
    exactKeys(row, ['frameIndex', 'actor'], `semanticSocketsWorldBU.actorFrames[${index}]`);
    literal(row.frameIndex, index, `semanticSocketsWorldBU.actorFrames[${index}].frameIndex`);
    return {
      frameIndex: index,
      actor: parseWorldSocketRecord(
        row.actor,
        WORKSTATION_ACTOR_SOCKET_NAMES,
        'gaze-forward',
        `semanticSocketsWorldBU.actorFrames[${index}].actor`,
      ),
    };
  });
  return { station, actorFrames };
}

function parseWorldSocketRecord<TName extends string>(
  value: unknown,
  expectedNames: readonly TName[],
  vectorName: TName,
  context: string,
): Readonly<Record<TName, WorkstationPointBU>> {
  const record = object(value, context);
  exactKeys(record, expectedNames, context);
  return Object.fromEntries(expectedNames.map((name) => {
    const socket = object(record[name], `${context}.${name}`);
    const coordinateKey = name === vectorName ? 'vector' : 'position';
    exactKeys(socket, [coordinateKey], `${context}.${name}`);
    return [name, pointBU(socket[coordinateKey], `${context}.${name}.${coordinateKey}`)];
  })) as Readonly<Record<TName, WorkstationPointBU>>;
}

function parseSemanticComposition(value: unknown): PersonalPcDeskR03CandidatePackage['semanticComposition'] {
  const record = object(value, 'semanticComposition');
  exactKeys(record, [
    'layerOrder', 'sharedCanvas', 'alphaBottomPlacement', 'magicScreenOffset', 'chairFragments',
  ], 'semanticComposition');
  tuple(record.layerOrder, ['static', 'actor', 'chair-in'], 'semanticComposition.layerOrder');
  literal(record.sharedCanvas, true, 'semanticComposition.sharedCanvas');
  literal(record.alphaBottomPlacement, 'forbidden', 'semanticComposition.alphaBottomPlacement');
  literal(record.magicScreenOffset, 'forbidden', 'semanticComposition.magicScreenOffset');
  const fragments = object(record.chairFragments, 'semanticComposition.chairFragments');
  exactKeys(fragments, ['staticBehindActorRoles', 'chairInFrontOfActor'], 'semanticComposition.chairFragments');
  tuple(
    fragments.staticBehindActorRoles,
    ['back-contact-surface', 'chair-back-support', 'chair-frame'],
    'semanticComposition.chairFragments.staticBehindActorRoles',
  );
  literal(fragments.chairInFrontOfActor, 'all remaining chair roles', 'semanticComposition.chairFragments.chairInFrontOfActor');
  return {
    layerOrder: ['static', 'actor', 'chair-in'],
    sharedCanvas: true,
    alphaBottomPlacement: 'forbidden',
    magicScreenOffset: 'forbidden',
  };
}

function parseTechnicalAcceptance(value: unknown): PersonalPcDeskR03CandidatePackage['technicalAcceptance'] {
  const record = object(value, 'technicalAcceptance');
  exactKeys(record, [
    'status', 'validationPublicUrl', 'validationSha256', 'runtimePromotionGate',
  ], 'technicalAcceptance');
  if (record.status !== 'pass') {
    throw new Error(`Personal PC desk r03 technical acceptance must pass before presentation; received '${String(record.status)}'.`);
  }
  const validationPublicUrl = literal(
    record.validationPublicUrl,
    legacyPersonalPcDeskR03Url('personal-pc-desk-r03.technical-validation.json'),
    'technicalAcceptance.validationPublicUrl',
  );
  literal(
    record.runtimePromotionGate,
    'status-runtime-ready-and-runtimeAccepted-true-required',
    'technicalAcceptance.runtimePromotionGate',
  );
  return {
    status: 'pass',
    validationPublicUrl,
    validationSha256: literal(
      record.validationSha256,
      PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
      'technicalAcceptance.validationSha256',
    ),
    runtimePromotionGate: 'status-runtime-ready-and-runtimeAccepted-true-required',
  };
}

function parseCharacterAuthority(value: unknown, context: string): CharacterAuthorityReference {
  const record = object(value, context);
  exactKeys(record, [
    'stableAssetId', 'revision', 'candidateId', 'sourceBlendSha256', 'meshSha256', 'rigRestSha256',
  ], context);
  const parsed = {
    stableAssetId: string(record.stableAssetId, `${context}.stableAssetId`),
    revision: string(record.revision, `${context}.revision`),
    candidateId: string(record.candidateId, `${context}.candidateId`),
    sourceBlendSha256: sha256(record.sourceBlendSha256, `${context}.sourceBlendSha256`),
    meshSha256: sha256(record.meshSha256, `${context}.meshSha256`),
    rigRestSha256: sha256(record.rigRestSha256, `${context}.rigRestSha256`),
  };
  assertCharacterAuthority(parsed, context);
  return parsed;
}

function assertCharacterAuthority(value: CharacterAuthorityReference, context: string): void {
  assertSameRecord(value, PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY, context);
}

function parseSocketPairs(value: unknown): SemanticWorkstationAttachment['pairedSockets'] {
  if (!Array.isArray(value) || value.length !== WORKSTATION_SEMANTIC_SOCKET_PAIRS.length) {
    throw new Error('actorAttachment.pairedSockets must contain all six contact pairs.');
  }
  return value.map((entry, index) => {
    const context = `actorAttachment.pairedSockets[${index}]`;
    const record = object(entry, context);
    exactKeys(record, ['id', 'actorSocket', 'stationSocket', 'metric', 'toleranceBU'], context);
    const expected = WORKSTATION_SEMANTIC_SOCKET_PAIRS[index]!;
    literal(record.id, expected.id, `${context}.id`);
    literal(record.actorSocket, expected.actorSocket, `${context}.actorSocket`);
    literal(record.stationSocket, expected.stationSocket, `${context}.stationSocket`);
    literal(record.metric, 'position-residual', `${context}.metric`);
    const toleranceBU = finite(record.toleranceBU, `${context}.toleranceBU`);
    if (toleranceBU < 0) throw new Error(`${context}.toleranceBU cannot be negative.`);
    return { ...expected, metric: 'position-residual' as const, toleranceBU };
  });
}

function parseFacing(value: unknown): SemanticWorkstationAttachment['facing'] {
  const record = object(value, 'actorAttachment.facing');
  exactKeys(record, ['derivedDirection', 'worldVector', 'rootYawDegrees'], 'actorAttachment.facing');
  literal(record.derivedDirection, 'back', 'actorAttachment.facing.derivedDirection');
  tuple(record.worldVector, [0, 1], 'actorAttachment.facing.worldVector');
  literal(record.rootYawDegrees, 180, 'actorAttachment.facing.rootYawDegrees');
  return { derivedDirection: 'back', worldVector: [0, 1], rootYawDegrees: 180 };
}

function parseGazeBinding(value: unknown): SemanticWorkstationAttachment['gazeBinding'] {
  const record = object(value, 'actorAttachment.gazeBinding');
  exactKeys(record, [
    'stationTargetSocket', 'stationScreenNormalSocket', 'actorOriginSocket',
    'actorForwardSocket', 'maxAngleDegrees', 'maxScreenIncidenceDegrees',
  ], 'actorAttachment.gazeBinding');
  literal(record.stationTargetSocket, 'monitor-target', 'gazeBinding.stationTargetSocket');
  literal(record.stationScreenNormalSocket, 'monitor-screen-normal', 'gazeBinding.stationScreenNormalSocket');
  literal(record.actorOriginSocket, 'gaze-origin', 'gazeBinding.actorOriginSocket');
  literal(record.actorForwardSocket, 'gaze-forward', 'gazeBinding.actorForwardSocket');
  return {
    stationTargetSocket: 'monitor-target',
    stationScreenNormalSocket: 'monitor-screen-normal',
    actorOriginSocket: 'gaze-origin',
    actorForwardSocket: 'gaze-forward',
    maxAngleDegrees: finite(record.maxAngleDegrees, 'gazeBinding.maxAngleDegrees'),
    maxScreenIncidenceDegrees: finite(
      record.maxScreenIncidenceDegrees,
      'gazeBinding.maxScreenIncidenceDegrees',
    ),
  };
}

function parseRootBinding(value: unknown): SemanticWorkstationAttachment['rootBinding'] {
  const record = object(value, 'actorAttachment.rootBinding');
  exactKeys(record, ['actorSocket', 'mode', 'positionResidual'], 'actorAttachment.rootBinding');
  literal(record.actorSocket, 'root', 'rootBinding.actorSocket');
  literal(record.mode, 'world-transform-authority', 'rootBinding.mode');
  literal(record.positionResidual, false, 'rootBinding.positionResidual');
  return { actorSocket: 'root', mode: 'world-transform-authority', positionResidual: false };
}

function parseDepthBinding(value: unknown): SemanticWorkstationAttachment['depthBinding'] {
  const record = object(value, 'actorAttachment.depthBinding');
  exactKeys(record, ['actorSocket', 'stationSocket', 'metric', 'positionResidual'], 'actorAttachment.depthBinding');
  literal(record.actorSocket, 'actor-depth', 'depthBinding.actorSocket');
  literal(record.stationSocket, 'composition-depth', 'depthBinding.stationSocket');
  literal(record.metric, 'sort-projection', 'depthBinding.metric');
  literal(record.positionResidual, false, 'depthBinding.positionResidual');
  return {
    actorSocket: 'actor-depth',
    stationSocket: 'composition-depth',
    metric: 'sort-projection',
    positionResidual: false,
  };
}

function parseStationSocketRegions(value: unknown): void {
  const record = object(value, 'actorAttachment.stationSocketRegionsWorldBU');
  const names = [
    'seat-surface', 'backrest-contact', 'floor.L', 'floor.R',
    'keyboard.L', 'keyboard.R', 'monitor-target',
  ] as const;
  exactKeys(record, names, 'actorAttachment.stationSocketRegionsWorldBU');
  for (const name of names) {
    const region = object(record[name], `stationSocketRegionsWorldBU.${name}`);
    if (!('normal' in region)) throw new Error(`stationSocketRegionsWorldBU.${name} requires a normal.`);
    pointBU(region.normal, `stationSocketRegionsWorldBU.${name}.normal`);
    if (!('axes' in region) || typeof region.axes !== 'string') {
      throw new Error(`stationSocketRegionsWorldBU.${name} requires axes.`);
    }
    if (!(('min' in region && 'max' in region) || 'halfExtents' in region)) {
      throw new Error(`stationSocketRegionsWorldBU.${name} requires an allowed region.`);
    }
  }
}

function parsePointRecord1x<TName extends WorkstationStationSocketName | WorkstationActorSocketName>(
  value: unknown,
  names: readonly TName[],
  context: string,
): Readonly<Record<TName, WorkstationPoint1x>> {
  const record = object(value, context);
  exactKeys(record, names, context);
  return Object.fromEntries(names.map((name) => [name, point1x(record[name], `${context}.${name}`)])) as
    Readonly<Record<TName, WorkstationPoint1x>>;
}

function parseHashedProfile(value: unknown, context: string): { readonly payload: Record<string, unknown>; readonly sha256: string } {
  const record = object(value, context);
  exactKeys(record, ['payload', 'sha256'], context);
  return { payload: object(record.payload, `${context}.payload`), sha256: sha256(record.sha256, `${context}.sha256`) };
}

function assertProfilePayloadIdentity(
  workstationPayload: Record<string, unknown>,
  posePayload: Record<string, unknown>,
  authority: PersonalPcDeskR03WorkstationAuthority,
  attachment: SemanticWorkstationAttachment,
): void {
  literal(workstationPayload.stableAssetId, authority.stableAssetId, 'workstationAttachmentProfile.payload.stableAssetId');
  literal(workstationPayload.packageRevision, authority.packageRevision, 'workstationAttachmentProfile.payload.packageRevision');
  literal(workstationPayload.attachmentSchemaRevision, authority.attachmentSchemaRevision, 'workstationAttachmentProfile.payload.attachmentSchemaRevision');
  tuple(workstationPayload.worldFacingVector, [0, 1], 'workstationAttachmentProfile.payload.worldFacingVector');
  literal(posePayload.poseProfileId, attachment.poseProfileId, 'poseProfile.payload.poseProfileId');
  literal(posePayload.poseProfileRevision, attachment.poseProfileRevision, 'poseProfile.payload.poseProfileRevision');
  assertSameRecord(
    parseCharacterAuthority(posePayload.characterAuthority, 'poseProfile.payload.characterAuthority'),
    attachment.characterAuthority,
    'pose profile character authority',
  );
  assertSameRecord(
    parseWorkstationAuthority(posePayload.workstationAuthority),
    authority,
    'pose profile workstation authority',
  );
}

function parseShadow(value: unknown): PersonalPcDeskR03Shadow {
  const record = object(value, 'shadow');
  exactKeys(record, [
    'enabled', 'centerPixels1x', 'radiusPixels1x', 'softRadiusPixels1x', 'alpha',
    'color', 'ringCount', 'bakedIntoLayers',
  ], 'shadow');
  literal(record.enabled, true, 'shadow.enabled');
  literal(record.color, '#0B1722', 'shadow.color');
  literal(record.ringCount, 8, 'shadow.ringCount');
  literal(record.bakedIntoLayers, false, 'shadow.bakedIntoLayers');
  return {
    enabled: true,
    centerPixels1x: point1x(record.centerPixels1x, 'shadow.centerPixels1x'),
    radiusPixels1x: point1x(record.radiusPixels1x, 'shadow.radiusPixels1x'),
    softRadiusPixels1x: finite(record.softRadiusPixels1x, 'shadow.softRadiusPixels1x'),
    alpha: finite(record.alpha, 'shadow.alpha'),
    color: '#0B1722',
    ringCount: 8,
    bakedIntoLayers: false,
  };
}

function parseSource(value: unknown): void {
  const record = object(value, 'source');
  exactKeys(record, [
    'deskStableAssetId', 'deskPackageRevision', 'deskBlend', 'deskBlendSha256',
    'characterBlend', 'characterBlendSha256', 'candidateBlend', 'candidateBlendSha256',
  ], 'source');
  literal(record.deskStableAssetId, 'furniture/research-seat', 'source.deskStableAssetId');
  literal(record.deskPackageRevision, 'bridge-bay-r02p01', 'source.deskPackageRevision');
  sha256(record.deskBlendSha256, 'source.deskBlendSha256');
  literal(record.characterBlendSha256, PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY.sourceBlendSha256, 'source.characterBlendSha256');
  sha256(record.candidateBlendSha256, 'source.candidateBlendSha256');
  string(record.deskBlend, 'source.deskBlend');
  string(record.characterBlend, 'source.characterBlend');
  string(record.candidateBlend, 'source.candidateBlend');
}

function parseReview(value: unknown): void {
  const record = object(value, 'review');
  exactKeys(record, [
    'gate', 'actual1xComposite', 'actual1xAnchorOverlay', 'reviewSheet', 'reviewSheetRecord',
  ], 'review');
  literal(record.gate, 'user-work-pose-visual-review-required', 'review.gate');
  for (const key of ['actual1xComposite', 'actual1xAnchorOverlay'] as const) {
    const pointer = object(record[key], `review.${key}`);
    exactKeys(pointer, ['publicUrl', 'sha256'], `review.${key}`);
    string(pointer.publicUrl, `review.${key}.publicUrl`);
    sha256(pointer.sha256, `review.${key}.sha256`);
  }
  const sheet = object(record.reviewSheet, 'review.reviewSheet');
  exactKeys(sheet, [
    'publicUrl', 'sha256', 'dimensions', 'actual1xPanelsUnscaled',
    'nearestEnlargementScale', 'statusBoundary',
  ], 'review.reviewSheet');
  literal(
    sheet.publicUrl,
    legacyPersonalPcDeskR03Url('personal-pc-desk-r03_work-pose-review-sheet.png'),
    'review.reviewSheet.publicUrl',
  );
  sha256(sheet.sha256, 'review.reviewSheet.sha256');
  tuple(sheet.dimensions, [1100, 1280], 'review.reviewSheet.dimensions');
  literal(sheet.actual1xPanelsUnscaled, true, 'review.reviewSheet.actual1xPanelsUnscaled');
  literal(sheet.nearestEnlargementScale, 4, 'review.reviewSheet.nearestEnlargementScale');
  literal(
    sheet.statusBoundary,
    'technical-pass-user-work-pose-visual-review-required',
    'review.reviewSheet.statusBoundary',
  );
  const sheetRecord = object(record.reviewSheetRecord, 'review.reviewSheetRecord');
  exactKeys(sheetRecord, ['publicUrl', 'sha256'], 'review.reviewSheetRecord');
  literal(
    sheetRecord.publicUrl,
    legacyPersonalPcDeskR03Url('personal-pc-desk-r03_work-pose-review-sheet.json'),
    'review.reviewSheetRecord.publicUrl',
  );
  sha256(sheetRecord.sha256, 'review.reviewSheetRecord.sha256');
}

function assertStableActorProjectionSockets(frames: readonly PersonalPcDeskR03ActorFrame[]): void {
  const reference = frames[0]!.actorSockets1x;
  for (const frame of frames.slice(1)) {
    for (const socket of ['pelvis-seat', 'actor-depth'] as const) {
      const actual = frame.actorSockets1x[socket];
      const expected = reference[socket];
      if (actual.some((entry, index) => Math.abs(entry - expected[index]) > 0.001)) {
        throw new Error(`Actor frame ${frame.frameIndex} '${socket}' is not stable for one semantic projection.`);
      }
    }
  }
}

function legacyPersonalPcDeskR03Url(filename: string): string {
  return ['', 'assets', 'runtime', 'equipment', 'personal-pc-desk', 'r03', filename].join('/');
}

function toPreloadImage(
  component: PersonalPcDeskR03PreloadImage['component'],
  representation: PersonalPcDeskR03Representation,
  frameIndex?: number,
): PersonalPcDeskR03PreloadImage {
  return {
    ...representation,
    component,
    ...(frameIndex === undefined ? {} : { frameIndex }),
    key: representation.textureKey,
    url: representation.publicUrl,
    binaryKey: `${representation.textureKey}::integrity-image`,
    displayScale: representation.pixelScale === 1 ? 1 : 0.5,
  };
}

function requireRepresentation(
  representations: readonly PersonalPcDeskR03Representation[],
  resolution: RuntimeAssetResolution,
  context: string,
): PersonalPcDeskR03Representation {
  const representation = representations.find((candidate) => candidate.resolution === resolution);
  if (representation === undefined) throw new Error(`Missing ${context} ${resolution} representation.`);
  return representation;
}

function requirePreloadComponent(
  images: readonly PersonalPcDeskR03PreloadImage[],
  component: 'static' | 'chair-in',
): PersonalPcDeskR03PreloadImage {
  const image = images.find((candidate) => candidate.component === component);
  if (image === undefined) throw new Error(`Missing r03 ${component} preload image.`);
  return image;
}

function object(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${context} must be an object.`);
  return value as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], context: string): void {
  const actual = Object.keys(record).sort();
  const canonical = [...expected].sort();
  if (actual.length !== canonical.length || actual.some((key, index) => key !== canonical[index])) {
    throw new Error(`${context} must contain exactly: ${expected.join(', ')}.`);
  }
}

function literal<T extends string | number | boolean>(value: unknown, expected: T, context: string): T {
  if (value !== expected) throw new Error(`${context} must be ${String(expected)}.`);
  return expected;
}

function enumValue<T extends string>(value: unknown, expected: readonly T[], context: string): T {
  if (typeof value !== 'string' || !expected.includes(value as T)) {
    throw new Error(`${context} must be one of ${expected.join(', ')}.`);
  }
  return value as T;
}

function string(value: unknown, context: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${context} must be a non-empty string.`);
  return value;
}

function sha256(value: unknown, context: string): string {
  if (typeof value !== 'string' || !SHA256.test(value)) throw new Error(`${context} must be uppercase SHA-256.`);
  return value;
}

function finite(value: unknown, context: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be finite.`);
  return value;
}

function point1x(value: unknown, context: string): WorkstationPoint1x {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${context} must be a 2D point.`);
  return [finite(value[0], `${context}[0]`), finite(value[1], `${context}[1]`)];
}

function pointBU(value: unknown, context: string): WorkstationPointBU {
  if (!Array.isArray(value) || value.length !== 3) throw new Error(`${context} must be a 3D point or vector.`);
  return [
    finite(value[0], `${context}[0]`),
    finite(value[1], `${context}[1]`),
    finite(value[2], `${context}[2]`),
  ];
}

function points1x(value: unknown, count: number, context: string): readonly WorkstationPoint1x[] {
  if (!Array.isArray(value) || value.length !== count) throw new Error(`${context} must contain ${count} points.`);
  return value.map((entry, index) => point1x(entry, `${context}[${index}]`));
}

function pairOfPoints(value: unknown, context: string): readonly [WorkstationPoint1x, WorkstationPoint1x] {
  const parsed = points1x(value, 2, context);
  return [parsed[0], parsed[1]];
}

function tuple(value: unknown, expected: readonly unknown[], context: string): readonly unknown[] {
  if (!Array.isArray(value) || value.length !== expected.length || value.some((entry, index) => entry !== expected[index])) {
    throw new Error(`${context} must be ${JSON.stringify(expected)}.`);
  }
  return value;
}

function assertClosePoints(
  actual: readonly WorkstationPoint1x[],
  expected: readonly WorkstationPoint1x[],
  context: string,
): void {
  if (actual.some((point, index) => point.some((entry, axis) => Math.abs(entry - expected[index]![axis]) > 0.001))) {
    throw new Error(`${context} does not match the approved projection basis.`);
  }
}

function assertSameRecord(left: object, right: object, context: string): void {
  if (JSON.stringify(left) !== JSON.stringify(right)) throw new Error(`${context} mismatch.`);
}
