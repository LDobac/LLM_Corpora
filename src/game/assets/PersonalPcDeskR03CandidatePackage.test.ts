import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json?raw';
import technicalValidationRaw from '../../../public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.technical-validation.json?raw';
import { assertSha256 } from './RuntimeAssetIntegrity';
import {
  PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
  PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY,
  PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
  assertPersonalPcDeskR03CandidateTextureDimensions,
  assertPersonalPcDeskR03RuntimeRegistrationApproved,
  createPersonalPcDeskR03CandidatePreloadPlan,
  parsePersonalPcDeskR03CandidatePackage,
  resolvePersonalPcDeskR03CandidatePresentation,
} from './PersonalPcDeskR03CandidatePackage';

describe('personal PC desk r03 candidate package', () => {
  it('parses hash-locked generated technical-PASS fixtures while keeping runtime registration unapproved', async () => {
    await expect(assertSha256(
      new TextEncoder().encode(manifestRaw),
      PERSONAL_PC_DESK_R03_CANDIDATE_MANIFEST_SHA256,
      'personal PC desk r03 candidate manifest',
    )).resolves.toBeUndefined();
    await expect(assertSha256(
      new TextEncoder().encode(technicalValidationRaw),
      PERSONAL_PC_DESK_R03_TECHNICAL_VALIDATION_SHA256,
      'personal PC desk r03 technical validation',
    )).resolves.toBeUndefined();
    const validation = record(JSON.parse(technicalValidationRaw) as unknown, 'technical validation');
    expect(validation.status).toBe('technical-pass-awaiting-user-work-pose-visual-review');
    expect(validation.runtimeAccepted).toBe(false);
    const parsed = parsePersonalPcDeskR03CandidatePackage(JSON.parse(manifestRaw) as unknown);
    expect(parsed.technicalAcceptance.status).toBe('pass');
    expect(parsed.status).toBe('candidate-awaiting-user-work-pose-visual-review');
    expect(parsed.runtimeAccepted).toBe(false);
    expect(() => assertPersonalPcDeskR03RuntimeRegistrationApproved(parsed)).toThrow(/remains unapproved/i);
  });

  it('parses a technically accepted candidate with exact G, workstation, pose, and semantic anchors', () => {
    const parsed = parsePersonalPcDeskR03CandidatePackage(makePassingCandidate());

    expect(parsed.status).toBe('candidate-awaiting-user-work-pose-visual-review');
    expect(parsed.runtimeAccepted).toBe(false);
    expect(parsed.actorAttachment.characterAuthority).toEqual(PERSONAL_PC_DESK_R03_CHARACTER_AUTHORITY);
    expect(parsed.actorAttachment.poseProfileSha256).toBe(parsed.actorWorkClip.poseProfileSha256);
    expect(parsed.actorAttachment.facing).toEqual({
      derivedDirection: 'back', worldVector: [0, 1], rootYawDegrees: 180,
    });
    expect(Object.keys(parsed.actorAttachment.stationSockets1x)).toEqual([
      'seat-surface', 'backrest-contact', 'floor.L', 'floor.R', 'keyboard.L',
      'keyboard.R', 'monitor-target', 'monitor-screen-normal', 'composition-depth',
    ]);
    expect(parsed.actorWorkClip.frames).toHaveLength(8);
    expect(parsed.semanticComposition.layerOrder).toEqual(['static', 'actor', 'chair-in']);
  });

  it('creates two furniture images and eight actor frames at exact 1x and 2x scale', () => {
    const parsed = parsePersonalPcDeskR03CandidatePackage(makePassingCandidate());
    const oneX = createPersonalPcDeskR03CandidatePreloadPlan(parsed, '1x');
    const twoX = createPersonalPcDeskR03CandidatePreloadPlan(parsed, '2x');

    expect(oneX.images).toHaveLength(10);
    expect(oneX.images.map(({ component }) => component)).toEqual([
      'static', 'actor', 'actor', 'actor', 'actor', 'actor', 'actor', 'actor', 'actor', 'chair-in',
    ]);
    expect(oneX.images.every((image) => image.displayScale === 1 && image.dimensions[0] === 256)).toBe(true);
    expect(twoX.images.every((image) => image.displayScale === 0.5 && image.dimensions[0] === 512)).toBe(true);
    expect(twoX.images.filter(({ component }) => component === 'actor').map(({ frameIndex }) => frameIndex))
      .toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('keeps semantic seat placement, actor depth, and composition depth density-invariant and separate', () => {
    const parsed = parsePersonalPcDeskR03CandidatePackage(makePassingCandidate());
    const oneX = resolvePersonalPcDeskR03CandidatePresentation(parsed, '1x', { x: 320, y: 180 });
    const twoX = resolvePersonalPcDeskR03CandidatePresentation(parsed, '2x', { x: 320, y: 180 });

    expect(oneX.actorPresentation.direction).toBe('back');
    expect(twoX.actorPresentation.worldPosition).toEqual(oneX.actorPresentation.worldPosition);
    expect(twoX.actorPresentation.worldDepthAnchor).toEqual(oneX.actorPresentation.worldDepthAnchor);
    expect(twoX.worldCompositionDepthAnchor).toEqual(oneX.worldCompositionDepthAnchor);
    expect(oneX.actorPresentation.worldDepthAnchor).not.toEqual(oneX.worldCompositionDepthAnchor);
    expect(twoX.actorPresentation.nativeDisplayOrigin).toEqual(
      oneX.actorPresentation.nativeDisplayOrigin.map((value) => value * 2),
    );
    expect(oneX.stationDisplayScale).toBe(1);
    expect(twoX.stationDisplayScale).toBe(0.5);
    expect(oneX.semanticCompositionOrder).toEqual(['static', 'actor', 'chair-in']);
  });

  it('rejects direction, identity, required socket, composition, and density drift', () => {
    const directionDrift = makePassingCandidate();
    childRecord(childRecord(directionDrift, 'actorAttachment'), 'facing').derivedDirection = 'right';
    expect(() => parsePersonalPcDeskR03CandidatePackage(directionDrift)).toThrow(/derivedDirection/i);

    const identityDrift = makePassingCandidate();
    childRecord(childRecord(identityDrift, 'actorAttachment'), 'characterAuthority').meshSha256 = 'F'.repeat(64);
    expect(() => parsePersonalPcDeskR03CandidatePackage(identityDrift)).toThrow(/characterAuthority.*mismatch/i);

    const missingSocket = makePassingCandidate();
    const frames = array(childRecord(missingSocket, 'actorWorkClip').frames, 'actorWorkClip.frames');
    delete childRecord(record(frames[0], 'actor frame'), 'actorSockets1x')['gaze-forward'];
    expect(() => parsePersonalPcDeskR03CandidatePackage(missingSocket)).toThrow(/gaze-forward/i);

    const compositionDrift = makePassingCandidate();
    childRecord(compositionDrift, 'semanticComposition').layerOrder = ['static', 'chair-in', 'actor'];
    expect(() => parsePersonalPcDeskR03CandidatePackage(compositionDrift)).toThrow(/layerOrder/i);

    const densityDrift = makePassingCandidate();
    const clipFrames = array(childRecord(densityDrift, 'actorWorkClip').frames, 'actorWorkClip.frames');
    const representations = array(record(clipFrames[0], 'actor frame').representations, 'representations');
    record(representations[1], '2x representation').dimensions = [511, 410];
    expect(() => parsePersonalPcDeskR03CandidatePackage(densityDrift)).toThrow(/dimensions/i);
  });

  it('fails closed when a selected candidate texture is missing or has the wrong dimensions', () => {
    const plan = createPersonalPcDeskR03CandidatePreloadPlan(
      parsePersonalPcDeskR03CandidatePackage(makePassingCandidate()),
      '1x',
    );
    expect(() => assertPersonalPcDeskR03CandidateTextureDimensions(plan, () => undefined)).toThrow(/missing loaded/i);
    expect(() => assertPersonalPcDeskR03CandidateTextureDimensions(plan, () => [255, 205])).toThrow(/dimensions/i);
    expect(() => assertPersonalPcDeskR03CandidateTextureDimensions(plan, () => [256, 205])).not.toThrow();
  });
});

function makePassingCandidate(): Record<string, unknown> {
  const manifest = JSON.parse(manifestRaw) as unknown;
  const root = record(manifest, 'manifest');
  childRecord(root, 'technicalAcceptance').status = 'pass';
  const attachment = childRecord(root, 'actorAttachment');
  childRecord(attachment, 'gazeBinding').maxScreenIncidenceDegrees = 15;

  const world = childRecord(root, 'semanticSocketsWorldBU');
  const station = childRecord(world, 'station');
  const actorFrames = array(world.actorFrames, 'semanticSocketsWorldBU.actorFrames');
  const firstActor = childRecord(record(actorFrames[0], 'actor frame evidence'), 'actor');
  station['floor.L'] = structuredClone(firstActor['sole.L']);
  station['floor.R'] = structuredClone(firstActor['sole.R']);
  return root;
}

function record(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${context} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function childRecord(value: unknown, key: string): Record<string, unknown> {
  const parent = record(value, 'parent');
  return record(parent[key], key);
}

function array(value: unknown, context: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${context} must be an array.`);
  return value;
}
