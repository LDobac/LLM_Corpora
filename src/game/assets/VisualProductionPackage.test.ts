import { describe, expect, it } from 'vitest';
import visualProductionSource from './VisualProductionPackage.ts?raw';
import {
  CHARACTER_ANIMATION_DIRECTIONS,
  CHARACTER_ANIMATION_STATES,
  REQUIRED_FACILITY_VISUAL_KEYS,
  REQUIRED_PLACEABLE_VISUAL_KEYS,
  REQUIRED_SERVER_VISUAL_KEYS,
  createVisualProductionPackageFromItemAtlas,
  parseVisualProductionPackage,
  resolvePlaceableProjection,
  resolvePlaceableRackForegroundProjection,
  resolveServerAssetProjection,
  resolveServerRackFaceplateProjection,
  type CharacterAnimationManifestEntry,
  type VisualProductionRepresentation,
  type VisualProductionManifest,
} from './VisualProductionPackage';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

const AUTHORITY_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';

describe('visual production package', () => {
  it('parses the self-contained item-atlas semantic authority without legacy images', () => {
    const parsed = createVisualProductionPackageFromItemAtlas(
      parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown),
    );
    expect(parsed.facilityShellsByVisualKey).toEqual({});
    expect(parsed.character.animations).toEqual([]);
    expect(Object.values(parsed.placeablesByVisualKey).flatMap(({ orientations }) => (
      orientations.flatMap(({ representations, foregroundRepresentations }) => [
        ...representations,
        ...(foregroundRepresentations ?? []),
      ])
    ))).toHaveLength(24);
    expect(Object.values(parsed.serverAssetsByVisualKey).flatMap((asset) => [
      ...asset.representations,
      ...asset.rackFaceplateProfiles.flatMap((profile) => profile.representations),
    ])).toHaveLength(134);
  });

  it('strictly accepts the complete first-pass facility, placeable, server, and animated-character contract', () => {
    const parsed = parseVisualProductionPackage(makeManifest());

    expect(Object.keys(parsed.facilityShellsByVisualKey)).toEqual(REQUIRED_FACILITY_VISUAL_KEYS);
    expect(Object.keys(parsed.placeablesByVisualKey)).toEqual(REQUIRED_PLACEABLE_VISUAL_KEYS);
    expect(Object.keys(parsed.serverAssetsByVisualKey)).toEqual(REQUIRED_SERVER_VISUAL_KEYS);
    expect(parsed.character.animations).toHaveLength(16);
    expect(parsed.character.animations.flatMap((animation) => animation.frames)).toHaveLength(96);
    expect(parsed.character.framePixels1x).toEqual([128, 128]);
    expect(parsed.placeablesByVisualKey['basic-rack']?.orientations.map((entry) => entry.orientation)).toEqual(['o000', 'o090']);
    expect(parsed.placeablesByVisualKey['basic-rack']?.orientations.every((entry) => entry.mountBays1x?.length === 1)).toBe(true);
    expect(parsed.placeablesByVisualKey['high-density-rack']?.orientations.every((entry) => entry.mountBays1x?.length === 2)).toBe(true);
    expect(parsed.placeablesByVisualKey['personal-pc-station']?.orientations[0]).not.toHaveProperty('mountBays1x');
    expect(Object.values(parsed.serverAssetsByVisualKey).flatMap((asset) => asset.rackFaceplateProfiles)).toHaveLength(58);
    expect(resolvePlaceableProjection(parsed, 'basic-rack', 'o090', '1x').orientation.orientation).toBe('o090');
    expect(resolvePlaceableRackForegroundProjection(parsed, 'basic-rack', 'o090', '2x')).toMatchObject({
      orientation: 'o090',
      displayScale: 0.5,
    });
    expect(resolveServerRackFaceplateProjection(parsed, {
      serverVisualKey: 'compute-server-v3',
      rackVisualKey: 'high-density-rack',
      orientation: 'o090',
      requiredU: 24,
      installationBayCapacityU: 30,
      resolution: '2x',
    })).toMatchObject({
      profile: {
        rackVisualKey: 'high-density-rack',
        mountProfileId: 'high-density-rack::bay-0::30u',
        authoredRequiredU: 24,
        referenceBayCapacityU: 30,
        referenceBayIndex: 0,
        orientation: 'o090',
      },
      displayScale: 0.5,
    });
    expect(resolvePlaceableProjection(parsed, 'personal-pc-station', 'o090', '1x').orientation.orientation).toBe('o000');
  });

  it('projects every selected visual through item-atlas frames without a direct-preload model', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const parsed = createVisualProductionPackageFromItemAtlas(itemAtlas);
    const projections = [
      ...Object.values(parsed.placeablesByVisualKey).flatMap((placeable) => (
        placeable.orientations.flatMap((orientation) => [
          resolvePlaceableProjection(parsed, placeable.visualKey, orientation.orientation, '1x', itemAtlas),
          resolvePlaceableRackForegroundProjection(parsed, placeable.visualKey, orientation.orientation, '1x', itemAtlas),
        ])
      )),
      ...Object.values(parsed.serverAssetsByVisualKey).flatMap((server) => [
        resolveServerAssetProjection(parsed, server.visualKey, '1x', itemAtlas),
        ...server.rackFaceplateProfiles
          .filter((profile) => profile.representations.some(({ resolution }) => resolution === '1x'))
          .map((profile) => resolveServerRackFaceplateProjection(parsed, {
            serverVisualKey: server.visualKey,
            rackVisualKey: profile.rackVisualKey,
            orientation: profile.orientation,
            requiredU: profile.authoredRequiredU,
            installationBayCapacityU: profile.referenceBayCapacityU,
            resolution: '1x',
          }, itemAtlas)),
      ]),
    ];

    expect(projections).toHaveLength(79);
    expect(projections.every((projection) => (
      projection.runtimeFrame !== undefined
      && projection.runtimeFrame.textureKey.startsWith('llm.runtime::item-atlas::')
      && !('url' in projection)
      && !('binaryKey' in projection)
    ))).toBe(true);
    expect(visualProductionSource).not.toContain('createVisualProductionPreloadPlan');
    expect(visualProductionSource).not.toContain('assertVisualProductionTextureDimensions');
    expect(visualProductionSource).not.toContain('VisualProductionPreloadPlan');
    expect(visualProductionSource).not.toContain('source-authority:');
  });

  it('rejects incomplete catalogs, duplicate runtime identities, and unknown schema fields', () => {
    const manifest = makeManifest();
    expect(() => parseVisualProductionPackage({ ...manifest, facilityShells: manifest.facilityShells.slice(1) })).toThrow(/facility.*home/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      serverAssets: manifest.serverAssets.map((asset, index) => index === 1
        ? { ...asset, representations: asset.representations.map((representation) => ({ ...representation, textureKey: manifest.serverAssets[0]!.representations[0]!.textureKey })) }
        : asset),
    })).toThrow(/texture.*collision/i);
    expect(() => parseVisualProductionPackage({ ...manifest, surprise: true })).toThrow(/unknown field/i);
  });

  it('fails closed on the predecessor schema and resolves only an exact rack-native server profile', () => {
    const manifest = makeManifest();
    const parsed = parseVisualProductionPackage(manifest);

    expect(() => parseVisualProductionPackage({ ...manifest, schemaVersion: '1.0.0' })).toThrow(/schemaVersion/i);
    expect(resolveServerRackFaceplateProjection(parsed, {
      serverVisualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      requiredU: 4,
      installationBayCapacityU: 6,
      resolution: '1x',
    })).toMatchObject({
      profile: {
        rackVisualKey: 'compact-rack',
        authoredRequiredU: 4,
        referenceBayCapacityU: 6,
        orientation: 'o000',
      },
      displayScale: 1,
    });
    expect(() => resolveServerRackFaceplateProjection(parsed, {
      serverVisualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      requiredU: 2,
      installationBayCapacityU: 6,
      resolution: '1x',
    })).toThrow(/requiredU|authored/i);
    expect(() => resolveServerRackFaceplateProjection(parsed, {
      serverVisualKey: 'basic-server',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      requiredU: 4,
      installationBayCapacityU: 12,
      resolution: '1x',
    })).toThrow(/capacity/i);
    expect(() => resolveServerRackFaceplateProjection(parsed, {
      serverVisualKey: 'compute-server-v3',
      rackVisualKey: 'compact-rack',
      orientation: 'o000',
      requiredU: 24,
      installationBayCapacityU: 6,
      resolution: '1x',
    })).toThrow(/profile/i);
  });

  it('rejects duplicate, malformed, and unknown rack-profile metadata', () => {
    const manifest = makeManifest();
    const firstServer = manifest.serverAssets[0]!;
    const firstProfile = firstServer.rackFaceplateProfiles[0]!;
    const replaceFirstServer = (rackFaceplateProfiles: typeof firstServer.rackFaceplateProfiles) => ({
      ...manifest,
      serverAssets: manifest.serverAssets.map((asset, index) => index === 0
        ? { ...asset, rackFaceplateProfiles }
        : asset),
    });

    expect(() => parseVisualProductionPackage(replaceFirstServer([
      ...firstServer.rackFaceplateProfiles,
      firstProfile,
    ]))).toThrow(/duplicate.*profile/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.slice(1)))).toThrow(/o000.*o090/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.slice(2)))).toThrow(/coverage.*missing.*compact-rack/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.map((profile, index) => index === 0
      ? { ...profile, mountProfileId: 'wrong' }
      : profile)))).toThrow(/mountProfileId/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.map((profile, index) => index === 0
      ? { ...profile, imageOffsetFromOccupiedBounds1x: [Number.NaN, 0] }
      : profile)))).toThrow(/imageOffset/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.map((profile, index) => index === 0
      ? { ...profile, referenceOccupiedBounds1x: { ...profile.referenceOccupiedBounds1x, width: 0 } }
      : profile)))).toThrow(/referenceOccupiedBounds.*positive/i);
    expect(() => parseVisualProductionPackage(replaceFirstServer(firstServer.rackFaceplateProfiles.map((profile, index) => index === 0
      ? { ...profile, surprise: true }
      : profile)))).toThrow(/unknown field/i);
  });

  it('rejects a changed production authority, projection, baked shadow, or mismatched 2x dimensions', () => {
    const manifest = makeManifest();
    expect(() => parseVisualProductionPackage({ ...manifest, authoritySha256: 'A'.repeat(64) })).toThrow(/authority/i);
    expect(() => parseVisualProductionPackage({ ...manifest, projection: { ...manifest.projection, tileBasis1x: [32, 16] } })).toThrow(/64x32/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      placeables: manifest.placeables.map((asset, index) => index === 0 ? {
        ...asset,
        orientations: asset.orientations.map((orientation, orientationIndex) => orientationIndex === 0
          ? { ...orientation, shadow: { ...orientation.shadow, bakedIntoBody: true } }
          : orientation),
      } : asset),
    })).toThrow(/baked/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      facilityShells: manifest.facilityShells.map((asset, index) => index === 0
        ? { ...asset, representations: asset.representations.map((representation) => representation.resolution === '2x' ? { ...representation, dimensions: [999, 999] } : representation) }
        : asset),
    })).toThrow(/double/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      placeables: manifest.placeables.map((asset, index) => index === 0
        ? {
            ...asset,
            orientations: asset.orientations.map((orientation, orientationIndex) => orientationIndex === 0
              ? { ...orientation, hitPolygon1x: [[999, 999], ...orientation.hitPolygon1x.slice(1)] }
              : orientation),
          }
        : asset),
    })).toThrow(/hitPolygon.*canvas/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      placeables: manifest.placeables.map((asset, index) => index === 0
        ? {
            ...asset,
            orientations: asset.orientations.map((orientation, orientationIndex) => orientationIndex === 0
              ? { ...orientation, shadow: { ...orientation.shadow, radiusPixels1x: [-1, 6] } }
              : orientation),
          }
        : asset),
    })).toThrow(/shadow.*radius/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      serverAssets: manifest.serverAssets.map((asset, index) => index === 0
        ? { ...asset, representations: asset.representations.map((representation) => ({ ...representation, dimensions: representation.resolution === '1x' ? [64, 32] : [128, 64] })) }
        : asset),
    })).toThrow(/server.*128x64/i);
  });

  it('requires exactly four directions and the approved frame rate/count for every character action', () => {
    const manifest = makeManifest();
    expect(() => parseVisualProductionPackage({
      ...manifest,
      character: { ...manifest.character, animations: manifest.character.animations.slice(1) },
    })).toThrow(/front.*idle/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      character: {
        ...manifest.character,
        animations: manifest.character.animations.map((animation, index) => index === 0 ? { ...animation, fps: 12 } : animation),
      },
    })).toThrow(/fps/i);
  });
});

function makeManifest(): VisualProductionManifest {
  return {
    schemaVersion: '1.1.0',
    recordType: 'visual-production-package',
    packageRevision: 'visual-production-r01',
    status: 'first-pass-integrated',
    authoritySha256: AUTHORITY_SHA256,
    projection: {
      tileBasis1x: [64, 32],
      sourceBasis1x: [[32, -16], [-32, -16]],
      runtimeBasis1x: [[32, 16], [-32, 16]],
      characterStandingHeight1x: 80,
      bodyShadowBaked: false,
    },
    facilityShells: REQUIRED_FACILITY_VISUAL_KEYS.map((visualKey, index) => ({
      visualKey,
      stableAssetId: `facility/${visualKey}-shell`,
      footprint: ([[6, 5], [10, 8], [14, 10], [16, 12], [20, 14], [24, 16]] as const)[index]!,
      origin1x: [320, 150],
      representations: representations(`facility/${visualKey}-shell`, [640, 400]),
    })),
    placeables: REQUIRED_PLACEABLE_VISUAL_KEYS.map((visualKey, index) => {
      const rotationPolicy = visualKey === 'personal-pc-station'
        ? 'fixed-o000' as const
        : 'furniture-orientations' as const;
      const orientationIds: readonly ('o000' | 'o090')[] = rotationPolicy === 'furniture-orientations'
        ? ['o000', 'o090']
        : ['o000'];
      const orientations = orientationIds.map((orientation) => ({
        orientation,
        origin1x: [128, 128] as const,
        hitPolygon1x: [[88, 150], [128, 45], [168, 150]] as const,
        depthAnchor1x: [128, 144] as const,
        visibleBoundsPixels1x: { x: 88, y: 45, width: 81, height: 106 },
        shadow: {
          enabled: true,
          centerPixels1x: [128, 148] as const,
          radiusPixels1x: [32, 6] as const,
          softRadiusPixels1x: 3,
          alpha: 0.19,
          color: '#0B1722' as const,
          ringCount: 8 as const,
          bakedIntoBody: false as const,
        },
        representations: representations(`equipment/${visualKey}`, [256, 205], orientation),
        ...(visualKey === 'personal-pc-station' ? {} : {
          mountBays1x: visualKey === 'high-density-rack'
            ? [
                { bayIndex: 0, x: -34, y: -74, width: 30, height: 78 },
                { bayIndex: 1, x: 4, y: -74, width: 30, height: 78 },
              ]
            : [{ bayIndex: 0, x: -30, y: -70, width: 60, height: 72 }],
          foregroundRepresentations: representations(
            `equipment/${visualKey}/foreground-frame`,
            [256, 205],
            orientation,
          ),
        }),
      }));
      return {
        visualKey,
        stableAssetId: `equipment/${visualKey}`,
        footprint: ([[2, 1], [2, 2], [2, 2], [2, 2]] as const)[index]!,
        rotationPolicy,
        orientations,
      };
    }),
    serverAssets: REQUIRED_SERVER_VISUAL_KEYS.map((visualKey) => {
      const authoredRequiredU = SERVER_REQUIRED_U[visualKey];
      return {
        visualKey,
        stableAssetId: `server/${visualKey}`,
        representations: representations(`server/${visualKey}`, [128, 64]),
        rackFaceplateProfiles: (Object.entries(RACK_PROFILE_CAPACITY_U) as readonly [keyof typeof RACK_PROFILE_CAPACITY_U, number][])
          .filter(([, capacityU]) => authoredRequiredU <= capacityU)
          .flatMap(([rackVisualKey, referenceBayCapacityU]) => (['o000', 'o090'] as const).map((orientation) => ({
            rackVisualKey,
            mountProfileId: `${rackVisualKey}::bay-0::${referenceBayCapacityU}u`,
            authoredRequiredU,
            referenceBayCapacityU,
            referenceBayIndex: 0,
            orientation,
            referenceOccupiedBounds1x: {
              x: -30,
              y: -70 + 72 - (authoredRequiredU / referenceBayCapacityU) * 72,
              width: 60,
              height: (authoredRequiredU / referenceBayCapacityU) * 72,
            },
            imageOffsetFromOccupiedBounds1x: [-2, -3] as const,
            representations: representations(
              `server/${visualKey}/rack-faceplate-profile/${rackVisualKey}`,
              [48, 32],
              orientation,
            ),
          }))),
      };
    }),
    character: {
      stableAssetId: 'character/staff-c',
      framePixels1x: [128, 128],
      columns: 12,
      rows: 8,
      standingHeight1x: 80,
      representations: representations('character/staff-c', [1536, 1024]),
      animations: makeAnimations(),
    },
  };
}

const SERVER_REQUIRED_U: Readonly<Record<typeof REQUIRED_SERVER_VISUAL_KEYS[number], number>> = {
  'efficient-server': 2,
  'basic-server': 4,
  'compute-server': 6,
  'efficient-server-v2': 4,
  'efficient-server-v3': 8,
  'balanced-server-v2': 8,
  'balanced-server-v3': 16,
  'compute-server-v2': 12,
  'compute-server-v3': 24,
};

const RACK_PROFILE_CAPACITY_U = {
  'compact-rack': 6,
  'basic-rack': 12,
  'expansion-rack': 36,
  'high-density-rack': 30,
} as const;

function representations(
  stableAssetId: string,
  dimensions1x: readonly [number, number],
  orientation?: 'o000' | 'o090',
): readonly VisualProductionRepresentation[] {
  return (['1x', '2x'] as const).map((resolution) => {
    const pixelScale = resolution === '1x' ? 1 : 2;
    const orientationSegment = orientation === undefined ? '' : `${orientation}::`;
    const orientationFileSegment = orientation === undefined ? '' : `_${orientation}`;
    return {
      resolution,
      pixelScale: pixelScale as 1 | 2,
      textureKey: `llm.visual::${stableAssetId}::visual-production-r01::${orientationSegment}${resolution}`,
      publicUrl: `/assets/runtime/visual-production/r01/${stableAssetId.replaceAll('/', '_')}${orientationFileSegment}_${resolution}.png`,
      sha256: (resolution === '1x' ? 'A' : 'B').repeat(64),
      dimensions: [dimensions1x[0] * pixelScale, dimensions1x[1] * pixelScale] as const,
    };
  });
}

function makeAnimations(): readonly CharacterAnimationManifestEntry[] {
  let nextFrame = 0;
  return CHARACTER_ANIMATION_DIRECTIONS.flatMap((direction) => CHARACTER_ANIMATION_STATES.map((state) => {
    const frameCount = state === 'idle' || state === 'sit-idle' ? 4 : 8;
    const frames = Array.from({ length: frameCount }, () => nextFrame++);
    return { direction, state, frames, fps: frameCount === 4 ? 4 : 8, repeat: -1 };
  }));
}
