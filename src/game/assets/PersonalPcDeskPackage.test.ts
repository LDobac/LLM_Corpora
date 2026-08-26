import { describe, expect, it } from 'vitest';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import personalPcDeskSource from './PersonalPcDeskPackage.ts?raw';
import {
  PERSONAL_PC_DESK_MANIFEST_CACHE_KEY,
  PERSONAL_PC_DESK_ORIENTATION_INTENT,
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  createPersonalPcDeskPackageFromItemAtlas,
  parsePersonalPcDeskPackage,
  resolvePersonalPcDeskComposition,
} from './PersonalPcDeskPackage';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

describe('personal PC desk runtime package', () => {
  it('accepts only the explicitly rotated o000 two-layer workstation contract', () => {
    const parsed = parsePersonalPcDeskPackage(makeManifest());

    expect(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY).toBe('personal-pc-desk-runtime-package');
    expect(PERSONAL_PC_DESK_MANIFEST_CACHE_KEY).toBe('llm.personal-pc-desk::manifest::personal-pc-desk-r02');
    expect(parsed.visualKey).toBe('personal-pc-desk');
    expect(parsed.stableAssetId).toBe('equipment/personal-pc-desk');
    expect(parsed.packageRevision).toBe('personal-pc-desk-r02');
    expect(parsed.orientation).toBe('o000');
    expect(parsed.orientationIntent).toEqual({
      chairAdjacentBoundary: 'rear-y',
      deskToChairWorldDirection: [0, -1],
      chairToWorkSurfaceWorldDirection: [0, 1],
    });
    expect(parsed.orientationIntent).toBe(PERSONAL_PC_DESK_ORIENTATION_INTENT);
    expect(parsed.logicalFootprint).toEqual([2, 2]);
    expect(parsed.actorAttachment).toEqual({
      offset1x: [-2, 13],
      displayOrigin1x: [64, 112],
      direction: 'right',
      state: 'work',
      layerOrder: ['static', 'actor', 'chair-in'],
    });
    expect(Object.keys(parsed.layersById)).toEqual(['static', 'chair-in']);
  });

  it('resolves a deterministic static, actor, chair-in composition only through item-atlas frames', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const parsed = createPersonalPcDeskPackageFromItemAtlas(itemAtlas);
    const composition = resolvePersonalPcDeskComposition(parsed, '2x', itemAtlas);

    expect(composition.staticLayer.layer).toBe('static');
    expect(composition.chairInLayer.layer).toBe('chair-in');
    expect(composition.staticLayer.displayScale).toBe(0.5);
    expect(composition.staticLayer.runtimeFrame).toMatchObject({
      textureKey: 'llm.runtime::item-atlas::runtime-item-atlas-r01::2x::page-00',
      frameName: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x',
    });
    expect(composition.chairInLayer.runtimeFrame.frameName)
      .toBe('llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x');
    for (const layer of [composition.staticLayer, composition.chairInLayer]) {
      expect(layer).not.toHaveProperty('url');
      expect(layer).not.toHaveProperty('binaryKey');
      expect(layer).not.toHaveProperty('key');
      expect(layer).not.toHaveProperty('sha256');
    }
    expect(composition.actorAttachment).toBe(parsed.actorAttachment);
  });

  it('rejects orientation, identity, layer, and actor attachment drift', () => {
    expect(() => parsePersonalPcDeskPackage(makeManifest({ orientation: 'o090' }))).toThrow(/o000/i);
    expect(() => parsePersonalPcDeskPackage(makeManifest({
      orientationIntent: {
        ...makeOrientationIntent(),
        chairAdjacentBoundary: 'rear-x',
      },
    }))).toThrow(/orientation intent/i);
    expect(() => parsePersonalPcDeskPackage(makeManifest({ stableAssetId: 'equipment/other-desk' }))).toThrow(/stableAssetId/i);
    expect(() => parsePersonalPcDeskPackage(makeManifest({ layers: [makeLayer('static')] }))).toThrow(/static.*chair-in/i);
    expect(() => parsePersonalPcDeskPackage(makeManifest({
      actorAttachment: { ...makeActorAttachment(), offset1x: [3, 13] },
    }))).toThrow(/actor attachment/i);
  });

  it('removes the predecessor direct-preload API and fails closed on a detached atlas frame', () => {
    expect(personalPcDeskSource).not.toContain('createPersonalPcDeskPreloadPlan');
    expect(personalPcDeskSource).not.toContain('PersonalPcDeskPreloadPlan');
    expect(personalPcDeskSource).not.toContain('source-authority:');
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const runtimePackage = createPersonalPcDeskPackageFromItemAtlas(itemAtlas);
    const detached = {
      ...runtimePackage,
      layersById: {
        ...runtimePackage.layersById,
        static: {
          ...runtimePackage.layersById.static,
          representations: runtimePackage.layersById.static.representations.map((representation) => (
            representation.resolution === '1x'
              ? { ...representation, textureKey: 'llm.visual::missing::personal-pc-desk-r02::o000::static::1x' }
              : representation
          )),
        },
      },
    };
    expect(() => resolvePersonalPcDeskComposition(detached, '1x', itemAtlas)).toThrow(/missing.*item atlas frame/i);
  });
});

type ManifestOverrides = {
  readonly orientation?: string;
  readonly stableAssetId?: string;
  readonly orientationIntent?: unknown;
  readonly actorAttachment?: unknown;
  readonly layers?: readonly unknown[];
};

function makeManifest(overrides: ManifestOverrides = {}) {
  return {
    schemaVersion: '1.0.0',
    recordType: 'personal-pc-desk-package',
    packageRevision: 'personal-pc-desk-r02',
    status: 'runtime-ready',
    visualKey: 'personal-pc-desk',
    stableAssetId: overrides.stableAssetId ?? 'equipment/personal-pc-desk',
    orientation: overrides.orientation ?? 'o000',
    orientationIntent: overrides.orientationIntent ?? makeOrientationIntent(),
    logicalFootprint: [2, 2],
    projection: {
      tileBasis1x: [64, 32],
      sourceBasis1x: [[32, -16], [-32, -16]],
      runtimeBasis1x: [[32, 16], [-32, 16]],
    },
    origin1x: [128, 118.637338],
    hitPolygon1x: [[128, 102.637338], [192, 134.637338], [128, 166.637338], [64, 134.637338]],
    depthAnchor1x: [121.920044, 108.237336],
    actorAttachment: overrides.actorAttachment ?? makeActorAttachment(),
    shadow: {
      enabled: true,
      centerPixels1x: [128, 160],
      radiusPixels1x: [54, 7],
      softRadiusPixels1x: 3,
      alpha: 0.19,
      color: '#0B1722',
      ringCount: 8,
      bakedIntoLayers: false,
    },
    layers: overrides.layers ?? [makeLayer('static'), makeLayer('chair-in')],
    source: {
      basedOnStableAssetId: 'furniture/research-seat',
      basedOnPackageRevision: 'bridge-bay-r02p01',
      basedOnOrientation: 'o000',
      blendSha256: 'C'.repeat(64),
    },
  };
}

function makeOrientationIntent() {
  return {
    chairAdjacentBoundary: 'rear-y',
    deskToChairWorldDirection: [0, -1],
    chairToWorkSurfaceWorldDirection: [0, 1],
  };
}

function makeActorAttachment() {
  return {
    offset1x: [-2, 13],
    displayOrigin1x: [64, 112],
    direction: 'right',
    state: 'work',
    layerOrder: ['static', 'actor', 'chair-in'],
  };
}

function makeLayer(layer: 'static' | 'chair-in') {
  return {
    layer,
    representations: (['1x', '2x'] as const).map((resolution) => ({
      resolution,
      pixelScale: resolution === '1x' ? 1 : 2,
      textureKey: `llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::${layer}::${resolution}`,
      publicUrl: `/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk_o000_${layer}_${resolution}.png`,
      sha256: resolution === '1x' ? 'A'.repeat(64) : 'B'.repeat(64),
      dimensions: resolution === '1x' ? [256, 205] : [512, 410],
    })),
  };
}
