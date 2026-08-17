import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json?raw';
import technicalValidationRaw from '../../../public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.technical-validation.json?raw';
import {
  PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
  PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
  PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_URL,
  validatePersonalPcDeskR03ProvisionalActivation,
  type PersonalPcDeskR03ProvisionalActivationAuthorization,
} from './PersonalPcDeskR03ProvisionalActivation';
import { PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256 } from './PersonalPcDeskR03CandidatePackage';

interface ReadFileSync {
  (path: URL): Uint8Array<ArrayBuffer>;
}

const nodeRuntime = (globalThis as typeof globalThis & {
  readonly process?: { readonly getBuiltinModule?: (name: string) => unknown };
}).process;
if (nodeRuntime?.getBuiltinModule === undefined) {
  throw new Error('Personal PC desk provisional activation tests require a Node.js Vitest environment.');
}
const { readFileSync } = nodeRuntime.getBuiltinModule('node:fs') as { readonly readFileSync: ReadFileSync };
const publicRoot = new URL('../../../public/', import.meta.url);

const authorization = Object.freeze({
  userDecision: PERSONAL_PC_DESK_R03_PROVISIONAL_AUTHORIZATION_SCOPE,
  candidateId: 'G-connected-human',
  candidateManifestSha256: PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
  chairGeometryChangeAuthorized: false,
  knownChairLayerDefect: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
  deferredScope: PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFERRED_SCOPE,
} as const satisfies PersonalPcDeskR03ProvisionalActivationAuthorization);

describe('personal PC desk r03 provisional activation gate', () => {
  it('publishes one explicit, additive bootstrap for the provisional in-game package', () => {
    expect(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY).toBe(
      'personal-pc-desk-r03-provisional-runtime-activation',
    );
    expect(PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_CACHE_KEY).toBe(
      'llm.personal-pc-desk::technical-validation::personal-pc-desk-r03',
    );
    expect(PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_URL).toBe(
      '/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.technical-validation.json',
    );
    expect(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION).toEqual(authorization);
  });

  it('brands the exact candidate only after user scope, known chair defect, manifest, validation, and PNG bytes pass', async () => {
    const activation = await validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization,
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    });

    expect(activation.kind).toBe('personal-pc-desk-r03-provisional-runtime-activation');
    expect(activation.runtimeGate).toBe('passed-user-authorized-candidate-gate');
    expect(activation.runtimePackage.status).toBe('candidate-awaiting-user-work-pose-visual-review');
    expect(activation.runtimePackage.runtimeAccepted).toBe(false);
    expect(activation.authorization).toEqual(authorization);
    expect(activation.preloadPlan.images).toHaveLength(8);
    expect(activation.preloadPlan.images.every(({ component }) => component === 'actor')).toBe(true);
    expect(activation.preloadPlan.images[0]).toMatchObject({
      component: 'actor',
      frameIndex: 0,
      sha256: '496CF8DDCDA67C44F25E51735B7B80844938D7BF659EB81D5FC0E141D58971F4',
    });
  });

  it('fails closed when authorization broadens into an unrequested chair geometry change or hides the known defect', async () => {
    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization: { ...authorization, chairGeometryChangeAuthorized: true },
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/chairGeometryChangeAuthorized/i);

    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization: { ...authorization, knownChairLayerDefect: 'none' },
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/knownChairLayerDefect/i);

    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization: { ...authorization, deferredScope: 'silently-accepted' },
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/deferredScope/i);
  });

  it('requires the exact user decision scope and exact candidate identity', async () => {
    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization: { ...authorization, userDecision: 'implicit-preview' },
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/userDecision/i);

    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization: { ...authorization, candidateManifestSha256: 'F'.repeat(64) },
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/candidateManifestSha256/i);
  });

  it('rejects byte drift in the candidate manifest, validation evidence, and selected PNG payloads', async () => {
    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: `${manifestRaw} `,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization,
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/manifest.*SHA-256 mismatch/i);

    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: `${technicalValidationRaw} `,
      resolution: '1x',
      authorization,
      getImageBytes: ({ publicUrl }) => readFileSync(publicFileUrl(publicUrl)),
    })).rejects.toThrow(/technical validation.*SHA-256 mismatch/i);

    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '1x',
      authorization,
      getImageBytes: ({ publicUrl }) => {
        const bytes = readFileSync(publicFileUrl(publicUrl));
        if (!publicUrl.endsWith('personal-pc-desk_o000_actor-work-00_1x.png')) return bytes;
        const drifted = bytes.slice();
        drifted[drifted.length - 1] ^= 1;
        return drifted;
      },
    })).rejects.toThrow(/actor-work::00::1x.*SHA-256 mismatch/i);
  });

  it('rejects missing selected PNG integrity bytes', async () => {
    await expect(validatePersonalPcDeskR03ProvisionalActivation({
      manifestText: manifestRaw,
      technicalValidationText: technicalValidationRaw,
      resolution: '2x',
      authorization,
      getImageBytes: () => undefined,
    })).rejects.toThrow(/missing integrity bytes/i);
  });
});

function publicFileUrl(publicUrl: string): URL {
  return new URL(publicUrl.replace(/^\//, ''), publicRoot);
}
