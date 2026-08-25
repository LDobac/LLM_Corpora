import { describe, expect, it } from 'vitest';
import {
  CHARACTER_ANIMATION_DIRECTIONS,
  CHARACTER_ANIMATION_STATES,
  REQUIRED_FACILITY_VISUAL_KEYS,
  REQUIRED_PLACEABLE_VISUAL_KEYS,
  REQUIRED_SERVER_VISUAL_KEYS,
  VISUAL_PRODUCTION_MANIFEST_SHA256,
  assertVisualProductionTextureDimensions,
  createVisualProductionPreloadPlan,
  parseVisualProductionPackage,
  resolvePlaceableProjection,
  resolvePlaceableRackForegroundProjection,
  resolveServerRackFaceplateProjection,
  type CharacterAnimationManifestEntry,
  type VisualProductionRepresentation,
  type VisualProductionManifest,
} from './VisualProductionPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';
import productionManifestRaw from '../../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json?raw';
import productionValidationRaw from '../../../public/assets/runtime/visual-production/r01/visual-production-r01.technical-validation.json?raw';

const AUTHORITY_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';

describe('visual production package', () => {
  it('parses the generated runtime manifest and pins its deployed bytes', async () => {
    await expect(assertTextSha256(
      productionManifestRaw,
      VISUAL_PRODUCTION_MANIFEST_SHA256,
      'visual-production-r01 manifest',
    )).resolves.toBeUndefined();
    const parsed = parseVisualProductionPackage(JSON.parse(productionManifestRaw) as unknown);
    expect(createVisualProductionPreloadPlan(parsed, '1x').images).toHaveLength(79);
    expect(createVisualProductionPreloadPlan(parsed, '2x').spriteSheets[0]?.endFrame).toBe(95);
  });

  it('pins the generated camera-space rack-front readability gate', () => {
    const validation = JSON.parse(productionValidationRaw) as {
      checks: { rackFrontFacesUnobstructed?: boolean };
      rackFrontReadability?: Record<string, Record<'o000' | 'o090', {
          projectionMethod: string;
          frontFaceCount: number;
          auxiliaryCount: number;
          blockingAuxiliaryNames: string[];
          frontFacesUnobstructed: boolean;
        }>>;
    };

    expect(validation.checks.rackFrontFacesUnobstructed).toBe(true);
    expect(Object.keys(validation.rackFrontReadability ?? {})).toEqual([
      'expansion-rack',
      'high-density-rack',
    ]);
    for (const byOrientation of Object.values(validation.rackFrontReadability ?? {})) {
      expect(Object.keys(byOrientation)).toEqual(['o000', 'o090']);
      for (const record of Object.values(byOrientation)) {
        expect(record.projectionMethod).toBe('evaluated-world-bounds-through-common-camera');
        expect(record.frontFaceCount).toBeGreaterThan(0);
        expect(record.auxiliaryCount).toBeGreaterThan(0);
        expect(record.blockingAuxiliaryNames).toEqual([]);
        expect(record.frontFacesUnobstructed).toBe(true);
      }
    }
  });

  it('pins deterministic assembly for the generated shared character mesh', () => {
    const validation = JSON.parse(productionValidationRaw) as {
      character?: { assemblyMethod?: string };
    };

    expect(validation.character?.assemblyMethod).toBe(
      'deterministic-quantized-topology-concatenation-v2',
    );
  });

  it('pins staged PNG writes for repeatable Windows regeneration', () => {
    const validation = JSON.parse(productionValidationRaw) as {
      source?: { pngWriteMethod?: string };
    };

    expect(validation.source?.pngWriteMethod).toBe(
      'temporary-render-and-staged-replace-v1',
    );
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

  it('creates one collision-free representation per asset for the selected 1x or 2x tier', () => {
    const parsed = parseVisualProductionPackage(makeManifest());
    const oneX = createVisualProductionPreloadPlan(parsed, '1x');
    const twoX = createVisualProductionPreloadPlan(parsed, '2x');

    expect(oneX.images).toHaveLength(79);
    expect(oneX.spriteSheets).toHaveLength(1);
    expect(twoX.images).toHaveLength(79);
    expect(twoX.spriteSheets).toHaveLength(1);
    expect(oneX.images.every((asset) => asset.displayScale === 1)).toBe(true);
    expect(twoX.images.every((asset) => asset.displayScale === 0.5)).toBe(true);
    expect(twoX.spriteSheets[0]).toMatchObject({ frameWidth: 256, frameHeight: 256, endFrame: 95, displayScale: 0.5 });
    expect(new Set([...oneX.images, ...oneX.spriteSheets].map((asset) => asset.key)).size).toBe(80);
    expect(oneX.images.every((asset) => !asset.key.includes('/facility/') && !asset.key.includes('-shell'))).toBe(true);
    expect(oneX.images.some((asset) => asset.key.includes('/personal-pc-station::'))).toBe(false);
    expect([...oneX.images, ...oneX.spriteSheets].some((asset) => asset.url.includes('master'))).toBe(false);
  });

  it('fails closed when a loaded runtime texture is missing or has different dimensions', () => {
    const plan = createVisualProductionPreloadPlan(parseVisualProductionPackage(makeManifest()), '1x');
    const dimensions = new Map([...plan.images, ...plan.spriteSheets].map((asset) => [asset.key, asset.dimensions]));

    expect(() => assertVisualProductionTextureDimensions(plan, (key) => dimensions.get(key))).not.toThrow();
    const first = plan.images[0]!;
    expect(() => assertVisualProductionTextureDimensions(plan, (key) => key === first.key ? undefined : dimensions.get(key))).toThrow(/missing.*texture/i);
    expect(() => assertVisualProductionTextureDimensions(plan, (key) => key === first.key ? [1, 1] : dimensions.get(key))).toThrow(/dimensions/i);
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
