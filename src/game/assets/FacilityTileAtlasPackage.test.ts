import { describe, expect, it } from 'vitest';
import {
  FACILITY_TILE_ATLAS_MANIFEST_SHA256,
  FACILITY_TILE_ATLAS_MANIFEST_URL,
  FACILITY_TILE_FRAME_NAMES,
  assertFacilityTileAtlasTextureContract,
  createFacilityTileAtlasPreloadPlan,
  parseFacilityTileAtlasPackage,
  resolveFacilityTileAtlasProjection,
} from './FacilityTileAtlasPackage';

const FRAMES: Record<string, { x: number; y: number; width: number; height: number }> = Object.fromEntries(
  FACILITY_TILE_FRAME_NAMES.map((frameName, index) => [frameName, {
    x: (index % 6) * 160,
    y: Math.floor(index / 6) * 160,
    width: 160,
    height: 160,
  }]),
);

const BASE_WINDOW_PAIR = ['rear-window-y-left', 'rear-window-y-right'];
const OCEAN_WINDOW_PAIRS = [
  ['rear-window-y-ocean-porthole-left', 'rear-window-y-ocean-porthole-right'],
  ['rear-window-y-ocean-oval-left', 'rear-window-y-ocean-oval-right'],
  ['rear-window-y-ocean-observation-left', 'rear-window-y-ocean-observation-right'],
];
const SPACE_WINDOW_PAIRS = [
  ['rear-window-y-space-angular-left', 'rear-window-y-space-angular-right'],
  ['rear-window-y-space-round-left', 'rear-window-y-space-round-right'],
  ['rear-window-y-space-panoramic-left', 'rear-window-y-space-panoramic-right'],
];

function layoutStyle(visualKey: string) {
  const shared = {
    floorFrames: ['floor-a', 'floor-b', 'floor-cable'],
    rearWallXFrames: ['rear-wall-x'],
    rearWallYFrames: ['rear-wall-y'],
    rearCornerFrame: 'rear-corner',
  };
  if (visualKey === 'home') return {
    ...shared,
    variantSeed: 'home-seamless-window-cap-r09',
    floorFrames: ['floor-cable'],
    fixedFixtureFloorFrames: { founderWorkstation: 'floor-b', serverRack: 'floor-a' },
    rightWallWindowPairs: [BASE_WINDOW_PAIR],
  };
  if (visualKey === 'starter-office') return {
    ...shared,
    variantSeed: 'modern-white-office-r10',
    rightWallWindowPairs: [BASE_WINDOW_PAIR, BASE_WINDOW_PAIR],
  };
  if (visualKey === 'expansion-office') return {
    ...shared,
    variantSeed: 'modern-white-office-r10',
    rightWallWindowPairs: [BASE_WINDOW_PAIR, BASE_WINDOW_PAIR, BASE_WINDOW_PAIR, BASE_WINDOW_PAIR],
  };
  if (visualKey === 'data-center') return {
    ...shared,
    variantSeed: 'data-center-sealed-white-r10',
    rightWallWindowPairs: [],
  };
  if (visualKey === 'ocean-facility') return {
    ...shared,
    variantSeed: 'ocean-facility-teal-r10',
    rightWallWindowPairs: OCEAN_WINDOW_PAIRS,
  };
  return {
    ...shared,
    variantSeed: 'space-facility-hull-r10',
    rightWallWindowPairs: SPACE_WINDOW_PAIRS,
  };
}

function manifest() {
  return {
    schemaVersion: '1.0.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r10',
    status: 'first-pass-integrated',
    authoritySha256: 'A'.repeat(64),
    projection: {
      tileBasis1x: [64, 32],
      sourceBasis1x: [[32, -16], [-32, -16]],
      runtimeBasis1x: [[32, 16], [-32, 16]],
      framePixels1x: [160, 160],
      origin1x: [80, 120],
      bodyShadowBaked: false,
      visualMetrics: {
        homeWallHeightWorld: 2.4,
        characterStandingHeightWorld: 2.0412414523193148,
        homeWallToCharacterRatio: 1.1757550765359257,
        homeWallProjectedVerticalRise1x: 94.06040612287404,
      },
      materialRoles: {
        exposedBase: {
          id: 'exposed-base',
          paletteKey: 'near-black-graphite',
          paletteHex: '#030405',
          targetParts: ['floor-base', 'front-plinth-body'],
        },
      },
      surfaceOwnership: {
        floor: 'exclusive-composited',
        rear: {
          strategy: 'under-floor-composite',
          frames: FACILITY_TILE_FRAME_NAMES.filter((frameName) => !frameName.startsWith('floor-') && !frameName.startsWith('front-')),
        },
        front: {
          strategy: 'alpha-disjoint-world-depth',
          frames: ['front-plinth-x', 'front-plinth-y', 'front-corner'],
        },
      },
    },
    atlases: ['home', 'starter-office', 'expansion-office', 'data-center', 'ocean-facility', 'space-facility'].map((visualKey) => ({
      visualKey,
      stableAssetId: `facility-atlas/${visualKey}`,
      layoutStyle: layoutStyle(visualKey),
      representations: [
        {
          resolution: '1x', pixelScale: 1,
          textureKey: `llm.visual::facility-atlas/${visualKey}::facility-tile-atlas-r10::1x`,
          imageUrl: `/assets/runtime/facility-tile-atlas/r10/${visualKey}_1x.png`,
          atlasUrl: `/assets/runtime/facility-tile-atlas/r10/${visualKey}_1x.atlas.json`,
          imageSha256: 'B'.repeat(64), atlasSha256: 'C'.repeat(64), dimensions: [960, 800], frames: FRAMES,
        },
        {
          resolution: '2x', pixelScale: 2,
          textureKey: `llm.visual::facility-atlas/${visualKey}::facility-tile-atlas-r10::2x`,
          imageUrl: `/assets/runtime/facility-tile-atlas/r10/${visualKey}_2x.png`,
          atlasUrl: `/assets/runtime/facility-tile-atlas/r10/${visualKey}_2x.atlas.json`,
          imageSha256: 'D'.repeat(64), atlasSha256: 'E'.repeat(64), dimensions: [1920, 1600],
          frames: Object.fromEntries(Object.entries(FRAMES).map(([key, frame]) => [key, {
            x: frame.x * 2, y: frame.y * 2, width: frame.width * 2, height: frame.height * 2,
          }])),
        },
      ],
    })),
  };
}

describe('facility tile atlas runtime package', () => {
  it('exposes a content-addressed manifest bootstrap', () => {
    expect(FACILITY_TILE_ATLAS_MANIFEST_URL).toBe('/assets/runtime/facility-tile-atlas/r10/facility-tile-atlas-r10.manifest.json');
    expect(FACILITY_TILE_FRAME_NAMES).toEqual(expect.arrayContaining([
      'rear-wall-x-terracotta',
      'rear-wall-y-terracotta',
      'rear-window-y-ocean-porthole-left',
      'rear-window-y-ocean-observation-right',
      'rear-window-y-space-angular-left',
      'rear-window-y-space-panoramic-right',
    ]));
    expect(FACILITY_TILE_ATLAS_MANIFEST_SHA256).toBe(
      '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E',
    );
  });

  it('strictly accepts six complete 1x/2x modular atlases and resolves logical display scale', () => {
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    const home1x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '1x');
    const home2x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '2x');

    expect(Object.keys(runtimePackage.atlasesByVisualKey)).toHaveLength(6);
    expect(runtimePackage.projection.materialRoles.exposedBase).toEqual({
      id: 'exposed-base',
      paletteKey: 'near-black-graphite',
      paletteHex: '#030405',
      targetParts: ['floor-base', 'front-plinth-body'],
    });
    expect(runtimePackage.projection.visualMetrics).toMatchObject({
      homeWallHeightWorld: 2.4,
      homeWallToCharacterRatio: expect.closeTo(1.1757550765, 8),
      homeWallProjectedVerticalRise1x: expect.closeTo(94.0604061, 6),
    });
    expect(runtimePackage.projection.surfaceOwnership).toEqual({
      floor: 'exclusive-composited',
      rear: {
        strategy: 'under-floor-composite',
        frames: FACILITY_TILE_FRAME_NAMES.filter((frameName) => !frameName.startsWith('floor-') && !frameName.startsWith('front-')),
      },
      front: {
        strategy: 'alpha-disjoint-world-depth',
        frames: ['front-plinth-x', 'front-plinth-y', 'front-corner'],
      },
    });
    expect(Object.keys(home1x.representation.frames)).toEqual(Object.keys(FRAMES));
    expect(home1x.asset.layoutStyle.rightWallWindowPairs).toEqual([BASE_WINDOW_PAIR]);
    expect(runtimePackage.atlasesByVisualKey['starter-office'].layoutStyle.rightWallWindowPairs).toEqual([
      BASE_WINDOW_PAIR,
      BASE_WINDOW_PAIR,
    ]);
    expect(runtimePackage.atlasesByVisualKey['expansion-office'].layoutStyle.rightWallWindowPairs).toHaveLength(4);
    expect(runtimePackage.atlasesByVisualKey['data-center'].layoutStyle.rightWallWindowPairs).toEqual([]);
    expect(runtimePackage.atlasesByVisualKey['ocean-facility'].layoutStyle.rightWallWindowPairs).toEqual(OCEAN_WINDOW_PAIRS);
    expect(runtimePackage.atlasesByVisualKey['space-facility'].layoutStyle.rightWallWindowPairs).toEqual(SPACE_WINDOW_PAIRS);
    expect(home1x.asset.layoutStyle.floorFrames).toEqual(['floor-cable']);
    expect(home1x.asset.layoutStyle.fixedFixtureFloorFrames).toEqual({
      founderWorkstation: 'floor-b',
      serverRack: 'floor-a',
    });
    expect(home1x).toMatchObject({ displayScale: 1, nativeDisplayOrigin: [80, 120] });
    expect(home2x).toMatchObject({ displayScale: 0.5, nativeDisplayOrigin: [160, 240] });
  });

  it('creates one atlas/image-integrity plan per selected facility theme without loading legacy full shells', () => {
    const plan = createFacilityTileAtlasPreloadPlan(parseFacilityTileAtlasPackage(manifest()), '2x');

    expect(plan.atlases).toHaveLength(6);
    expect(plan.atlases.every((entry) => entry.imageUrl.endsWith('_2x.png') && entry.atlasUrl.endsWith('_2x.atlas.json'))).toBe(true);
    expect(plan.atlases.every((entry) => !entry.key.includes('-shell'))).toBe(true);
  });

  it('fails closed when a loaded atlas texture or named frame drifts from the manifest', () => {
    const plan = createFacilityTileAtlasPreloadPlan(parseFacilityTileAtlasPackage(manifest()), '1x');
    const textures = new Map(plan.atlases.map((atlas) => [atlas.key, {
      dimensions: atlas.dimensions,
      frames: FRAMES,
    }]));

    expect(() => assertFacilityTileAtlasTextureContract(plan, (key) => textures.get(key))).not.toThrow();
    const first = plan.atlases[0]!;
    expect(() => assertFacilityTileAtlasTextureContract(plan, (key) => key === first.key
      ? { dimensions: first.dimensions, frames: { ...FRAMES, 'floor-a': { ...FRAMES['floor-a']!, width: 159 } } }
      : textures.get(key))).toThrow(/floor-a.*frame/i);
    expect(() => assertFacilityTileAtlasTextureContract(plan, (key) => key === first.key
      ? { dimensions: [1, 1], frames: FRAMES }
      : textures.get(key))).toThrow(/dimensions/i);
  });

  it('rejects missing module frames, invalid projection, and scaled frame drift', () => {
    const missingFrame = structuredClone(manifest());
    delete (missingFrame.atlases[0]!.representations[0]!.frames as Partial<typeof FRAMES>)['front-corner'];
    expect(() => parseFacilityTileAtlasPackage(missingFrame)).toThrow(/front-corner/);

    const wrongBasis = structuredClone(manifest());
    wrongBasis.projection.runtimeBasis1x[0][1] = -16;
    expect(() => parseFacilityTileAtlasPackage(wrongBasis)).toThrow(/runtime basis/i);

    const wrong2x = structuredClone(manifest());
    wrong2x.atlases[0]!.representations[1]!.frames['floor-a']!.width = 319;
    expect(() => parseFacilityTileAtlasPackage(wrong2x)).toThrow(/frame dimensions/i);
  });

  it('rejects a missing or drifted exposed-base material role', () => {
    const missingRole = structuredClone(manifest());
    delete (missingRole.projection as Partial<typeof missingRole.projection>).materialRoles;
    expect(() => parseFacilityTileAtlasPackage(missingRole)).toThrow(/materialRoles/i);

    const brightBase = structuredClone(manifest());
    brightBase.projection.materialRoles.exposedBase.paletteHex = '#355261';
    expect(() => parseFacilityTileAtlasPackage(brightBase)).toThrow(/exposed base.*palette/i);
  });

  it('rejects a missing or drifted composited floor-surface ownership contract', () => {
    const missingOwnership = structuredClone(manifest());
    delete (missingOwnership.projection as Partial<typeof missingOwnership.projection>).surfaceOwnership;
    expect(() => parseFacilityTileAtlasPackage(missingOwnership)).toThrow(/surfaceOwnership/i);

    const sharedFloor = structuredClone(manifest());
    sharedFloor.projection.surfaceOwnership.floor = 'shared';
    expect(() => parseFacilityTileAtlasPackage(sharedFloor)).toThrow(/floor surface.*composited/i);

    const maskedRear = structuredClone(manifest());
    maskedRear.projection.surfaceOwnership.rear.strategy = 'alpha-disjoint';
    expect(() => parseFacilityTileAtlasPackage(maskedRear)).toThrow(/rear.*under-floor-composite/i);
  });

  it('rejects a home wall height that is not taller than the standing character contract', () => {
    const shortWall = structuredClone(manifest());
    shortWall.projection.visualMetrics.homeWallHeightWorld = 1.62;
    shortWall.projection.visualMetrics.homeWallToCharacterRatio = 1.62
      / shortWall.projection.visualMetrics.characterStandingHeightWorld;
    shortWall.projection.visualMetrics.homeWallProjectedVerticalRise1x = 63.49;

    expect(() => parseFacilityTileAtlasPackage(shortWall)).toThrow(/wall world height|wall-to-character/i);
  });

  it('requires the R10 theme profiles and rejects invalid or cross-theme window pairs', () => {
    const leakedHomeAccent = structuredClone(manifest());
    leakedHomeAccent.atlases[0]!.layoutStyle.rearWallXFrames = ['rear-wall-x', 'rear-wall-x-accent'];
    expect(() => parseFacilityTileAtlasPackage(leakedHomeAccent)).toThrow(/home.*beige|complete.*home/i);

    const leakedResidentialWall = structuredClone(manifest());
    leakedResidentialWall.atlases[1]!.layoutStyle.rearWallYFrames = ['rear-wall-y', 'rear-wall-y-terracotta'];
    expect(() => parseFacilityTileAtlasPackage(leakedResidentialWall)).toThrow(/starter|theme profile|facility/i);

    const driftedFixtureFloor = structuredClone(manifest());
    const driftedHomeStyle = driftedFixtureFloor.atlases[0]!.layoutStyle as {
      fixedFixtureFloorFrames: { founderWorkstation: string };
    };
    driftedHomeStyle.fixedFixtureFloorFrames.founderWorkstation = 'floor-a';
    expect(() => parseFacilityTileAtlasPackage(driftedFixtureFloor)).toThrow(/home.*fixed-fixture|complete.*home/i);

    const crossThemeWindow = structuredClone(manifest());
    crossThemeWindow.atlases[4]!.layoutStyle.rightWallWindowPairs[0] = [
      'rear-window-y-space-round-left',
      'rear-window-y-space-round-right',
    ];
    expect(() => parseFacilityTileAtlasPackage(crossThemeWindow)).toThrow(/ocean|theme profile|window/i);
  });

  it('rejects representation keys or URLs that mix R09 into the active R10 package', () => {
    const mixedRevision = structuredClone(manifest());
    mixedRevision.atlases[0]!.representations[0]!.imageUrl = '/assets/runtime/facility-tile-atlas/r09/home_1x.png';
    expect(() => parseFacilityTileAtlasPackage(mixedRevision)).toThrow(/exact R10 texture key and runtime URLs/i);
  });

});
