import { describe, expect, it } from 'vitest';
import type { ParsedBridgeBayRuntimePackage } from '../game/assets/BridgeBayRuntimePackage';
import {
  FACILITY_TILE_FRAME_NAMES,
  FACILITY_TILE_FRONT_FRAME_NAMES,
  FACILITY_TILE_REAR_FRAME_NAMES,
  type FacilityTileAtlasPackage,
} from '../game/assets/FacilityTileAtlasPackage';
import type { ParsedStandaloneRuntimePackages } from '../game/assets/StandaloneRuntimePackages';
import { createPersonalPcDeskPackageFromItemAtlas } from '../game/assets/PersonalPcDeskPackage';
import type { RuntimeImagePointer, RuntimeOrientationMetadata } from '../game/assets/RuntimeAssetContract';
import type { VisualProductionPackage, VisualProductionRepresentation } from '../game/assets/VisualProductionPackage';
import {
  parseRuntimeItemAtlasPackage,
  type RuntimeItemAtlasFrame,
  type RuntimeItemAtlasPackage,
} from '../game/assets/RuntimeItemAtlasPackage';
import {
  createCharacterCardPreview,
  createEquipmentCardPreview,
  createFacilityCardPreview,
  createRackCardPreview,
  createServerCardPreview,
  type UiAssetPreviewPackages,
} from './UiAssetPreviewPresentation';
import itemAtlasManifestRaw from '../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import researchSeatAppearancesRaw from '../../public/assets/runtime/character/appearance-pool/r03/character-appearance-pool-r03.research-seat-clips.json?raw';
import { parseCharacterAppearanceResearchSeatPackage } from '../game/assets/CharacterAppearanceResearchSeatPackage';
import characterThumbnailsRaw from '../../public/assets/runtime/character/appearance-pool/r03/character-thumbnails-r02.manifest.json?raw';
import { parseCharacterThumbnailPackage } from '../game/assets/CharacterThumbnailPackage';

const TEST_ITEM_ATLAS = createTestItemAtlas();

describe('UI asset preview presentation', () => {
  it('resolves facility, rack, and server visual keys into contained card previews at the selected resolution', () => {
    const runtimePackages = makeRuntimePackages();
    const bounds = { x: 10, y: 20, width: 72, height: 54 };
    const backgroundGradient = {
      topLeft: 0x244b55,
      topRight: 0x3f6f4c,
      bottomLeft: 0x6d4732,
      bottomRight: 0x9a6137,
    } as const;

    expect(createFacilityCardPreview(runtimePackages, {
      visualKey: 'home',
      selectorIcon: 'home-office',
      backgroundGradient,
    }, '2x', bounds)).toMatchObject({
      x: 46,
      y: 47,
      scale: 0.16875,
      displayWidth: 54,
      displayHeight: 54,
      facilityTheme: {
        gradient: backgroundGradient,
        icon: {
          id: 'home-office',
          centerX: 25,
          centerY: 35,
          size: 16,
          backdropRadius: 12,
        },
      },
      layers: [
        { textureKey: 'facility-atlas-home-2x', frame: 'home/floor-a' },
        { textureKey: 'facility-atlas-home-2x', frame: 'home/rear-corner' },
      ],
    });
    const rackPreview = createRackCardPreview(runtimePackages, 'basic-rack', '1x', bounds);
    expect(rackPreview?.layers.map((layer) => layer.textureKey)).toEqual([
      'item-atlas-1x',
      'item-atlas-1x',
    ]);
    expect(rackPreview?.layers.map((layer) => layer.frame)).toEqual([
      'rack-basic-o000-1x',
      'rack-basic-foreground-o000-1x',
    ]);
    expect(rackPreview).not.toHaveProperty('facilityTheme');
    expect(createServerCardPreview(runtimePackages, 'basic-server', '1x', bounds)?.layers[0]).toEqual({
      textureKey: 'item-atlas-1x', frame: 'server-basic-1x',
    });
  });

  it('resolves bridge empty-seat layers and standalone furniture or compact racks before production assets', () => {
    const runtimePackages = makeRuntimePackages();
    const bounds = { x: 0, y: 0, width: 64, height: 56 };

    expect(createEquipmentCardPreview(runtimePackages, 'research-seat', '1x', bounds, 'research-seat-empty')).toMatchObject({
      x: 32,
      y: 28,
      scale: 0.25,
      displayWidth: 64,
      displayHeight: 51.25,
      layers: [
        { textureKey: 'item-atlas-1x', frame: 'bridge::static::o000::1x' },
        { textureKey: 'item-atlas-1x', frame: 'bridge::chair-in::o000::1x' },
      ],
    });
    expect(createEquipmentCardPreview(runtimePackages, 'personal-pc-desk', '2x', bounds)).toMatchObject({
      layers: [
        { textureKey: 'item-atlas-2x', frame: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::static::2x' },
        { textureKey: 'item-atlas-2x', frame: 'llm.visual::equipment/personal-pc-desk::personal-pc-desk-r02::o000::chair-in::2x' },
      ],
    });
    expect(createEquipmentCardPreview(runtimePackages, 'sofa', '2x', bounds)?.layers[0]).toEqual({
      textureKey: 'item-atlas-2x', frame: 'standalone::sofa::o000::2x',
    });
    expect(createRackCardPreview(runtimePackages, 'compact-rack', '1x', bounds)?.layers.map((layer) => layer.textureKey)).toEqual([
      'item-atlas-1x',
      'item-atlas-1x',
    ]);
    expect(createEquipmentCardPreview(runtimePackages, 'basic-rack', '1x', bounds)?.layers[0]).toEqual({
      textureKey: 'item-atlas-1x', frame: 'rack-basic-o000-1x',
    });
    expect(createEquipmentCardPreview(runtimePackages, 'basic-server', '1x', bounds)?.layers[0]).toEqual({
      textureKey: 'item-atlas-1x', frame: 'server-basic-1x',
    });
  });

  it('safely omits previews when the matching runtime package is unavailable', () => {
    const emptyPackages: UiAssetPreviewPackages = { facilityTiles: null, visualProduction: null, researchSeat: null, standalone: null, personalPcDesk: null, itemAtlas: null };
    expect(createRackCardPreview(emptyPackages, 'compact-rack', '1x', { x: 0, y: 0, width: 64, height: 56 })).toBeNull();
    expect(createFacilityCardPreview(emptyPackages, {
      visualKey: 'home',
      selectorIcon: 'home-office',
      backgroundGradient: { topLeft: 0, topRight: 0, bottomLeft: 0, bottomRight: 0 },
    }, '1x', { x: 0, y: 0, width: 64, height: 56 })).toBeNull();
    expect(createEquipmentCardPreview(emptyPackages, 'research-seat', '1x', { x: 0, y: 0, width: 64, height: 56 }, 'research-seat-empty')).toBeNull();
  });

  it('does not fall back to the removed staff-c sheet when an appearance thumbnail is unavailable', () => {
    const runtimePackages = makeRuntimePackages();
    const bounds = { x: 8, y: 6, width: 64, height: 72 };
    const candidate = createCharacterCardPreview(runtimePackages, '1x', 'candidate', 'candidate-a', bounds);
    const candidateAgain = createCharacterCardPreview(runtimePackages, '1x', 'candidate', 'candidate-a', bounds);
    const assigned = createCharacterCardPreview(runtimePackages, '1x', 'researcher-assigned', 'researcher-a', bounds);
    const unassigned = createCharacterCardPreview(runtimePackages, '1x', 'researcher-unassigned', 'researcher-a', bounds);

    expect(candidate).toBeNull();
    expect(candidateAgain).toBeNull();
    expect(assigned).toBeNull();
    expect(unassigned).toBeNull();
  });

  it('uses the generated profile thumbnail for named candidate and researcher cards', () => {
    const runtimePackages = {
      ...makeRuntimePackages(),
      researchSeatAppearances: parseCharacterAppearanceResearchSeatPackage(JSON.parse(researchSeatAppearancesRaw) as unknown),
      characterThumbnails: parseCharacterThumbnailPackage(JSON.parse(characterThumbnailsRaw) as unknown),
    };
    const candidate = createCharacterCardPreview(runtimePackages, '1x', 'candidate', 'researcher-seo-yuna', { x: 0, y: 0, width: 70, height: 72 });
    const assigned = createCharacterCardPreview(runtimePackages, '2x', 'researcher-assigned', 'researcher-seo-yuna', { x: 0, y: 0, width: 70, height: 72 });

    expect(candidate).toMatchObject({
      layers: [{
        textureKey: 'llm.character-thumbnail::character-thumbnail-atlas-r02',
        frame: 'profile/researcher-seo-yuna',
      }],
      displayWidth: 70,
      displayHeight: 70,
    });
    expect(assigned).toEqual(candidate);
    expect(candidate?.state).toBeUndefined();
    expect(candidate?.direction).toBeUndefined();
  });
});

function makeRuntimePackages(): UiAssetPreviewPackages {
  return {
    facilityTiles: makeFacilityTilePackage(),
    visualProduction: makePackage(),
    researchSeat: makeResearchSeatPackage(),
    standalone: makeStandalonePackages(),
    personalPcDesk: createPersonalPcDeskPackageFromItemAtlas(TEST_ITEM_ATLAS),
    itemAtlas: TEST_ITEM_ATLAS,
  };
}

function createTestItemAtlas(): RuntimeItemAtlasPackage {
  const parsed = parseRuntimeItemAtlasPackage(JSON.parse(itemAtlasManifestRaw) as unknown);
  const resolutionsById = Object.fromEntries((['1x', '2x'] as const).map((resolution) => {
    const source = parsed.resolutionsById[resolution];
    const framesBySourceTextureKey = new Proxy(source.framesBySourceTextureKey, {
      get(target, property) {
        if (typeof property !== 'string') return Reflect.get(target, property);
        const existing = target[property];
        if (existing !== undefined) {
          return { ...existing, textureKey: `item-atlas-${resolution}`, frameName: property };
        }
        return {
          family: 'visual-production',
          sourceId: 'test',
          sourcePackageRevision: 'test',
          sourceManifestSha256: '0'.repeat(64),
          sourceTextureKey: property,
          sourceSha256: '0'.repeat(64),
          sourceRgbaSha256: '0'.repeat(64),
          trimmedRgbaSha256: '0'.repeat(64),
          frameName: property,
          pageIndex: 0,
          textureKey: `item-atlas-${resolution}`,
          sourceSize: resolution === '1x' ? [256, 205] : [512, 410],
          trimmed: true,
          spriteSourceSize: { x: 0, y: 0, width: 1, height: 1 },
          frame: { x: 0, y: 0, width: 1, height: 1 },
        } satisfies RuntimeItemAtlasFrame;
      },
    });
    return [resolution, { ...source, framesBySourceTextureKey }];
  }));
  return { ...parsed, resolutionsById } as RuntimeItemAtlasPackage;
}

function makeFacilityTilePackage(): FacilityTileAtlasPackage {
  const frames = Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName, index) => [frameName, {
    frameName: `home/${frameName}`,
    frame: { x: (index % 4) * 80, y: Math.floor(index / 4) * 80, width: 64, height: 64 },
    trimmed: true,
    spriteSourceSize: { x: 48, y: 48, width: 64, height: 64 },
    sourceSize: [160, 160],
  }])) as unknown as FacilityTileAtlasPackage['atlases'][number]['representations'][number]['frames'];
  const frames2x = Object.fromEntries(FACILITY_TILE_FRAME_NAMES.map((frameName, index) => [frameName, {
    frameName: `home/${frameName}`,
    frame: { x: (index % 4) * 160, y: Math.floor(index / 4) * 160, width: 128, height: 128 },
    trimmed: true,
    spriteSourceSize: { x: 96, y: 96, width: 128, height: 128 },
    sourceSize: [320, 320],
  }])) as unknown as FacilityTileAtlasPackage['atlases'][number]['representations'][number]['frames'];
  const asset = {
    visualKey: 'home' as const,
    stableAssetId: 'facility-atlas/home' as const,
    layoutStyle: {
      variantSeed: 'home',
      floorFrames: ['floor-cable'] as const,
      fixedFixtureFloorFrames: {
        founderWorkstation: 'floor-b' as const,
        serverRack: 'floor-a' as const,
      },
      rearWallXFrames: ['rear-wall-x', 'rear-wall-x-accent', 'rear-wall-x-terracotta'] as const,
      rearWallYFrames: ['rear-wall-y', 'rear-wall-y-accent', 'rear-wall-y-terracotta'] as const,
      rearCornerFrame: 'rear-corner' as const,
      rightWallWindowPairs: [['rear-window-y-left', 'rear-window-y-right']] as const,
    },
    representations: [
      { resolution: '1x' as const, pixelScale: 1 as const, textureKey: 'facility-atlas-home-1x', imageUrl: '/home-1x.png', atlasUrl: '/home-1x.atlas.json', imageSha256: '1'.repeat(64), atlasSha256: '2'.repeat(64), dimensions: [640, 640] as const, paddingPixels: 2 as const, frames },
      { resolution: '2x' as const, pixelScale: 2 as const, textureKey: 'facility-atlas-home-2x', imageUrl: '/home-2x.png', atlasUrl: '/home-2x.atlas.json', imageSha256: '3'.repeat(64), atlasSha256: '4'.repeat(64), dimensions: [1280, 1280] as const, paddingPixels: 4 as const, frames: frames2x },
    ] as const,
  };
  return {
    schemaVersion: '1.1.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r11',
    status: 'runtime-optimized',
    authoritySha256: '5'.repeat(64),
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
      origin1x: [80, 115.27],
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
        rear: { strategy: 'under-floor-composite', frames: FACILITY_TILE_REAR_FRAME_NAMES },
        front: { strategy: 'alpha-disjoint-world-depth', frames: FACILITY_TILE_FRONT_FRAME_NAMES },
      },
    },
    atlases: [asset],
    atlasesByVisualKey: { home: asset },
  } as unknown as FacilityTileAtlasPackage;
}

function makePackage(): VisualProductionPackage {
  const facility = {
    visualKey: 'home',
    stableAssetId: 'facility/home-shell',
    footprint: [6, 5] as const,
    origin1x: [320, 150] as const,
    representations: representations('facility-home', [640, 400]),
  };
  const rack = {
    visualKey: 'basic-rack',
    stableAssetId: 'equipment/basic-rack',
    footprint: [2, 1] as const,
    rotationPolicy: 'furniture-orientations' as const,
    orientations: (['o000', 'o090'] as const).map((orientation) => ({
      orientation,
      origin1x: [128, 128] as const,
      hitPolygon1x: [[88, 150], [128, 45], [168, 150]] as const,
      depthAnchor1x: [128, 144] as const,
      visibleBoundsPixels1x: { x: 88, y: 45, width: 81, height: 106 },
      shadow: { enabled: true, centerPixels1x: [128, 148] as const, radiusPixels1x: [32, 6] as const, softRadiusPixels1x: 3, alpha: 0.19, color: '#0B1722' as const, ringCount: 8 as const, bakedIntoBody: false as const },
      representations: representations(`rack-basic-${orientation}`, [256, 205]),
      mountBays1x: [{ bayIndex: 0, x: -20, y: -60, width: 40, height: 72 }],
      foregroundRepresentations: representations(`rack-basic-foreground-${orientation}`, [256, 205]),
    })),
  };
  const server = {
    visualKey: 'basic-server',
    stableAssetId: 'server/basic-server',
    representations: representations('server-basic', [128, 64]),
    rackFaceplateProfiles: (['o000', 'o090'] as const).map((orientation) => ({
      rackVisualKey: 'basic-rack' as const,
      mountProfileId: 'basic-rack::bay-0::12u',
      authoredRequiredU: 4,
      referenceBayCapacityU: 12,
      referenceBayIndex: 0,
      orientation,
      referenceOccupiedBounds1x: { x: -20, y: -12, width: 40, height: 24 },
      imageOffsetFromOccupiedBounds1x: [-2, -2] as const,
      representations: representations(`server-basic-rack-${orientation}`, [48, 32]),
    })),
  };
  const animations = [
    { direction: 'front' as const, state: 'idle' as const, frames: [0, 1, 2, 3], fps: 4 as const, repeat: -1 as const },
    { direction: 'right' as const, state: 'work' as const, frames: [16, 17, 18, 19, 20, 21, 22, 23], fps: 8 as const, repeat: -1 as const },
  ];
  return {
    schemaVersion: '1.1.0',
    packageRevision: 'visual-production-r01',
    status: 'first-pass-integrated',
    authoritySha256: '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928',
    projection: { tileBasis1x: [64, 32], sourceBasis1x: [[32, -16], [-32, -16]], runtimeBasis1x: [[32, 16], [-32, 16]], characterStandingHeight1x: 80, bodyShadowBaked: false },
    facilityShellsByVisualKey: { home: facility },
    placeablesByVisualKey: { 'basic-rack': rack },
    serverAssetsByVisualKey: { 'basic-server': server },
    character: {
      stableAssetId: 'character/staff-c',
      framePixels1x: [128, 128],
      columns: 12,
      rows: 8,
      standingHeight1x: 80,
      representations: representations('character', [1536, 1024]),
      animations,
    },
  };
}

function representations(prefix: string, dimensions1x: readonly [number, number]): readonly VisualProductionRepresentation[] {
  return [
    { resolution: '1x', pixelScale: 1, textureKey: `${prefix}-1x`, publicUrl: `/assets/${prefix}-1x.png`, sha256: 'A'.repeat(64), dimensions: dimensions1x },
    { resolution: '2x', pixelScale: 2, textureKey: `${prefix}-2x`, publicUrl: `/assets/${prefix}-2x.png`, sha256: 'B'.repeat(64), dimensions: [dimensions1x[0] * 2, dimensions1x[1] * 2] },
  ];
}

function makeResearchSeatPackage(): ParsedBridgeBayRuntimePackage {
  const component = (name: 'static' | 'chair-in') => ({
    manifest: { representations: runtimeRepresentations(`bridge::${name}`, [256, 205]) },
    metadataByOrientation: { o000: runtimeMetadata([256, 205]), o090: runtimeMetadata([256, 205], 'o090') },
  });
  const staticComponent = component('static');
  const chairIn = component('chair-in');
  return {
    components: { static: staticComponent, chairIn },
    componentsByName: { static: staticComponent, 'chair-in': chairIn },
  } as unknown as ParsedBridgeBayRuntimePackage;
}

function makeStandalonePackages(): ParsedStandaloneRuntimePackages {
  const make = (visualKey: string) => ({
    visualKey,
    rotationPolicy: 'furniture-orientations' as const,
    manifest: visualKey === 'compact-rack'
      ? {
          representations: layeredRuntimeRepresentations('body'),
          foregroundRepresentations: layeredRuntimeRepresentations('foreground-frame'),
        }
      : { representations: runtimeRepresentations(`standalone::${visualKey}`, [192, 160]), foregroundRepresentations: [] },
    metadataByOrientation: { o000: runtimeMetadata([192, 160]), o090: runtimeMetadata([192, 160], 'o090') },
  });
  return {
    byVisualKey: {
      sofa: make('sofa'),
      'coffee-machine': make('coffee-machine'),
      'compact-rack': make('compact-rack'),
    },
  } as unknown as ParsedStandaloneRuntimePackages;
}

function layeredRuntimeRepresentations(layer: 'body' | 'foreground-frame'): readonly RuntimeImagePointer[] {
  return (['o000', 'o090'] as const).flatMap((orientation) => (['1x', '2x'] as const).map((resolution) => {
    const pixelScale = resolution === '1x' ? 1 : 2;
    return {
      resolution,
      pixel_scale: pixelScale as 1 | 2,
      texture_key: `standalone::compact-rack::${orientation}::${layer}::${resolution}`,
      public_url: `/${orientation}-${layer}-${resolution}.png`,
      sha256: 'C'.repeat(64),
      dimensions: [192 * pixelScale, 160 * pixelScale] as const,
    };
  }));
}

function runtimeRepresentations(prefix: string, dimensions1x: readonly [number, number]): readonly RuntimeImagePointer[] {
  return [
    { resolution: '1x', pixel_scale: 1, texture_key: `${prefix}::o000::1x`, public_url: '/1x.png', sha256: 'C'.repeat(64), dimensions: dimensions1x },
    { resolution: '2x', pixel_scale: 2, texture_key: `${prefix}::o000::2x`, public_url: '/2x.png', sha256: 'D'.repeat(64), dimensions: [dimensions1x[0] * 2, dimensions1x[1] * 2] },
    { resolution: '1x', pixel_scale: 1, texture_key: `${prefix}::o090::1x`, public_url: '/o090-1x.png', sha256: 'E'.repeat(64), dimensions: dimensions1x },
    { resolution: '2x', pixel_scale: 2, texture_key: `${prefix}::o090::2x`, public_url: '/o090-2x.png', sha256: 'F'.repeat(64), dimensions: [dimensions1x[0] * 2, dimensions1x[1] * 2] },
  ];
}

function runtimeMetadata(canvasPixels1x: readonly [number, number], orientation: 'o000' | 'o090' = 'o000'): RuntimeOrientationMetadata {
  return {
    stableAssetId: 'fixture/asset',
    packageRevision: 'fixture-r01',
    candidateKey: 'fixture.asset',
    orientation,
    logicalFootprint: [1, 1],
    canvasPixels1x,
    pixelAuthoritativeOrigin1x: [canvasPixels1x[0] / 2, canvasPixels1x[1] / 2],
    runtimeFootprintPolygon1x: [[0, 0], [1, 0], [1, 1]],
    visibleBoundsPixels1x: { x: 0, y: 0, width: canvasPixels1x[0], height: canvasPixels1x[1] },
    hitPolygonPixels1x: [[0, 0], [1, 0], [1, 1]],
    depthAnchorPixels1x: [1, 1],
    occlusion: { strategy: 'single-anchor', anchors: [{ id: 'fixture', pixels1x: [1, 1] }] },
    shadow: { enabled: false, centerPixels1x: [0, 0], radiusPixels1x: [0, 0], softRadiusPixels1x: 0, alpha: 0, color: 0, ringCount: 1 },
  };
}
