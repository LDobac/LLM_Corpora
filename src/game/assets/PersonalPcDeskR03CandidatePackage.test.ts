import { describe, expect, it } from 'vitest';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';
import {
  PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
  assertPersonalPcDeskR03RuntimeRegistrationApproved,
  createPersonalPcDeskR03CandidatePreloadPlan,
  createPersonalPcDeskR03SemanticPackageFromItemAtlas,
  resolvePersonalPcDeskR03SemanticPresentation,
} from './PersonalPcDeskR03CandidatePackage';

describe('personal PC desk r03 semantic authority', () => {
  const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);

  it('restores socket and depth semantics without legacy furniture or actor image payloads', () => {
    const runtimePackage = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);
    expect(runtimePackage).toMatchObject({
      packageRevision: 'personal-pc-desk-r03',
      status: 'candidate-awaiting-user-work-pose-visual-review',
      runtimeAccepted: false,
      technicalAcceptance: {
        status: 'pass',
        validationSha256: PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
      },
    });
    expect(runtimePackage.technicalAcceptance).not.toHaveProperty('validationPublicUrl');
    expect(runtimePackage.layersById).toEqual({ static: [], 'chair-in': [] });
    expect(runtimePackage.actorWorkClip.frames).toHaveLength(8);
    expect(runtimePackage.actorWorkClip.frames.every((frame) => frame.representations.length === 0)).toBe(true);
    expect(runtimePackage.actorAttachment.characterAuthority).toEqual(PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY);
    expect(() => createPersonalPcDeskR03CandidatePreloadPlan(runtimePackage, '1x')).toThrow(/representation/i);
    expect(() => assertPersonalPcDeskR03RuntimeRegistrationApproved(runtimePackage)).toThrow(/unapproved/i);
  });

  it('projects identical semantic world anchors at 1x and 2x without a render fallback', () => {
    const runtimePackage = createPersonalPcDeskR03SemanticPackageFromItemAtlas(itemAtlas);
    const oneX = resolvePersonalPcDeskR03SemanticPresentation(runtimePackage, '1x', { x: 320, y: 180 });
    const twoX = resolvePersonalPcDeskR03SemanticPresentation(runtimePackage, '2x', { x: 320, y: 180 });
    expect(twoX.actorPresentation.worldPosition).toEqual(oneX.actorPresentation.worldPosition);
    expect(twoX.actorPresentation.worldDepthAnchor).toEqual(oneX.actorPresentation.worldDepthAnchor);
    expect(twoX.worldCompositionDepthAnchor).toEqual(oneX.worldCompositionDepthAnchor);
    expect(oneX.actorPresentation.worldDepthAnchor).not.toEqual(oneX.worldCompositionDepthAnchor);
    expect(oneX.semanticCompositionOrder).toEqual(['static', 'actor', 'chair-in']);
    expect([oneX.stationDisplayScale, twoX.stationDisplayScale]).toEqual([1, 0.5]);
  });

  it('fails closed when derived semantic authority drifts', () => {
    const drifted = structuredClone(JSON.parse(itemManifestRaw)) as any;
    drifted.semanticCatalog.personalPcDeskR03.workstationAttachmentProfile.sha256 = 'A'.repeat(64);
    const atlas = parseRuntimeItemAtlasPackage(drifted);
    expect(() => createPersonalPcDeskR03SemanticPackageFromItemAtlas(atlas)).toThrow(/profile SHA-256/i);
  });
});
