import { describe, expect, it } from 'vitest';
import {
  PERSONAL_PC_DESK_MANIFEST_CACHE_KEY,
  PERSONAL_PC_DESK_MANIFEST_URL,
  PERSONAL_PC_DESK_ORIENTATION_INTENT,
  PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY,
  assertPersonalPcDeskTextureDimensions,
  createPersonalPcDeskPreloadPlan,
  parsePersonalPcDeskPackage,
  resolvePersonalPcDeskComposition,
} from './PersonalPcDeskPackage';

describe('personal PC desk runtime package', () => {
  it('accepts only the explicitly rotated o000 two-layer workstation contract', () => {
    const parsed = parsePersonalPcDeskPackage(makeManifest());

    expect(PERSONAL_PC_DESK_PACKAGE_REGISTRY_KEY).toBe('personal-pc-desk-runtime-package');
    expect(PERSONAL_PC_DESK_MANIFEST_URL).toBe('/assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk-r02.manifest.json');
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

  it('creates one static and one chair-in preload image for the selected tier', () => {
    const parsed = parsePersonalPcDeskPackage(makeManifest());

    expect(createPersonalPcDeskPreloadPlan(parsed, '1x').images).toEqual([
      expect.objectContaining({
        layer: 'static',
        key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::1x',
        displayScale: 1,
        dimensions: [256, 205],
      }),
      expect.objectContaining({
        layer: 'chair-in',
        key: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::1x',
        displayScale: 1,
        dimensions: [256, 205],
      }),
    ]);
    expect(createPersonalPcDeskPreloadPlan(parsed, '2x').images).toEqual([
      expect.objectContaining({ layer: 'static', displayScale: 0.5, dimensions: [512, 410] }),
      expect.objectContaining({ layer: 'chair-in', displayScale: 0.5, dimensions: [512, 410] }),
    ]);
  });

  it('resolves a deterministic static, actor, chair-in composition without scene offsets', () => {
    const parsed = parsePersonalPcDeskPackage(makeManifest());
    const composition = resolvePersonalPcDeskComposition(parsed, '2x');

    expect(composition.staticLayer.layer).toBe('static');
    expect(composition.chairInLayer.layer).toBe('chair-in');
    expect(composition.staticLayer.displayScale).toBe(0.5);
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

  it('fails closed when a selected texture is missing or has unexpected dimensions', () => {
    const plan = createPersonalPcDeskPreloadPlan(parsePersonalPcDeskPackage(makeManifest()), '1x');

    expect(() => assertPersonalPcDeskTextureDimensions(plan, () => undefined)).toThrow(/missing loaded/i);
    expect(() => assertPersonalPcDeskTextureDimensions(plan, () => [255, 205])).toThrow(/dimensions/i);
    expect(() => assertPersonalPcDeskTextureDimensions(plan, () => [256, 205])).not.toThrow();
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
