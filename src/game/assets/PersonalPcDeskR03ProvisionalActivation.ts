import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import { assertSha256, assertTextSha256 } from './RuntimeAssetIntegrity';
import {
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
  createPersonalPcDeskR03CandidatePreloadPlan,
  createPersonalPcDeskR03SemanticPackageFromItemAtlas,
  parsePersonalPcDeskR03CandidatePackage,
  type PersonalPcDeskR03CandidatePackage,
  type PersonalPcDeskR03PreloadImage,
} from './PersonalPcDeskR03CandidatePackage';
import type { RuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

export const PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE =
  'user-authorized-g-candidate-provisional-in-game-review-only' as const;

export const PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT =
  'r03-chair-role-split-changes-shading-and-can-read-as-structurally-altered' as const;

export const PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE =
  'preserve-candidate-bytes-and-correct-chair-layering-in-a-separate-revision' as const;

export const PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY =
  'personal-pc-desk-r03-provisional-runtime-activation' as const;
export const PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY =
  'llm.personal-pc-desk::technical-validation::personal-pc-desk-r03' as const;

export interface PersonalPcDeskR03ProvisionalActivationAuthorization {
  readonly userDecision: typeof PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE;
  readonly candidateId: 'G-connected-human';
  readonly candidateManifestSha256: typeof PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256;
  readonly chairGeometryChangeAuthorized: false;
  readonly knownChairLayerDefect: typeof PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT;
  readonly deferredScope: typeof PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE;
}

export const PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION = Object.freeze({
  userDecision: PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE,
  candidateId: 'G-connected-human',
  candidateManifestSha256: PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
  chairGeometryChangeAuthorized: false,
  knownChairLayerDefect: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
  deferredScope: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE,
} as const satisfies PersonalPcDeskR03ProvisionalActivationAuthorization);

export interface PersonalPcDeskR03ProvisionalActivationInput {
  readonly manifestText: string;
  readonly technicalValidationText: string;
  readonly resolution: RuntimeAssetResolution;
  readonly authorization: unknown;
  readonly getImageBytes: (
    image: PersonalPcDeskR03PreloadImage,
  ) => BufferSource | undefined | Promise<BufferSource | undefined>;
}

const PROVISIONAL_ACTIVATION_BRAND: unique symbol = Symbol('personal-pc-desk-r03-provisional-activation');

export interface PersonalPcDeskR03ProvisionalActivation {
  readonly [PROVISIONAL_ACTIVATION_BRAND]: true;
  readonly kind: 'personal-pc-desk-r03-provisional-runtime-activation';
  readonly runtimeGate: 'passed-user-authorized-candidate-gate';
  readonly candidateManifestSha256: typeof PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256;
  readonly technicalValidationSha256: typeof PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256;
  readonly authorization: PersonalPcDeskR03ProvisionalActivationAuthorization;
  readonly runtimePackage: PersonalPcDeskR03CandidatePackage;
  readonly preloadPlan: {
    readonly images: readonly PersonalPcDeskR03PreloadImage[];
  };
}

/**
 * Revalidates the immutable r03 semantic authority carried by the item-atlas
 * overlay. Rendering bytes are intentionally absent: furniture comes from the
 * item atlas and the actor comes from the mandatory appearance atlas.
 */
export function createPersonalPcDeskR03SemanticActivation(
  itemAtlas: RuntimeItemAtlasPackage,
  authorizationValue: unknown = PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
): PersonalPcDeskR03ProvisionalActivation {
  const authorization = parseAuthorization(authorizationValue);
  const runtimePackage = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);
  if (
    runtimePackage.status !== 'candidate-awaiting-user-work-pose-visual-review'
    || runtimePackage.runtimeAccepted !== false
    || runtimePackage.technicalAcceptance.status !== 'pass'
    || runtimePackage.technicalAcceptance.validationSha256 !== PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256
  ) {
    throw new Error('Derived personal PC desk r03 semantics do not satisfy the provisional runtime gate.');
  }
  return Object.freeze({
    [PROVISIONAL_ACTIVATION_BRAND]: true as const,
    kind: 'personal-pc-desk-r03-provisional-runtime-activation',
    runtimeGate: 'passed-user-authorized-candidate-gate',
    candidateManifestSha256: PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
    technicalValidationSha256: PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
    authorization,
    runtimePackage,
    preloadPlan: Object.freeze({ images: Object.freeze([]) }),
  });
}

/**
 * Opens a deliberately narrow runtime gate for the hash-locked r03 candidate.
 * It does not promote or rewrite the candidate manifest: `runtimeAccepted`
 * remains false, and callers must retain this branded wrapper as the proof that
 * the provisional user/defect/integrity checks were performed.
 */
export async function validatePersonalPcDeskR03ProvisionalActivation(
  input: PersonalPcDeskR03ProvisionalActivationInput,
): Promise<PersonalPcDeskR03ProvisionalActivation> {
  const authorization = parseAuthorization(input.authorization);

  await assertTextSha256(
    input.manifestText,
    PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
    'personal PC desk r03 candidate manifest',
  );
  await assertTextSha256(
    input.technicalValidationText,
    PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
    'personal PC desk r03 technical validation',
  );

  const runtimePackage = parsePersonalPcDeskR03CandidatePackage(
    JSON.parse(input.manifestText) as unknown,
  );
  if (
    runtimePackage.status !== 'candidate-awaiting-user-work-pose-visual-review'
    || runtimePackage.runtimeAccepted !== false
    || runtimePackage.technicalAcceptance.status !== 'pass'
  ) {
    throw new Error('Personal PC desk r03 does not satisfy the provisional candidate runtime gate.');
  }
  assertTechnicalCandidateGate(JSON.parse(input.technicalValidationText) as unknown);

  const candidatePlan = createPersonalPcDeskR03CandidatePreloadPlan(runtimePackage, input.resolution);
  const selectedPlan = Object.freeze({
    images: Object.freeze(candidatePlan.images.filter(({ component }) => component === 'actor')),
  });
  if (selectedPlan.images.length !== 8) {
    throw new Error('Personal PC desk r03 provisional runtime must select exactly eight actor images.');
  }
  await Promise.all(selectedPlan.images.map(async (image) => {
    const bytes = await input.getImageBytes(image);
    if (bytes === undefined) {
      throw new Error(`Missing integrity bytes for provisional r03 image '${image.key}'.`);
    }
    await assertSha256(bytes, image.sha256, image.key);
  }));

  const preloadPlan = Object.freeze({ images: Object.freeze([...selectedPlan.images]) });
  return Object.freeze({
    [PROVISIONAL_ACTIVATION_BRAND]: true as const,
    kind: 'personal-pc-desk-r03-provisional-runtime-activation',
    runtimeGate: 'passed-user-authorized-candidate-gate',
    candidateManifestSha256: PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
    technicalValidationSha256: PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
    authorization,
    runtimePackage,
    preloadPlan,
  });
}

function parseAuthorization(value: unknown): PersonalPcDeskR03ProvisionalActivationAuthorization {
  const record = object(value, 'r03 provisional authorization');
  exactKeys(record, [
    'userDecision',
    'candidateId',
    'candidateManifestSha256',
    'chairGeometryChangeAuthorized',
    'knownChairLayerDefect',
    'deferredScope',
  ], 'r03 provisional authorization');
  literal(
    record.userDecision,
    PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE,
    'authorization.userDecision',
  );
  literal(record.candidateId, 'G-connected-human', 'authorization.candidateId');
  literal(
    record.candidateManifestSha256,
    PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
    'authorization.candidateManifestSha256',
  );
  literal(
    record.chairGeometryChangeAuthorized,
    false,
    'authorization.chairGeometryChangeAuthorized',
  );
  literal(
    record.knownChairLayerDefect,
    PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
    'authorization.knownChairLayerDefect',
  );
  literal(
    record.deferredScope,
    PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE,
    'authorization.deferredScope',
  );
  return Object.freeze({
    userDecision: PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE,
    candidateId: 'G-connected-human',
    candidateManifestSha256: PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
    chairGeometryChangeAuthorized: false,
    knownChairLayerDefect: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
    deferredScope: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE,
  });
}

function assertTechnicalCandidateGate(value: unknown): void {
  const validation = object(value, 'r03 technical validation');
  literal(validation.packageRevision, 'personal-pc-desk-r03', 'technical validation packageRevision');
  literal(
    validation.status,
    'technical-pass-awaiting-user-work-pose-visual-review',
    'technical validation status',
  );
  literal(validation.runtimeAccepted, false, 'technical validation runtimeAccepted');

  const summary = object(validation.summary, 'technical validation summary');
  const passed = finiteInteger(summary.passed, 'technical validation summary.passed');
  const failed = finiteInteger(summary.failed, 'technical validation summary.failed');
  const total = finiteInteger(summary.total, 'technical validation summary.total');
  if (failed !== 0 || passed !== total || total <= 0) {
    throw new Error('Personal PC desk r03 technical validation does not pass every candidate check.');
  }

  const checks = object(validation.checks, 'technical validation checks');
  const rows = Object.entries(checks);
  if (rows.length !== total || rows.some(([, result]) => result !== true)) {
    throw new Error('Personal PC desk r03 technical validation contains a failing candidate check.');
  }
}

function object(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${context} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function exactKeys(record: Record<string, unknown>, expected: readonly string[], context: string): void {
  const actual = Object.keys(record).sort();
  const canonical = [...expected].sort();
  if (actual.length !== canonical.length || actual.some((key, index) => key !== canonical[index])) {
    throw new Error(`${context} must contain exactly: ${expected.join(', ')}.`);
  }
}

function literal<T extends string | boolean>(value: unknown, expected: T, context: string): T {
  if (value !== expected) throw new Error(`${context} must be ${String(expected)}.`);
  return expected;
}

function finiteInteger(value: unknown, context: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${context} must be a non-negative integer.`);
  }
  return value;
}
