import { describe, expect, it } from 'vitest';
import {
  FACILITY_TILE_ATLAS_MANIFEST_SHA256,
  FACILITY_TILE_ATLAS_MANIFEST_URL,
  FACILITY_TILE_FRAME_NAMES,
  FACILITY_TILE_VISUAL_KEYS,
  assertFacilityTileAtlasTextureContract,
  createFacilityTileAtlasPreloadPlan,
  parseFacilityTileAtlasPackage,
  resolveFacilityTileAtlasFrameName,
  resolveFacilityTileAtlasProjection,
  type FacilityTileAtlasFrame,
} from './FacilityTileAtlasPackage';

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

function frameRecord(visualIndex: number, logicalIndex: number, scale: 1 | 2) {
  const uniqueIndex = (visualIndex * FACILITY_TILE_FRAME_NAMES.length + logicalIndex) % 61;
  const width1x = 20 + uniqueIndex % 3;
  const height1x = 24 + uniqueIndex % 5;
  return {
    frameName: `${FACILITY_TILE_VISUAL_KEYS[visualIndex]}/${FACILITY_TILE_FRAME_NAMES[logicalIndex]}`,
    frame: {
      x: ((uniqueIndex % 10) * 45 + 2) * scale,
      y: (Math.floor(uniqueIndex / 10) * 60 + 2) * scale,
      width: width1x * scale,
      height: height1x * scale,
    },
    trimmed: true,
    spriteSourceSize: {
      x: (5 + uniqueIndex % 4) * scale,
      y: (7 + uniqueIndex % 6) * scale,
      width: width1x * scale,
      height: height1x * scale,
    },
    sourceSize: [160 * scale, 160 * scale],
  };
}

function representation(visualIndex: number, resolution: '1x' | '2x') {
  const scale = resolution === '1x' ? 1 : 2;
  return {
    resolution,
    pixelScale: scale,
    textureKey: `llm.visual::facility-atlas/shared::facility-tile-atlas-r11::${resolution}`,
    imageUrl: `/assets/runtime/facility-tile-atlas/r11/facility-tiles_${resolution}.webp`,
    imageFormat: 'lossless-webp',
    atlasUrl: `/assets/runtime/facility-tile-atlas/r11/facility-tiles_${resolution}.atlas.json`,
    imageSha256: resolution === '1x' ? 'B'.repeat(64) : 'D'.repeat(64),
    imageRgbaSha256: resolution === '1x' ? 'F'.repeat(64) : '9'.repeat(64),
    atlasSha256: resolution === '1x' ? 'C'.repeat(64) : 'E'.repeat(64),
    dimensions: [512 * scale, 512 * scale],
    paddingPixels: 2 * scale,
    frames: Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName, logicalIndex) => [
      frameName,
      frameRecord(visualIndex, logicalIndex, scale),
    ])),
  };
}

function manifest() {
  return {
    schemaVersion: '1.1.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r11',
    status: 'runtime-optimized',
    authoritySha256: 'A'.repeat(64),
    sourcePackage: {
      packageRevision: 'facility-tile-atlas-r10',
      manifestSha256: '0DEB5256FE292F99BB7D33D9276E05C1DC276645BE7C6C7A76DA2937CA76904E',
    },
    optimization: {
      sharedAtlasCountPerResolution: 1,
      sourceFrameCount: 162,
      uniqueTrimmedRectCount: 61,
      logicalPadding1x: 2,
    },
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
    atlases: FACILITY_TILE_VISUAL_KEYS.map((visualKey, visualIndex) => ({
      visualKey,
      stableAssetId: `facility-atlas/${visualKey}`,
      layoutStyle: layoutStyle(visualKey),
      representations: [representation(visualIndex, '1x'), representation(visualIndex, '2x')],
    })),
  };
}

describe('facility tile atlas runtime package', () => {
  it('exposes the content-addressed R11 bootstrap and its accepted R10 source', () => {
    expect(FACILITY_TILE_ATLAS_MANIFEST_URL).toBe('/assets/runtime/facility-tile-atlas/r11/facility-tile-atlas-r11.manifest.json');
    expect(FACILITY_TILE_ATLAS_MANIFEST_SHA256).toBe('763CA758DDF3EC4660BE128F67EA4BFC144D26C15ACE2C088998F264383BED18');
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    expect(runtimePackage).toMatchObject({
      packageRevision: 'facility-tile-atlas-r11',
      sourcePackage: { packageRevision: 'facility-tile-atlas-r10' },
      optimization: {
        sharedAtlasCountPerResolution: 1,
        sourceFrameCount: 162,
        uniqueTrimmedRectCount: 61,
        logicalPadding1x: 2,
      },
    });
  });

  it('loads exactly one shared trimmed atlas for the selected resolution', () => {
    const plan = createFacilityTileAtlasPreloadPlan(parseFacilityTileAtlasPackage(manifest()), '2x');
    expect(plan.atlases).toHaveLength(1);
    expect(plan.atlases[0]).toMatchObject({
      imageUrl: '/assets/runtime/facility-tile-atlas/r11/facility-tiles_2x.webp',
      imageFormat: 'lossless-webp',
      atlasUrl: '/assets/runtime/facility-tile-atlas/r11/facility-tiles_2x.atlas.json',
      dimensions: [1024, 1024],
      paddingPixels: 4,
    });
    expect(Object.keys(plan.atlases[0]!.frames)).toHaveLength(162);
  });

  it('resolves logical frames to namespaced Phaser frames without moving the origin', () => {
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    const home1x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '1x');
    const home2x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '2x');
    expect(resolveFacilityTileAtlasFrameName(home1x.representation, 'rear-corner')).toBe('home/rear-corner');
    expect(home1x).toMatchObject({ displayScale: 1, nativeDisplayOrigin: [80, 120] });
    expect(home2x).toMatchObject({ displayScale: 0.5, nativeDisplayOrigin: [160, 240] });
  });

  it('fails closed when a shared texture cut or trim contract drifts', () => {
    const plan = createFacilityTileAtlasPreloadPlan(parseFacilityTileAtlasPackage(manifest()), '1x');
    const atlas = plan.atlases[0]!;
    const loadedFrames = Object.fromEntries(Object.entries(atlas.frames).map(([name, frame]) => [name, {
      frame: frame.frame,
      trimmed: frame.trimmed,
      spriteSourceSize: frame.spriteSourceSize,
      sourceSize: frame.sourceSize,
    }]));
    expect(() => assertFacilityTileAtlasTextureContract(plan, () => ({ dimensions: atlas.dimensions, frames: loadedFrames }))).not.toThrow();
    expect(() => assertFacilityTileAtlasTextureContract(plan, () => ({
      dimensions: atlas.dimensions,
      frames: {
        ...loadedFrames,
        'home/floor-a': {
          ...loadedFrames['home/floor-a']!,
          spriteSourceSize: { ...loadedFrames['home/floor-a']!.spriteSourceSize, x: 99 },
        },
      },
    }))).toThrow(/home\/floor-a.*frame/i);
  });

  it('rejects missing frames, canvas drift, and invalid cross-offset aliases', () => {
    const missingFrame = structuredClone(manifest());
    delete (missingFrame.atlases[0]!.representations[0]!.frames as Record<string, unknown>)['front-corner'];
    expect(() => parseFacilityTileAtlasPackage(missingFrame)).toThrow(/front-corner/);
    const wrongCanvas = structuredClone(manifest());
    wrongCanvas.atlases[0]!.representations[1]!.frames['floor-a']!.sourceSize = [319, 320];
    expect(() => parseFacilityTileAtlasPackage(wrongCanvas)).toThrow(/sourceSize|metadata drifts/i);
    const crossOffsetAlias = structuredClone(manifest());
    crossOffsetAlias.atlases[2]!.representations[0]!.frames['rear-window-y-right']!.spriteSourceSize.x += 1;
    expect(() => parseFacilityTileAtlasPackage(crossOffsetAlias)).toThrow(/aliases.*trim offsets/i);
  });

  it('rejects legacy per-theme URLs and a mixed package revision', () => {
    const legacyUrl = structuredClone(manifest());
    legacyUrl.atlases[0]!.representations[0]!.imageUrl = '/assets/runtime/facility-tile-atlas/r10/home_1x.png';
    expect(() => parseFacilityTileAtlasPackage(legacyUrl)).toThrow(/imageUrl|shared R11 texture key and runtime URLs/i);
    const mismatchedEncoding = structuredClone(manifest());
    mismatchedEncoding.atlases[0]!.representations[0]!.imageFormat = 'png';
    expect(() => parseFacilityTileAtlasPackage(mismatchedEncoding)).toThrow(/imageFormat|imageUrl|runtime URLs/i);
    const largerWebpFallback = structuredClone(manifest());
    for (const atlas of largerWebpFallback.atlases) {
      atlas.representations[0]!.imageFormat = 'png';
      atlas.representations[0]!.imageUrl = '/assets/runtime/facility-tile-atlas/r11/facility-tiles_1x.png';
    }
    expect(parseFacilityTileAtlasPackage(largerWebpFallback).atlases[0]!.representations[0]!.imageFormat).toBe('png');
    const mixedRevision = structuredClone(manifest());
    mixedRevision.packageRevision = 'facility-tile-atlas-r10';
    expect(() => parseFacilityTileAtlasPackage(mixedRevision)).toThrow(/packageRevision/i);
  });

  it('preserves accepted theme and material contracts', () => {
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    expect(runtimePackage.projection.materialRoles.exposedBase.paletteHex).toBe('#030405');
    expect(runtimePackage.atlasesByVisualKey.home.layoutStyle.rightWallWindowPairs).toEqual([BASE_WINDOW_PAIR]);
    expect(runtimePackage.atlasesByVisualKey['ocean-facility'].layoutStyle.rightWallWindowPairs).toEqual(OCEAN_WINDOW_PAIRS);
    expect(runtimePackage.atlasesByVisualKey['space-facility'].layoutStyle.rightWallWindowPairs).toEqual(SPACE_WINDOW_PAIRS);
    const brightBase = structuredClone(manifest());
    brightBase.projection.materialRoles.exposedBase.paletteHex = '#355261';
    expect(() => parseFacilityTileAtlasPackage(brightBase)).toThrow(/exposed base.*palette/i);
    const leakedHomeAccent = structuredClone(manifest());
    leakedHomeAccent.atlases[0]!.layoutStyle.rearWallXFrames = ['rear-wall-x', 'rear-wall-x-accent'];
    expect(() => parseFacilityTileAtlasPackage(leakedHomeAccent)).toThrow(/home.*beige|complete.*home/i);
  });

  it('rejects a home wall height that is not taller than the standing character contract', () => {
    const shortWall = structuredClone(manifest());
    shortWall.projection.visualMetrics.homeWallHeightWorld = 1.62;
    shortWall.projection.visualMetrics.homeWallToCharacterRatio = 1.62 / shortWall.projection.visualMetrics.characterStandingHeightWorld;
    shortWall.projection.visualMetrics.homeWallProjectedVerticalRise1x = 63.49;
    expect(() => parseFacilityTileAtlasPackage(shortWall)).toThrow(/wall world height|wall-to-character/i);
  });

  it('types every manifest frame as an explicit trimmed record', () => {
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    const frame: FacilityTileAtlasFrame = runtimePackage.atlasesByVisualKey.home.representations[0].frames['floor-a'];
    expect(frame).toMatchObject({ frameName: 'home/floor-a', trimmed: true, sourceSize: [160, 160] });
  });
});
