import { describe, expect, it } from 'vitest';
import {
  WORKSTATION_SEMANTIC_SOCKET_PAIRS,
  assertSemanticWorkstationAttachmentContract,
  deriveApprovedCharacterDirection,
  resolveSemanticWorkstationActorPresentation,
  resolveSemanticWorkstationCompositionDepthAnchor,
  type CharacterAuthorityReference,
  type SemanticWorkstationActorFrame,
  type SemanticWorkstationAttachment,
  type SemanticWorkstationClipAuthority,
} from './WorkstationAttachment';

describe('semantic workstation attachment', () => {
  it('derives the approved character direction from the workstation forward vector', () => {
    expect(deriveApprovedCharacterDirection([0, -1])).toBe('front');
    expect(deriveApprovedCharacterDirection([1, 0])).toBe('right');
    expect(deriveApprovedCharacterDirection([0, 1])).toBe('back');
    expect(deriveApprovedCharacterDirection([-1, 0])).toBe('left');
    expect(() => deriveApprovedCharacterDirection([0.1, 1])).toThrow(/cardinal/i);
  });

  it('fails closed when a free-form facing direction disagrees with workstation forward', () => {
    const attachment = makeAttachment({
      facing: { derivedDirection: 'right', worldVector: [0, 1], rootYawDegrees: 180 },
    });

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/facing.*back/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment({
        facing: { derivedDirection: 'back', worldVector: [0, 1], rootYawDegrees: 90 },
      }),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/yaw.*180/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [1, 0],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/workstation forward.*facing vector/i);
  });

  it('requires matching pose and complete character authority at the station and actor clip boundary', () => {
    const attachment = makeAttachment();

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip({ poseProfileId: 'character-c/wrong-pose' }),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/pose profile/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip({ poseProfileSha256: 'E'.repeat(64) }),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/pose profile SHA/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip({
        characterAuthority: { ...CHARACTER_AUTHORITY, rigRestSha256: 'F'.repeat(64) },
      }),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/character authority.*rigRestSha256/i);
  });

  it('requires the named root, seat, back, feet, hands, gaze, and depth socket pairs', () => {
    expect(WORKSTATION_SEMANTIC_SOCKET_PAIRS.map(({ id }) => id)).toEqual([
      'pelvis-seat', 'back-contact', 'sole.L', 'sole.R', 'palm.L', 'palm.R',
    ]);
    const attachment = makeAttachment({
      pairedSockets: makeAttachment().pairedSockets.filter(({ id }) => id !== 'palm.R'),
    });

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/paired sockets.*palm\.R/i);
  });

  it('rejects missing named sockets and semantic contact residuals above their declared tolerance', () => {
    const missingActorSocket = makeActorFrame();
    const { ['gaze-forward']: _removed, ...actorSockets1x } = missingActorSocket.actorSockets1x;

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: {
        ...missingActorSocket,
        actorSockets1x: actorSockets1x as typeof missingActorSocket.actorSockets1x,
      },
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/gaze-forward/i);

    const worldSockets = makeWorldSockets();
    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: {
        ...worldSockets,
        actor: { ...worldSockets.actor, 'back-contact': [0, 0.25, 0] },
      },
    })).toThrow(/back.*tolerance/i);
  });

  it('validates gaze as a direction toward the monitor instead of a contact-position residual', () => {
    const worldSockets = makeWorldSockets();
    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: {
        ...worldSockets,
        actor: { ...worldSockets.actor, 'gaze-forward': [1, 0, 0] },
      },
    })).toThrow(/gaze.*angle/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: {
        ...worldSockets,
        station: { ...worldSockets.station, 'monitor-screen-normal': [-1, 0, 0] },
      },
    })).toThrow(/screen incidence angle/i);
  });

  it('resolves seat attachment and actor depth independently with exact 1x and 2x display scaling', () => {
    const input = {
      stationWorldPosition: { x: 320, y: 180 },
      stationDisplayOrigin1x: [128, 118] as const,
      attachment: makeAttachment(),
      workstationForwardWorldDirection: [0, 1] as const,
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    };

    expect(resolveSemanticWorkstationActorPresentation({ ...input, pixelScale: 1 })).toEqual({
      direction: 'back',
      state: 'work',
      worldPosition: { x: 320, y: 202 },
      worldDepthAnchor: { x: 324, y: 216 },
      nativeDisplayOrigin: [126, 132],
      displayScale: 1,
    });
    expect(resolveSemanticWorkstationActorPresentation({ ...input, pixelScale: 2 })).toEqual({
      direction: 'back',
      state: 'work',
      worldPosition: { x: 320, y: 202 },
      worldDepthAnchor: { x: 324, y: 216 },
      nativeDisplayOrigin: [252, 264],
      displayScale: 0.5,
    });
    expect(resolveSemanticWorkstationCompositionDepthAnchor({
      stationWorldPosition: input.stationWorldPosition,
      stationDisplayOrigin1x: input.stationDisplayOrigin1x,
      attachment: input.attachment,
    })).toEqual({ x: 332, y: 222 });
  });

  it('rejects alpha-bottom offsets and non-semantic composition order at the validation boundary', () => {
    const attachmentWithLegacyOffset = {
      ...makeAttachment(),
      offset1x: [-2, 13],
    };
    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: attachmentWithLegacyOffset,
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/legacy.*offset1x/i);

    expect(() => assertSemanticWorkstationAttachmentContract({
      attachment: makeAttachment({ semanticCompositionOrder: ['static', 'chair-in', 'actor'] as never }),
      workstationForwardWorldDirection: [0, 1],
      actorClip: makeActorClip(),
      actorFrame: makeActorFrame(),
      semanticSocketsWorldBU: makeWorldSockets(),
    })).toThrow(/composition/i);
  });
});

const POSE_PROFILE_ID = 'character-c/G-connected-human/work-seated-personal-pc-r03';
const CHARACTER_AUTHORITY: CharacterAuthorityReference = {
  stableAssetId: 'pilot/character-c-3d-structure',
  revision: 'r04',
  candidateId: 'G-connected-human',
  sourceBlendSha256: 'A'.repeat(64),
  meshSha256: 'B'.repeat(64),
  rigRestSha256: 'C'.repeat(64),
};

function makeAttachment(
  overrides: Partial<SemanticWorkstationAttachment> = {},
): SemanticWorkstationAttachment {
  return {
    poseProfileId: POSE_PROFILE_ID,
    poseProfileRevision: 'personal-pc-r03',
    poseProfileSha256: 'D'.repeat(64),
    characterAuthority: CHARACTER_AUTHORITY,
    facing: { derivedDirection: 'back', worldVector: [0, 1], rootYawDegrees: 180 },
    bindingMode: 'paired-semantic-sockets',
    pairedSockets: WORKSTATION_SEMANTIC_SOCKET_PAIRS.map((pair) => ({
      ...pair,
      metric: 'position-residual',
      toleranceBU: 0.02,
    })),
    stationSockets1x: {
      'seat-surface': [128, 140],
      'backrest-contact': [128, 128],
      'floor.L': [112, 168],
      'floor.R': [144, 168],
      'keyboard.L': [116, 104],
      'keyboard.R': [140, 104],
      'monitor-target': [128, 82],
      'monitor-screen-normal': [0, -1],
      'composition-depth': [140, 160],
    },
    gazeBinding: {
      stationTargetSocket: 'monitor-target',
      stationScreenNormalSocket: 'monitor-screen-normal',
      actorOriginSocket: 'gaze-origin',
      actorForwardSocket: 'gaze-forward',
      maxAngleDegrees: 5,
      maxScreenIncidenceDegrees: 15,
    },
    rootBinding: { actorSocket: 'root', mode: 'world-transform-authority', positionResidual: false },
    depthBinding: {
      stationSocket: 'composition-depth',
      actorSocket: 'actor-depth',
      metric: 'sort-projection',
      positionResidual: false,
    },
    semanticCompositionOrder: ['static', 'actor', 'chair-in'],
    ...overrides,
  };
}

function makeActorClip(
  overrides: Partial<SemanticWorkstationClipAuthority> = {},
): SemanticWorkstationClipAuthority {
  return {
    poseProfileId: POSE_PROFILE_ID,
    poseProfileRevision: 'personal-pc-r03',
    poseProfileSha256: 'D'.repeat(64),
    characterAuthority: CHARACTER_AUTHORITY,
    state: 'work',
    ...overrides,
  };
}

function makeActorFrame(): SemanticWorkstationActorFrame {
  return {
    actorSockets1x: {
      root: [126, 142],
      'pelvis-seat': [126, 132],
      'back-contact': [126, 120],
      'sole.L': [110, 160],
      'sole.R': [142, 160],
      'palm.L': [114, 96],
      'palm.R': [138, 96],
      'gaze-origin': [126, 74],
      'gaze-forward': [0, -1],
      'actor-depth': [130, 146],
    },
  };
}

function makeWorldSockets() {
  return {
    station: {
      'seat-surface': [0, 0, 0] as const,
      'backrest-contact': [0, 0, 0] as const,
      'floor.L': [0, 0, 0] as const,
      'floor.R': [0, 0, 0] as const,
      'keyboard.L': [0, 0, 0] as const,
      'keyboard.R': [0, 0, 0] as const,
      'monitor-target': [0, 1, 0] as const,
      'monitor-screen-normal': [0, -1, 0] as const,
      'composition-depth': [0, 0, 0] as const,
    },
    actor: {
      root: [0.01, 0, 0] as const,
      'pelvis-seat': [0.01, 0, 0] as const,
      'back-contact': [0.01, 0, 0] as const,
      'sole.L': [0.01, 0, 0] as const,
      'sole.R': [0.01, 0, 0] as const,
      'palm.L': [0.01, 0, 0] as const,
      'palm.R': [0.01, 0, 0] as const,
      'gaze-origin': [0, 0, 0] as const,
      'gaze-forward': [0, 1, 0] as const,
      'actor-depth': [0.01, 0, 0] as const,
    },
  };
}
