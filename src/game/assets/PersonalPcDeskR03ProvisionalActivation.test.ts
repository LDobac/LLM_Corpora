import { describe, expect, it } from 'vitest';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';
import {
  PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
  PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY,
  createPersonalPcDeskR03SemanticActivation,
} from './PersonalPcDeskR03ProvisionalActivation';

describe('personal PC desk r03 semantic activation', () => {
  const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);

  it('activates only semantic authority and queues no legacy actor or furniture images', () => {
    const activation = createPersonalPcDeskR03SemanticActivation(itemAtlas);
    expect(PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_REGISTRY_KEY)
      .toBe('personal-pc-desk-r03-provisional-runtime-activation');
    expect(activation).toMatchObject({
      kind: 'personal-pc-desk-r03-provisional-runtime-activation',
      runtimeGate: 'passed-user-authorized-candidate-gate',
      authorization: PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
      preloadPlan: { images: [] },
    });
    expect(activation.runtimePackage.layersById).toEqual({ static: [], 'chair-in': [] });
    expect(activation.runtimePackage.actorWorkClip.frames.every((frame) => frame.representations.length === 0)).toBe(true);
  });

  it('fails closed when the narrow authorization changes', () => {
    expect(() => createPersonalPcDeskR03SemanticActivation(itemAtlas, {
      ...PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
      knownChairLayerDefect: `${PERSONAL_PC_DESK_R03_CHAIR_LAYER_DEFECT}-hidden`,
    })).toThrow(/knownChairLayerDefect/i);
    expect(() => createPersonalPcDeskR03SemanticActivation(itemAtlas, {
      ...PERSONAL_PC_DESK_R03_PROVISIONAL_ACTIVATION_AUTHORIZATION,
      chairGeometryChangeAuthorized: true,
    })).toThrow(/chairGeometryChangeAuthorized/i);
  });
});
