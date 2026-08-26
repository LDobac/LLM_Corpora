import type { RuntimeAssetResolution } from '../game/assets/RuntimeAssetContract';
import {
  resolvePersonalPcDeskComposition,
  type PersonalPcDeskPackage,
  type PersonalPcDeskRuntimeLayerProjection,
} from '../game/assets/PersonalPcDeskPackage';
import {
  resolvePersonalPcDeskR03SemanticPresentation,
  type PersonalPcDeskR03CandidatePackage,
  type PersonalPcDeskR03SemanticPresentation,
} from '../game/assets/PersonalPcDeskR03CandidatePackage';
import type { RuntimeItemAtlasPackage } from '../game/assets/RuntimeItemAtlasPackage';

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

type R02FurnitureLayer = PersonalPcDeskRuntimeLayerProjection & {
  readonly layer: 'static' | 'chair-in';
};

interface HybridCompositionEntry {
  readonly component: 'static' | 'actor' | 'chair-in';
  readonly packageRevision: 'personal-pc-desk-r02' | 'personal-pc-desk-r03';
  readonly textureKeys: readonly string[];
  readonly sha256: readonly string[];
}

export interface PersonalPcDeskR03ActorOnR02FurniturePresentation extends PersonalPcDeskR03SemanticPresentation {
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
      sha256: '62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53',
      dimensions: [256, 205] as const,
      displayScale: 1 as const,
    }),
    'chair-in': Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::1x',
      sha256: 'B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A',
      dimensions: [256, 205] as const,
      displayScale: 1 as const,
    }),
  }),
  '2x': Object.freeze({
    static: Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x',
      sha256: '67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74',
      dimensions: [512, 410] as const,
      displayScale: 0.5 as const,
    }),
    'chair-in': Object.freeze({
      key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x',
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
  itemAtlas: RuntimeItemAtlasPackage,
): PersonalPcDeskR03ActorOnR02FurniturePresentation {
  const furniture = resolvePersonalPcDeskComposition(r02FurniturePackage, resolution, itemAtlas);
  const actor = resolvePersonalPcDeskR03SemanticPresentation(
    r03ActorPackage,
    resolution,
    stationWorldPosition,
  );
  const staticLayer = assertExactR02FurnitureLayer(furniture.staticLayer, 'static', resolution);
  const chairInLayer = assertExactR02FurnitureLayer(furniture.chairInLayer, 'chair-in', resolution);
  assertSharedCanvasCompatibility(r02FurniturePackage, actor, staticLayer);

  const runtimeComposition = Object.freeze([
    Object.freeze({
      component: 'static' as const,
      packageRevision: 'personal-pc-desk-r02' as const,
      textureKeys: Object.freeze([staticLayer.runtimeFrame.sourceTextureKey]),
      sha256: Object.freeze([staticLayer.runtimeFrame.sourceSha256]),
    }),
    Object.freeze({
      component: 'actor' as const,
      packageRevision: 'personal-pc-desk-r03' as const,
      textureKeys: Object.freeze([]),
      sha256: Object.freeze([]),
    }),
    Object.freeze({
      component: 'chair-in' as const,
      packageRevision: 'personal-pc-desk-r02' as const,
      textureKeys: Object.freeze([chairInLayer.runtimeFrame.sourceTextureKey]),
      sha256: Object.freeze([chairInLayer.runtimeFrame.sourceSha256]),
    }),
  ] as const);

  return Object.freeze({
    [HYBRID_PRESENTATION_BRAND]: true as const,
    staticLayer,
    chairInLayer,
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
  layer: PersonalPcDeskRuntimeLayerProjection,
  component: T,
  resolution: RuntimeAssetResolution,
): R02FurnitureLayer & { readonly layer: T } {
  const expected = R02_FURNITURE_AUTHORITY[resolution][component];
  if (
    layer.layer !== component
    || layer.resolution !== resolution
    || layer.dimensions[0] !== expected.dimensions[0]
    || layer.dimensions[1] !== expected.dimensions[1]
    || layer.displayScale !== expected.displayScale
    || layer.runtimeFrame.sourceTextureKey !== expected.key
    || layer.runtimeFrame.sourceSha256 !== expected.sha256
  ) {
    throw new Error(`Hybrid ${component} furniture texture must be the exact r02 runtime representation.`);
  }
  return layer as R02FurnitureLayer & { readonly layer: T };
}

function assertSharedCanvasCompatibility(
  r02: PersonalPcDeskPackage,
  r03: PersonalPcDeskR03SemanticPresentation,
  r02Static: PersonalPcDeskRuntimeLayerProjection,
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
}
