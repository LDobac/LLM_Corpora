import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolvePersonalPcDeskComposition,
  type PersonalPcDeskPackage,
  type PersonalPcDeskPreloadImage,
} from '../game/assets/PersonalPcDeskPackage';
import {
  resolvePersonalPcDeskR03CandidatePresentation,
  type PersonalPcDeskR03CandidatePackage,
  type PersonalPcDeskR03CandidatePresentation,
} from '../game/assets/PersonalPcDeskR03CandidatePackage';

export interface PersonalPcDeskR03ActorAnimationSource {
  readonly actorFrames: readonly {
    readonly frameIndex: number;
    readonly key: string;
  }[];
  readonly actorAnimation: {
    readonly frameRate: number;
    readonly repeat: number;
  };
}

export interface PersonalPcDeskR03ActorAnimationConfig {
  readonly key: string;
  readonly frames: readonly { readonly key: string }[];
  readonly frameRate: number;
  readonly repeat: number;
}

const HYBRID_PRESENTATION_BRAND: unique symbol = Symbol('personal-pc-desk-r03-actor-on-r02-furniture');

type R02FurnitureLayer = PersonalPcDeskPreloadImage & {
  readonly layer: 'static' | 'chair-in';
};

interface HybridCompositionEntry {
  readonly component: 'static' | 'actor' | 'chair-in';
  readonly packageRevision: 'personal-pc-desk-r02' | 'personal-pc-desk-r03';
  readonly textureKeys: readonly string[];
  readonly sha256: readonly string[];
}

export interface PersonalPcDeskR03ActorOnR02FurniturePresentation extends Omit<
  PersonalPcDeskR03CandidatePresentation,
  'staticLayer' | 'chairInLayer'
> {
  readonly [HYBRID_PRESENTATION_BRAND]: true;
  readonly staticLayer: R02FurnitureLayer & { readonly layer: 'static' };
  readonly chairInLayer: R02FurnitureLayer & { readonly layer: 'chair-in' };
  readonly furniturePackageRevision: 'personal-pc-desk-r02';
  readonly actorPackageRevision: 'personal-pc-desk-r03';
  readonly runtimeComposition: readonly [
    HybridCompositionEntry & { readonly component: 'static'; readonly packageRevision: 'personal-pc-desk-r02' },
    HybridCompositionEntry & { readonly component: 'actor'; readonly packageRevision: 'personal-pc-desk-r03' },
    HybridCompositionEntry & { readonly component: 'chair-in'; readonly packageRevision: 'personal-pc-desk-r02' },
  ];
}

const R02_FURNITURE_AUTHORITY = Object.freeze({
  '1x': Object.freeze({
    static: Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::1x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_static_1x.png',
      sha256: '62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53',
      dimensions: [256, 205] as const,
      displayScale: 1 as const,
    }),
    'chair-in': Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::1x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_chair-in_1x.png',
      sha256: 'B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A',
      dimensions: [256, 205] as const,
      displayScale: 1 as const,
    }),
  }),
  '2x': Object.freeze({
    static: Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_static_2x.png',
      sha256: '67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74',
      dimensions: [512, 410] as const,
      displayScale: 0.5 as const,
    }),
    'chair-in': Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x',
      url: '/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_chair-in_2x.png',
      sha256: '7CD3E25CF62D0873E34E7B23A22D13E4B635A828E684FC4FF3CD00A602C01531',
      dimensions: [512, 410] as const,
      displayScale: 0.5 as const,
    }),
  }),
});

/**
 * Converts the hash-locked r03 work clip's individual PNG textures into one
 * Phaser multi-texture animation without introducing scene-local frame data.
 */
export function createPersonalPcDeskR03ActorAnimationConfig(
  source: PersonalPcDeskR03ActorAnimationSource,
): PersonalPcDeskR03ActorAnimationConfig {
  if (source.actorFrames.length !== 8) {
    throw new Error('Personal PC desk r03 runtime animation requires exactly eight work frames.');
  }
  source.actorFrames.forEach((frame, index) => {
    if (frame.frameIndex !== index) {
      throw new Error('Personal PC desk r03 actor frames must remain in manifest order.');
    }
    if (frame.key.length === 0) {
      throw new Error(`Personal PC desk r03 actor frame ${index} is missing its texture key.`);
    }
  });
  return {
    key: `office-founder::personal-pc-desk-r03::${source.actorFrames[0]!.key}`,
    frames: source.actorFrames.map(({ key }) => ({ key })),
    frameRate: source.actorAnimation.frameRate,
    repeat: source.actorAnimation.repeat,
  };
}

/**
 * Keeps the r03 G pose/animation/semantic projection but deliberately rejects
 * the r03 furniture renders. The two visible furniture layers are selected
 * from the already accepted and byte-verified r02 runtime package only.
 */
export function resolvePersonalPcDeskR03ActorOnR02FurniturePresentation(
  r02FurniturePackage: PersonalPcDeskPackage,
  r03ActorPackage: PersonalPcDeskR03CandidatePackage,
  resolution: RuntimeAssetResolution,
  stationWorldPosition: { readonly x: number; readonly y: number },
): PersonalPcDeskR03ActorOnR02FurniturePresentation {
  const furniture = resolvePersonalPcDeskComposition(r02FurniturePackage, resolution);
  const actor = resolvePersonalPcDeskR03CandidatePresentation(
    r03ActorPackage,
    resolution,
    stationWorldPosition,
  );
  const staticLayer = assertExactR02FurnitureLayer(furniture.staticLayer, 'static', resolution);
  const chairInLayer = assertExactR02FurnitureLayer(furniture.chairInLayer, 'chair-in', resolution);
  assertActorFramesRemainR03(actor, resolution);
  assertSharedCanvasCompatibility(r02FurniturePackage, actor, staticLayer);

  const runtimeComposition = Object.freeze([
    Object.freeze({
      component: 'static' as const,
      packageRevision: 'personal-pc-desk-r02' as const,
      textureKeys: Object.freeze([staticLayer.key]),
      sha256: Object.freeze([staticLayer.sha256]),
    }),
    Object.freeze({
      component: 'actor' as const,
      packageRevision: 'personal-pc-desk-r03' as const,
      textureKeys: Object.freeze(actor.actorFrames.map(({ key }) => key)),
      sha256: Object.freeze(actor.actorFrames.map(({ sha256 }) => sha256)),
    }),
    Object.freeze({
      component: 'chair-in' as const,
      packageRevision: 'personal-pc-desk-r02' as const,
      textureKeys: Object.freeze([chairInLayer.key]),
      sha256: Object.freeze([chairInLayer.sha256]),
    }),
  ] as const);

  return Object.freeze({
    [HYBRID_PRESENTATION_BRAND]: true as const,
    staticLayer,
    chairInLayer,
    actorFrames: actor.actorFrames,
    actorPresentation: actor.actorPresentation,
    actorAnimation: actor.actorAnimation,
    semanticCompositionOrder: actor.semanticCompositionOrder,
    nativeStationDisplayOrigin: actor.nativeStationDisplayOrigin,
    nativeHitPolygon: actor.nativeHitPolygon,
    stationDisplayScale: actor.stationDisplayScale,
    worldCompositionDepthAnchor: actor.worldCompositionDepthAnchor,
    shadow: actor.shadow,
    furniturePackageRevision: 'personal-pc-desk-r02',
    actorPackageRevision: 'personal-pc-desk-r03',
    runtimeComposition,
  });
}

function assertExactR02FurnitureLayer<T extends 'static' | 'chair-in'>(
  layer: PersonalPcDeskPreloadImage,
  component: T,
  resolution: RuntimeAssetResolution,
): R02FurnitureLayer & { readonly layer: T } {
  const expected = R02_FURNITURE_AUTHORITY[resolution][component];
  if (
    layer.layer !== component
    || layer.resolution !== resolution
    || layer.key !== expected.key
    || layer.url !== expected.url
    || layer.sha256 !== expected.sha256
    || layer.dimensions[0] !== expected.dimensions[0]
    || layer.dimensions[1] !== expected.dimensions[1]
    || layer.displayScale !== expected.displayScale
  ) {
    throw new Error(`Hybrid ${component} furniture texture must be the exact r02 runtime representation.`);
  }
  return layer as R02FurnitureLayer & { readonly layer: T };
}

function assertActorFramesRemainR03(
  actor: PersonalPcDeskR03CandidatePresentation,
  resolution: RuntimeAssetResolution,
): void {
  if (actor.actorFrames.length !== 8) {
    throw new Error('Hybrid actor source must retain all eight r03 G work frames.');
  }
  actor.actorFrames.forEach((frame, index) => {
    const frameToken = String(index).padStart(2, '0');
    const expectedKey =
      `llm.visual::equipment/personal-pc-desk::personal-pc-desk-r03::o000::actor-work::${frameToken}::${resolution}`;
    const expectedUrl =
      `/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk_o000_actor-work-${frameToken}_${resolution}.png`;
    if (frame.frameIndex !== index || frame.key !== expectedKey || frame.url !== expectedUrl) {
      throw new Error(`Hybrid actor frame ${index} must remain the exact r03 G actor representation.`);
    }
  });
}

function assertSharedCanvasCompatibility(
  r02: PersonalPcDeskPackage,
  r03: PersonalPcDeskR03CandidatePresentation,
  r02Static: PersonalPcDeskPreloadImage,
): void {
  if (r02Static.displayScale !== r03.stationDisplayScale) {
    throw new Error('Hybrid r02 furniture and r03 actor display scales are incompatible.');
  }
  const pixelScale = r02Static.resolution === '1x' ? 1 : 2;
  const expectedNativeOrigin = r02.origin1x.map((value) => value * pixelScale);
  if (expectedNativeOrigin.some(
    (value, index) => Math.abs(value - r03.nativeStationDisplayOrigin[index]) > 0.001,
  )) {
    throw new Error('Hybrid r02 furniture and r03 semantic station origins are incompatible.');
  }
  if (r03.actorFrames.some((frame) => (
    frame.dimensions[0] !== r02Static.dimensions[0]
    || frame.dimensions[1] !== r02Static.dimensions[1]
  ))) {
    throw new Error('Hybrid r02 furniture and r03 actor frames must share one canvas.');
  }
}
