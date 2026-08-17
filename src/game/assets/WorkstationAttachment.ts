export type WorkstationPoint1x = readonly [number, number];
export type WorkstationPointBU = readonly [number, number, number];
export type ApprovedCharacterDirection = 'front' | 'right' | 'back' | 'left';

export interface CharacterAuthorityReference {
  readonly stableAssetId: string;
  readonly revision: string;
  readonly candidateId: string;
  readonly sourceBlendSha256: string;
  readonly meshSha256: string;
  readonly rigRestSha256: string;
}

export const WORKSTATION_SEMANTIC_SOCKET_PAIRS = Object.freeze([
  { id: 'pelvis-seat', stationSocket: 'seat-surface', actorSocket: 'pelvis-seat' },
  { id: 'back-contact', stationSocket: 'backrest-contact', actorSocket: 'back-contact' },
  { id: 'sole.L', stationSocket: 'floor.L', actorSocket: 'sole.L' },
  { id: 'sole.R', stationSocket: 'floor.R', actorSocket: 'sole.R' },
  { id: 'palm.L', stationSocket: 'keyboard.L', actorSocket: 'palm.L' },
  { id: 'palm.R', stationSocket: 'keyboard.R', actorSocket: 'palm.R' },
] as const);

export type WorkstationSemanticPairDefinition = typeof WORKSTATION_SEMANTIC_SOCKET_PAIRS[number];
export type WorkstationSemanticPairId = WorkstationSemanticPairDefinition['id'];
export type WorkstationStationSocketName =
  | WorkstationSemanticPairDefinition['stationSocket']
  | 'monitor-target'
  | 'monitor-screen-normal'
  | 'composition-depth';
export type WorkstationActorSocketName =
  | WorkstationSemanticPairDefinition['actorSocket']
  | 'root'
  | 'gaze-origin'
  | 'gaze-forward'
  | 'actor-depth';

export const WORKSTATION_STATION_SOCKET_NAMES = Object.freeze([
  'seat-surface',
  'backrest-contact',
  'floor.L',
  'floor.R',
  'keyboard.L',
  'keyboard.R',
  'monitor-target',
  'monitor-screen-normal',
  'composition-depth',
] as const satisfies readonly WorkstationStationSocketName[]);

export const WORKSTATION_ACTOR_SOCKET_NAMES = Object.freeze([
  'root',
  'pelvis-seat',
  'back-contact',
  'sole.L',
  'sole.R',
  'palm.L',
  'palm.R',
  'gaze-origin',
  'gaze-forward',
  'actor-depth',
] as const satisfies readonly WorkstationActorSocketName[]);

export interface WorkstationSemanticSocketPair {
  readonly id: WorkstationSemanticPairId;
  readonly stationSocket: WorkstationStationSocketName;
  readonly actorSocket: WorkstationActorSocketName;
  readonly metric: 'position-residual';
  readonly toleranceBU: number;
}

export interface SemanticWorkstationAttachment {
  readonly poseProfileId: string;
  readonly poseProfileRevision: string;
  readonly poseProfileSha256: string;
  readonly characterAuthority: CharacterAuthorityReference;
  readonly facing: {
    readonly derivedDirection: ApprovedCharacterDirection;
    readonly worldVector: WorkstationPoint1x;
    readonly rootYawDegrees: number;
  };
  readonly bindingMode: 'paired-semantic-sockets';
  readonly pairedSockets: readonly WorkstationSemanticSocketPair[];
  readonly stationSockets1x: Readonly<Record<WorkstationStationSocketName, WorkstationPoint1x>>;
  readonly gazeBinding: {
    readonly stationTargetSocket: 'monitor-target';
    readonly stationScreenNormalSocket: 'monitor-screen-normal';
    readonly actorOriginSocket: 'gaze-origin';
    readonly actorForwardSocket: 'gaze-forward';
    readonly maxAngleDegrees: number;
    readonly maxScreenIncidenceDegrees: number;
  };
  readonly rootBinding: {
    readonly actorSocket: 'root';
    readonly mode: 'world-transform-authority';
    readonly positionResidual: false;
  };
  readonly depthBinding: {
    readonly stationSocket: 'composition-depth';
    readonly actorSocket: 'actor-depth';
    readonly metric: 'sort-projection';
    readonly positionResidual: false;
  };
  readonly semanticCompositionOrder: readonly ['static', 'actor', 'chair-in'];
}

export interface SemanticWorkstationClipAuthority {
  readonly poseProfileId: string;
  readonly poseProfileRevision: string;
  readonly poseProfileSha256: string;
  readonly characterAuthority: CharacterAuthorityReference;
  readonly state: 'work';
}

export interface SemanticWorkstationActorFrame {
  readonly actorSockets1x: Readonly<Record<WorkstationActorSocketName, WorkstationPoint1x>>;
}

export interface SemanticWorkstationWorldSockets {
  readonly station: Readonly<Record<WorkstationStationSocketName, WorkstationPointBU>>;
  readonly actor: Readonly<Record<WorkstationActorSocketName, WorkstationPointBU>>;
}

export interface SemanticWorkstationActorPresentation {
  readonly direction: ApprovedCharacterDirection;
  readonly state: 'work';
  readonly worldPosition: { readonly x: number; readonly y: number };
  readonly worldDepthAnchor: { readonly x: number; readonly y: number };
  readonly nativeDisplayOrigin: WorkstationPoint1x;
  readonly displayScale: 1 | 0.5;
}

export interface SemanticWorkstationContractInput {
  readonly attachment: SemanticWorkstationAttachment;
  readonly workstationForwardWorldDirection: WorkstationPoint1x;
  readonly actorClip: SemanticWorkstationClipAuthority;
  readonly actorFrame: SemanticWorkstationActorFrame;
  readonly semanticSocketsWorldBU: SemanticWorkstationWorldSockets;
}

export function deriveApprovedCharacterDirection(
  forwardWorldDirection: WorkstationPoint1x,
): ApprovedCharacterDirection {
  const key = `${forwardWorldDirection[0]},${forwardWorldDirection[1]}`;
  const directionByVector: Readonly<Record<string, ApprovedCharacterDirection>> = {
    '0,-1': 'front',
    '1,0': 'right',
    '0,1': 'back',
    '-1,0': 'left',
  };
  const direction = directionByVector[key];
  if (direction === undefined) {
    throw new Error(`Workstation forward vector must be an approved cardinal unit vector; received [${key}].`);
  }
  return direction;
}

export function assertSemanticWorkstationAttachmentContract(
  input: SemanticWorkstationContractInput,
): void {
  const {
    attachment,
    workstationForwardWorldDirection,
    actorClip,
    actorFrame,
    semanticSocketsWorldBU,
  } = input;
  assertNoLegacyAttachmentFields(attachment);
  if (attachment.bindingMode !== 'paired-semantic-sockets') {
    throw new Error("Semantic workstation bindingMode must be 'paired-semantic-sockets'.");
  }

  const derivedDirection = deriveApprovedCharacterDirection(workstationForwardWorldDirection);
  if (
    attachment.facing.worldVector[0] !== workstationForwardWorldDirection[0]
    || attachment.facing.worldVector[1] !== workstationForwardWorldDirection[1]
  ) {
    throw new Error('Workstation forward direction does not match the actor facing vector.');
  }
  if (attachment.facing.derivedDirection !== derivedDirection) {
    throw new Error(
      `Workstation facing direction '${attachment.facing.derivedDirection}' disagrees with derived '${derivedDirection}'.`,
    );
  }
  assertFinite(attachment.facing.rootYawDegrees, 'workstation facing rootYawDegrees');
  const approvedYaw = ({ front: 0, right: 90, back: 180, left: 270 } as const)[derivedDirection];
  if (attachment.facing.rootYawDegrees !== approvedYaw) {
    throw new Error(`Workstation root yaw must be ${approvedYaw} degrees for '${derivedDirection}'.`);
  }

  if (attachment.poseProfileId !== actorClip.poseProfileId) {
    throw new Error(
      `Workstation pose profile '${attachment.poseProfileId}' does not match actor clip '${actorClip.poseProfileId}'.`,
    );
  }
  if (attachment.poseProfileRevision !== actorClip.poseProfileRevision) {
    throw new Error('Workstation pose profile revision does not match the actor clip.');
  }
  if (attachment.poseProfileSha256 !== actorClip.poseProfileSha256) {
    throw new Error('Workstation pose profile SHA-256 does not match the actor clip.');
  }
  if (!/^[A-F0-9]{64}$/.test(actorClip.poseProfileSha256)) {
    throw new Error('Workstation pose profile SHA-256 must be uppercase SHA-256.');
  }
  if (actorClip.state !== 'work') throw new Error("Semantic workstation actor clip state must be 'work'.");
  assertMatchingCharacterAuthority(attachment.characterAuthority, actorClip.characterAuthority);
  assertSemanticCompositionOrder(attachment.semanticCompositionOrder);
  assertSocketPairs(attachment.pairedSockets);
  assertSemanticBindings(attachment);

  assertSocketRecord(
    attachment.stationSockets1x,
    WORKSTATION_STATION_SOCKET_NAMES,
    'station 1x sockets',
    assertPoint1x,
  );
  assertSocketRecord(
    actorFrame.actorSockets1x,
    WORKSTATION_ACTOR_SOCKET_NAMES,
    'actor frame 1x sockets',
    assertPoint1x,
  );
  assertSocketRecord(
    semanticSocketsWorldBU.station,
    WORKSTATION_STATION_SOCKET_NAMES,
    'station world-BU sockets',
    assertPointBU,
  );
  assertSocketRecord(
    semanticSocketsWorldBU.actor,
    WORKSTATION_ACTOR_SOCKET_NAMES,
    'actor world-BU sockets',
    assertPointBU,
  );

  for (const pair of attachment.pairedSockets) {
    const station = semanticSocketsWorldBU.station[pair.stationSocket];
    const actor = semanticSocketsWorldBU.actor[pair.actorSocket];
    const distance = Math.hypot(
      station[0] - actor[0],
      station[1] - actor[1],
      station[2] - actor[2],
    );
    if (distance > pair.toleranceBU + Number.EPSILON) {
      throw new Error(
        `Semantic socket pair '${pair.id}' residual ${distance.toFixed(6)} BU exceeds tolerance ${pair.toleranceBU} BU.`,
      );
    }
  }
  assertGazeAlignment(attachment, semanticSocketsWorldBU);
}

export function resolveSemanticWorkstationActorPresentation(
  input: SemanticWorkstationContractInput & {
    readonly stationWorldPosition: { readonly x: number; readonly y: number };
    readonly stationDisplayOrigin1x: WorkstationPoint1x;
    readonly pixelScale: 1 | 2;
  },
): SemanticWorkstationActorPresentation {
  assertSemanticWorkstationAttachmentContract(input);
  assertPoint1x(input.stationDisplayOrigin1x, 'station display origin 1x');
  const stationSeat = input.attachment.stationSockets1x['seat-surface'];
  const actorPelvis = input.actorFrame.actorSockets1x['pelvis-seat'];
  const actorDepth = input.actorFrame.actorSockets1x[input.attachment.depthBinding.actorSocket];
  const worldPosition = {
    x: input.stationWorldPosition.x + stationSeat[0] - input.stationDisplayOrigin1x[0],
    y: input.stationWorldPosition.y + stationSeat[1] - input.stationDisplayOrigin1x[1],
  };

  return {
    direction: deriveApprovedCharacterDirection(input.workstationForwardWorldDirection),
    state: input.actorClip.state,
    worldPosition,
    worldDepthAnchor: {
      x: worldPosition.x + actorDepth[0] - actorPelvis[0],
      y: worldPosition.y + actorDepth[1] - actorPelvis[1],
    },
    nativeDisplayOrigin: [actorPelvis[0] * input.pixelScale, actorPelvis[1] * input.pixelScale],
    displayScale: input.pixelScale === 1 ? 1 : 0.5,
  };
}

export function resolveSemanticWorkstationCompositionDepthAnchor(input: {
  readonly stationWorldPosition: { readonly x: number; readonly y: number };
  readonly stationDisplayOrigin1x: WorkstationPoint1x;
  readonly attachment: SemanticWorkstationAttachment;
}): { readonly x: number; readonly y: number } {
  assertPoint1x(input.stationDisplayOrigin1x, 'station display origin 1x');
  const stationDepth = input.attachment.stationSockets1x[input.attachment.depthBinding.stationSocket];
  assertPoint1x(stationDepth, 'station composition depth socket');
  return {
    x: input.stationWorldPosition.x + stationDepth[0] - input.stationDisplayOrigin1x[0],
    y: input.stationWorldPosition.y + stationDepth[1] - input.stationDisplayOrigin1x[1],
  };
}

function assertNoLegacyAttachmentFields(attachment: SemanticWorkstationAttachment): void {
  const record = attachment as unknown as Record<string, unknown>;
  for (const field of ['offset1x', 'displayOrigin1x', 'frameGroundLineRatio']) {
    if (field in record) {
      throw new Error(`Semantic workstation attachment rejects legacy '${field}' positioning.`);
    }
  }
}

function assertMatchingCharacterAuthority(
  required: CharacterAuthorityReference,
  actual: CharacterAuthorityReference,
): void {
  const fields = [
    'stableAssetId',
    'revision',
    'candidateId',
    'sourceBlendSha256',
    'meshSha256',
    'rigRestSha256',
  ] as const;
  for (const field of fields) {
    const requiredValue = required[field];
    const actualValue = actual[field];
    if (requiredValue !== actualValue) {
      throw new Error(`Workstation character authority mismatch at '${field}'.`);
    }
    if (field.endsWith('Sha256') && !/^[A-F0-9]{64}$/.test(actualValue)) {
      throw new Error(`Workstation character authority '${field}' must be uppercase SHA-256.`);
    }
    if (actualValue.length === 0) throw new Error(`Workstation character authority '${field}' cannot be empty.`);
  }
}

function assertSemanticBindings(attachment: SemanticWorkstationAttachment): void {
  const gaze = attachment.gazeBinding;
  if (
    gaze.stationTargetSocket !== 'monitor-target'
    || gaze.stationScreenNormalSocket !== 'monitor-screen-normal'
    || gaze.actorOriginSocket !== 'gaze-origin'
    || gaze.actorForwardSocket !== 'gaze-forward'
  ) {
    throw new Error('Semantic workstation gaze binding must preserve the canonical named socket mapping.');
  }
  assertFinite(gaze.maxAngleDegrees, 'semantic workstation gaze maxAngleDegrees');
  if (gaze.maxAngleDegrees < 0 || gaze.maxAngleDegrees >= 90) {
    throw new Error('Semantic workstation gaze maxAngleDegrees must be at least 0 and less than 90.');
  }
  assertFinite(gaze.maxScreenIncidenceDegrees, 'semantic workstation gaze maxScreenIncidenceDegrees');
  if (gaze.maxScreenIncidenceDegrees < 0 || gaze.maxScreenIncidenceDegrees >= 90) {
    throw new Error('Semantic workstation gaze maxScreenIncidenceDegrees must be at least 0 and less than 90.');
  }
  if (attachment.rootBinding.actorSocket !== 'root') {
    throw new Error("Semantic workstation root binding must use actor socket 'root'.");
  }
  if (
    attachment.rootBinding.mode !== 'world-transform-authority'
    || attachment.rootBinding.positionResidual !== false
  ) {
    throw new Error('Semantic workstation root binding cannot be evaluated as a contact residual.');
  }
  if (
    attachment.depthBinding.stationSocket !== 'composition-depth'
    || attachment.depthBinding.actorSocket !== 'actor-depth'
    || attachment.depthBinding.metric !== 'sort-projection'
    || attachment.depthBinding.positionResidual !== false
  ) {
    throw new Error('Semantic workstation depth binding must preserve the canonical named socket mapping.');
  }
}

function assertGazeAlignment(
  attachment: SemanticWorkstationAttachment,
  sockets: SemanticWorkstationWorldSockets,
): void {
  const binding = attachment.gazeBinding;
  const target = sockets.station[binding.stationTargetSocket];
  const screenNormal = normalize(sockets.station[binding.stationScreenNormalSocket], 'monitor screen normal');
  const origin = sockets.actor[binding.actorOriginSocket];
  const actorForward = normalize(sockets.actor[binding.actorForwardSocket], 'actor gaze forward');
  const targetDirection = normalize([
    target[0] - origin[0],
    target[1] - origin[1],
    target[2] - origin[2],
  ], 'actor-to-monitor gaze direction');
  const minimumDot = Math.cos(binding.maxAngleDegrees * Math.PI / 180);
  const targetDot = dot(actorForward, targetDirection);
  if (targetDot + Number.EPSILON < minimumDot) {
    const angleDegrees = Math.acos(clampDot(targetDot)) * 180 / Math.PI;
    throw new Error(
      `Semantic workstation gaze angle ${angleDegrees.toFixed(3)} degrees exceeds tolerance ${binding.maxAngleDegrees}.`,
    );
  }
  const minimumScreenDot = Math.cos(binding.maxScreenIncidenceDegrees * Math.PI / 180);
  const screenFacingDot = -dot(screenNormal, targetDirection);
  if (screenFacingDot + Number.EPSILON < minimumScreenDot) {
    const incidenceDegrees = Math.acos(clampDot(screenFacingDot)) * 180 / Math.PI;
    throw new Error(
      `Semantic workstation monitor screen incidence angle ${incidenceDegrees.toFixed(3)} degrees exceeds tolerance ${binding.maxScreenIncidenceDegrees}.`,
    );
  }
}

function assertSemanticCompositionOrder(value: readonly string[]): void {
  const expected = ['static', 'actor', 'chair-in'] as const;
  if (value.length !== expected.length || value.some((entry, index) => entry !== expected[index])) {
    throw new Error(`Semantic workstation composition must be ${expected.join(' -> ')}.`);
  }
}

function assertSocketPairs(value: readonly WorkstationSemanticSocketPair[]): void {
  if (value.length !== WORKSTATION_SEMANTIC_SOCKET_PAIRS.length) {
    const missing = WORKSTATION_SEMANTIC_SOCKET_PAIRS
      .filter((expected) => !value.some(({ id }) => id === expected.id))
      .map(({ id }) => id);
    throw new Error(`Workstation paired sockets must contain the exact approved set; missing: ${missing.join(', ') || 'none'}.`);
  }
  WORKSTATION_SEMANTIC_SOCKET_PAIRS.forEach((expected, index) => {
    const actual = value[index];
    if (
      actual === undefined
      || actual.id !== expected.id
      || actual.stationSocket !== expected.stationSocket
      || actual.actorSocket !== expected.actorSocket
      || actual.metric !== 'position-residual'
    ) {
      throw new Error(`Workstation paired sockets must preserve the '${expected.id}' named mapping and order.`);
    }
    assertFinite(actual.toleranceBU, `paired socket '${actual.id}' toleranceBU`);
    if (actual.toleranceBU < 0) throw new Error(`Paired socket '${actual.id}' toleranceBU cannot be negative.`);
  });
}

function assertSocketRecord<T extends string, TValue>(
  value: Readonly<Record<T, TValue>>,
  expectedNames: readonly T[],
  context: string,
  assertValue: (entry: TValue, entryContext: string) => void,
): void {
  const actualNames = Object.keys(value).sort();
  const sortedExpected = [...expectedNames].sort();
  if (
    actualNames.length !== sortedExpected.length
    || actualNames.some((name, index) => name !== sortedExpected[index])
  ) {
    const missing = sortedExpected.filter((name) => !actualNames.includes(name));
    throw new Error(`${context} must contain the exact named set; missing: ${missing.join(', ') || 'none'}.`);
  }
  expectedNames.forEach((name) => assertValue(value[name], `${context} '${name}'`));
}

function assertPoint1x(value: WorkstationPoint1x, context: string): void {
  if (!Array.isArray(value) || value.length !== 2) throw new Error(`${context} must be a 2D point.`);
  value.forEach((entry) => assertFinite(entry, context));
}

function assertPointBU(value: WorkstationPointBU, context: string): void {
  if (!Array.isArray(value) || value.length !== 3) throw new Error(`${context} must be a 3D point.`);
  value.forEach((entry) => assertFinite(entry, context));
}

function normalize(value: WorkstationPointBU, context: string): WorkstationPointBU {
  const length = Math.hypot(value[0], value[1], value[2]);
  if (!Number.isFinite(length) || length <= Number.EPSILON) throw new Error(`${context} must be a non-zero vector.`);
  return [value[0] / length, value[1] / length, value[2] / length];
}

function dot(left: WorkstationPointBU, right: WorkstationPointBU): number {
  return left[0] * right[0] + left[1] * right[1] + left[2] * right[2];
}

function clampDot(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

function assertFinite(value: number, context: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be finite.`);
}
