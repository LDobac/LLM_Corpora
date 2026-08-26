import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  createVisualProductionPreloadPlan,
  parseVisualProductionPackage,
} from '../../src/game/assets/VisualProductionPackage';

const manifestPath = fileURLToPath(new URL(
  '../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json',
  import.meta.url,
));
const validationPath = fileURLToPath(new URL(
  '../../public/assets/runtime/visual-production/r01/visual-production-r01.technical-validation.json',
  import.meta.url,
));

const serverRequiredU = {
  'efficient-server': 2,
  'basic-server': 4,
  'compute-server': 6,
  'efficient-server-v2': 4,
  'efficient-server-v3': 8,
  'balanced-server-v2': 8,
  'balanced-server-v3': 16,
  'compute-server-v2': 12,
  'compute-server-v3': 24,
} as const;

const rackCapacityU = {
  'compact-rack': 6,
  'basic-rack': 12,
  'expansion-rack': 36,
  'high-density-rack': 30,
} as const;

describe('generated visual-production manifest', () => {
  it('satisfies the strict runtime parser and produces complete preload plans', () => {
    const parsed = parseVisualProductionPackage(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const oneX = createVisualProductionPreloadPlan(parsed, '1x');
    const twoX = createVisualProductionPreloadPlan(parsed, '2x');

    expect(oneX.images).toHaveLength(79);
    expect(twoX.images).toHaveLength(79);
    expect(oneX.spriteSheets).toHaveLength(1);
    expect(twoX.spriteSheets[0]).toMatchObject({
      frameWidth: 256,
      frameHeight: 256,
      endFrame: 95,
      displayScale: 0.5,
    });
  });

  it('projects every facility logical grid axis into the runtime-positive screen basis', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      facilityProjection: Record<string, { runtimeBasisMeasured1x?: number[][] }>;
    };

    expect(Object.keys(validation.facilityProjection)).toHaveLength(6);
    for (const record of Object.values(validation.facilityProjection)) {
      expect(record.runtimeBasisMeasured1x).toBeDefined();
      expect(record.runtimeBasisMeasured1x![0][0]).toBeCloseTo(32, 3);
      expect(record.runtimeBasisMeasured1x![0][1]).toBeCloseTo(16, 3);
      expect(record.runtimeBasisMeasured1x![1][0]).toBeCloseTo(-32, 3);
      expect(record.runtimeBasisMeasured1x![1][1]).toBeCloseTo(16, 3);
    }
  });

  it('anchors every placeable at logical tile zero and projects its cell-boundary footprint', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      placeables: Array<{
        footprint: [number, number];
        rotationPolicy: 'furniture-orientations' | 'fixed-o000';
        orientations: Array<{
          orientation: 'o000' | 'o090';
          origin1x: [number, number];
          hitPolygon1x: Array<[number, number]>;
          depthAnchor1x: [number, number];
          visibleBoundsPixels1x: { x: number; y: number; width: number; height: number };
        }>;
      }>;
    };

    for (const placeable of manifest.placeables) {
      expect(placeable.orientations.map((entry) => entry.orientation)).toEqual(
        placeable.rotationPolicy === 'furniture-orientations' ? ['o000', 'o090'] : ['o000'],
      );
      for (const orientation of placeable.orientations) {
        const [canonicalWidth, canonicalHeight] = placeable.footprint;
        const [width, height] = orientation.orientation === 'o000'
          ? [canonicalWidth, canonicalHeight]
          : [canonicalHeight, canonicalWidth];
        const [originX, originY] = orientation.origin1x;
        const logicalCorners: Array<[number, number]> = [
          [-0.5, -0.5],
          [width - 0.5, -0.5],
          [width - 0.5, height - 0.5],
          [-0.5, height - 0.5],
        ];
        const expected = logicalCorners.map(([x, y]) => [
          originX + x * 32 - y * 32,
          originY + x * 16 + y * 16,
        ]);

        expect(orientation.hitPolygon1x).toHaveLength(4);
        orientation.hitPolygon1x.forEach((point, index) => {
          expect(point[0]).toBeCloseTo(expected[index]![0], 3);
          expect(point[1]).toBeCloseTo(expected[index]![1], 3);
        });
        expect(orientation.depthAnchor1x[0]).toBeCloseTo(expected[2]![0], 3);
        expect(orientation.depthAnchor1x[1]).toBeCloseTo(expected[2]![1], 3);
        expect(orientation.visibleBoundsPixels1x.width).toBeGreaterThan(0);
        expect(orientation.visibleBoundsPixels1x.height).toBeGreaterThan(0);
      }
    }
  });

  it('keeps rack service and cooling modules clear of the readable cabinet fronts', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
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

  it('publishes rack-native mount bays and transparent foreground layers instead of a common backplate', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      placeables: Array<{
        visualKey: string;
        orientations: Array<{
          orientation: 'o000' | 'o090';
          representations: Array<{ resolution: '1x' | '2x'; dimensions: [number, number] }>;
          mountBays1x?: Array<{ bayIndex: number; x: number; y: number; width: number; height: number }>;
          foregroundRepresentations?: Array<{
            resolution: '1x' | '2x';
            dimensions: [number, number];
            publicUrl: string;
          }>;
        }>;
      }>;
    };
    const expectedBayCounts: Record<string, number> = {
      'basic-rack': 1,
      'expansion-rack': 1,
      'high-density-rack': 2,
    };

    for (const rack of manifest.placeables.filter((entry) => entry.visualKey in expectedBayCounts)) {
      for (const orientation of rack.orientations) {
        expect(orientation.mountBays1x).toHaveLength(expectedBayCounts[rack.visualKey]);
        expect(orientation.mountBays1x?.map((bay) => bay.bayIndex)).toEqual(
          Array.from({ length: expectedBayCounts[rack.visualKey]! }, (_, index) => index),
        );
        for (const bay of orientation.mountBays1x ?? []) {
          expect(Number.isFinite(bay.x)).toBe(true);
          expect(Number.isFinite(bay.y)).toBe(true);
          expect(bay.width).toBeGreaterThan(0);
          expect(bay.height).toBeGreaterThan(0);
          expect([Math.round(bay.width), Math.round(bay.height)]).not.toEqual([34, 72]);
        }
        expect(orientation.foregroundRepresentations?.map((entry) => entry.resolution)).toEqual(['1x', '2x']);
        expect(orientation.foregroundRepresentations?.map((entry) => entry.dimensions)).toEqual(
          orientation.representations.map((entry) => entry.dimensions),
        );
        expect(orientation.foregroundRepresentations?.every((entry) => (
          entry.publicUrl.includes(`${rack.visualKey}_foreground`)
        ))).toBe(true);
      }
    }
  });

  it('publishes every capacity-compatible rack-native faceplate profile at native 1x and 2x scale', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      schemaVersion: string;
      serverAssets: Array<{
        visualKey: string;
        rackFaceplateProfiles?: Array<{
          rackVisualKey: keyof typeof rackCapacityU;
          mountProfileId: string;
          authoredRequiredU: number;
          referenceBayCapacityU: number;
          referenceBayIndex: number;
          orientation: 'o000' | 'o090';
          referenceOccupiedBounds1x: { x: number; y: number; width: number; height: number };
          imageOffsetFromOccupiedBounds1x: [number, number];
          representations: Array<{
            resolution: '1x' | '2x';
            pixelScale: 1 | 2;
            textureKey: string;
            dimensions: [number, number];
            publicUrl: string;
          }>;
        }>;
      }>;
    };
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      checks: {
        rackLayerAssetsComplete?: boolean;
        rackMountBayMetadataExact?: boolean;
        serverRackFaceplateProfilesComplete?: boolean;
        serverRackFaceplatesNativeScaleExact?: boolean;
        obsoleteGenericFaceplatesRemoved?: boolean;
      };
    };

    expect(manifest.schemaVersion).toBe('1.1.0');
    expect(manifest.serverAssets).toHaveLength(9);
    let profileCount = 0;
    for (const server of manifest.serverAssets) {
      const requiredU = serverRequiredU[server.visualKey as keyof typeof serverRequiredU];
      expect(requiredU).toBeDefined();
      if (requiredU === undefined) {
        throw new Error(`unknown server visual key ${server.visualKey}`);
      }
      const compatibleRacks = Object.entries(rackCapacityU)
        .filter(([, capacityU]) => requiredU <= capacityU)
        .map(([rackVisualKey]) => rackVisualKey);
      const profiles = server.rackFaceplateProfiles ?? [];
      profileCount += profiles.length;
      expect(profiles.map((entry) => `${entry.rackVisualKey}:${entry.orientation}`)).toEqual(
        compatibleRacks.flatMap((rackVisualKey) => [`${rackVisualKey}:o000`, `${rackVisualKey}:o090`]),
      );
      for (const profile of profiles) {
        const capacityU = rackCapacityU[profile.rackVisualKey];
        expect(profile.mountProfileId).toBe(`${profile.rackVisualKey}::bay-0::${capacityU}u`);
        expect(profile.authoredRequiredU).toBe(requiredU);
        expect(profile.referenceBayCapacityU).toBe(capacityU);
        expect(profile.referenceBayIndex).toBe(0);
        expect(Object.values(profile.referenceOccupiedBounds1x).every(Number.isFinite)).toBe(true);
        expect(profile.referenceOccupiedBounds1x.width).toBeGreaterThan(0);
        expect(profile.referenceOccupiedBounds1x.height).toBeGreaterThan(0);
        expect(profile.imageOffsetFromOccupiedBounds1x).toHaveLength(2);
        expect(profile.imageOffsetFromOccupiedBounds1x.every(Number.isFinite)).toBe(true);
        expect(profile.representations.map((entry) => entry.resolution)).toEqual(['1x', '2x']);
        expect(profile.representations.map((entry) => entry.pixelScale)).toEqual([1, 2]);
        const [oneX, twoX] = profile.representations;
        expect(twoX!.dimensions).toEqual([oneX!.dimensions[0] * 2, oneX!.dimensions[1] * 2]);
        for (const representation of profile.representations) {
          expect(representation.dimensions[0]).toBeGreaterThan(0);
          expect(representation.dimensions[1]).toBeGreaterThan(0);
          expect(representation.publicUrl).toContain(`_faceplate_${profile.rackVisualKey}_${profile.orientation}_`);
          expect(representation.textureKey).toContain(
            `server/${server.visualKey}/rack-faceplate-profile/${profile.rackVisualKey}`,
          );
        }
      }
    }
    expect(profileCount).toBe(58);
    expect(validation.checks.rackLayerAssetsComplete).toBe(true);
    expect(validation.checks.rackMountBayMetadataExact).toBe(true);
    expect(validation.checks.serverRackFaceplateProfilesComplete).toBe(true);
    expect(validation.checks.serverRackFaceplatesNativeScaleExact).toBe(true);
    expect(validation.checks.obsoleteGenericFaceplatesRemoved).toBe(true);
  });

  it('projects compact-rack server fronts onto the same directional mounting plane as the accepted rack', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      serverAssets: Array<{
        rackFaceplateProfiles: Array<{
          rackVisualKey: string;
          orientation: 'o000' | 'o090';
          representations: Array<{
            resolution: '1x' | '2x';
            publicUrl: string;
          }>;
        }>;
      }>;
    };
    const expectedSlopeDirection = { o000: -1, o090: 1 } as const;
    const compactProfiles = manifest.serverAssets.flatMap((server) => (
      server.rackFaceplateProfiles.filter((profile) => profile.rackVisualKey === 'compact-rack')
    ));

    expect(compactProfiles.length).toBeGreaterThan(0);
    for (const profile of compactProfiles) {
      const representation = profile.representations.find((candidate) => candidate.resolution === '1x');
      expect(representation).toBeDefined();
      if (representation === undefined) continue;
      const png = decodeRgbaPng(readFileSync(new URL(`../../public${representation.publicUrl}`, import.meta.url)));
      const slope = visibleAlphaCentroidSlope(png, 13);

      expect(Math.abs(slope)).toBeGreaterThan(0.25);
      expect(Math.sign(slope)).toBe(expectedSlopeDirection[profile.orientation]);
    }
  });

  it('records one coherent chassis and one localized source-backed status LED per rack profile', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      checks: {
        serverRackFaceplatesSingleChassis?: boolean;
        serverRackFaceplatesStayWithinAuthoredU?: boolean;
        serverRackFaceplatesHighDensityBayTranslationExact?: boolean;
        serverRackFaceplatesRetainCyanIndicators?: boolean;
        serverRackFaceplatesHaveLocalizedStatusLed?: boolean;
      };
      serverRackFaceplateProfiles?: Record<string, {
        rackVisualKey: keyof typeof rackCapacityU;
        authoredRequiredU: number;
        referenceBayCapacityU: number;
        pixelScale: 1 | 2;
        dimensions: [number, number];
        visibleBounds: { x: number; y: number; width: number; height: number };
        referenceOccupiedBounds1x: { x: number; y: number; width: number; height: number };
        imageOffsetFromOccupiedBounds1x: [number, number];
        outerChassisShellCount: number;
        mountEarCount: number;
        controlClusterCount: number;
        handleCount: number;
        macroFieldCount: number;
        cyanPixelCount: number;
        strictLedPixelCount: number;
        strictLedFractionOfVisiblePixels: number;
        strictLedConnectedComponentCount: number;
        largestStrictLedComponentPixels: number;
        strictLedBounds: { x: number; y: number; width: number; height: number };
        strictLedLocalized: boolean;
        strictLedInControlRegion: boolean;
        strictLedDensityWithinLimit: boolean;
        strictLedUsesTinyAssetAbsoluteFallback: boolean;
        strictLedSourceCorrespondence: boolean;
        nativeScaleExact: boolean;
        visiblePixelsWithinAuthoredU: boolean;
        singleChassisExact: boolean;
        cyanIndicatorsPresent: boolean;
      }>;
    };

    expect(validation.checks.serverRackFaceplatesSingleChassis).toBe(true);
    expect(validation.checks.serverRackFaceplatesStayWithinAuthoredU).toBe(true);
    expect(validation.checks.serverRackFaceplatesHighDensityBayTranslationExact).toBe(true);
    expect(validation.checks.serverRackFaceplatesRetainCyanIndicators).toBe(true);
    expect(validation.checks.serverRackFaceplatesHaveLocalizedStatusLed).toBe(true);
    expect(Object.keys(validation.serverRackFaceplateProfiles ?? {})).toHaveLength(116);
    for (const record of Object.values(validation.serverRackFaceplateProfiles ?? {})) {
      expect(record.authoredRequiredU).toBeLessThanOrEqual(record.referenceBayCapacityU);
      expect(record.outerChassisShellCount).toBe(1);
      expect(record.mountEarCount).toBe(2);
      expect(record.controlClusterCount).toBe(1);
      expect(record.handleCount).toBe(2);
      expect(record.macroFieldCount).toBeGreaterThanOrEqual(1);
      expect(record.macroFieldCount).toBeLessThanOrEqual(3);
      expect(record.cyanPixelCount).toBe(record.strictLedPixelCount);
      expect(record.strictLedPixelCount).toBeGreaterThanOrEqual(record.pixelScale ** 2);
      expect(record.strictLedFractionOfVisiblePixels).toBeGreaterThan(0);
      expect(record.strictLedConnectedComponentCount).toBeGreaterThanOrEqual(1);
      expect(record.strictLedConnectedComponentCount).toBeLessThanOrEqual(2);
      expect(record.largestStrictLedComponentPixels).toBeGreaterThanOrEqual(record.pixelScale ** 2);
      expect(record.largestStrictLedComponentPixels).toBeLessThanOrEqual(record.strictLedPixelCount);
      expect(Object.values(record.strictLedBounds).every(Number.isInteger)).toBe(true);
      expect(record.strictLedBounds.width).toBeGreaterThan(0);
      expect(record.strictLedBounds.height).toBeGreaterThan(0);
      expect(record.strictLedBounds.width).toBeLessThanOrEqual(6 * record.pixelScale);
      expect(record.strictLedBounds.height).toBeLessThanOrEqual(6 * record.pixelScale);
      if (record.strictLedFractionOfVisiblePixels <= 0.03) {
        expect(record.strictLedDensityWithinLimit).toBe(true);
        expect(record.strictLedUsesTinyAssetAbsoluteFallback).toBe(false);
      } else {
        expect(record.strictLedDensityWithinLimit).toBe(false);
        expect(record.strictLedUsesTinyAssetAbsoluteFallback).toBe(true);
      }
      if (record.strictLedUsesTinyAssetAbsoluteFallback) {
        expect(record.strictLedConnectedComponentCount).toBe(1);
        expect(record.strictLedPixelCount).toBeLessThanOrEqual(4 * record.pixelScale ** 2);
        expect(record.strictLedBounds.width).toBeLessThanOrEqual(2 * record.pixelScale);
        expect(record.strictLedBounds.height).toBeLessThanOrEqual(2 * record.pixelScale);
      }
      expect(record.strictLedLocalized).toBe(true);
      expect(record.strictLedInControlRegion).toBe(true);
      expect(record.strictLedSourceCorrespondence).toBe(true);
      expect(record.nativeScaleExact).toBe(true);
      expect(record.visiblePixelsWithinAuthoredU).toBe(true);
      expect(record.singleChassisExact).toBe(true);
      expect(record.cyanIndicatorsPresent).toBe(true);
    }
  });

  it('keeps the compact basic server readable as midtone horizontal equipment at native 1x', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      checks?: {
        serverRackFaceplatesReadAsHorizontalEquipmentAtNative1x?: boolean;
      };
      source?: {
        serverFaceplateNativeOneXReadabilityMethod?: string;
      };
      serverRackFaceplateProfiles?: Record<string, {
        serverVisualKey: string;
        rackVisualKey: string;
        orientation: 'o000' | 'o090';
        resolution: '1x' | '2x';
        medianVisibleLuma?: number;
        midtoneVisiblePixelFraction?: number;
        deepShadowVisiblePixelFraction?: number;
        horizontalEquipmentBandCount?: number;
        strongHorizontalBoundaryCount?: number;
        nativeOneXEquipmentReadable?: boolean;
      }>;
    };

    expect(validation.source?.serverFaceplateNativeOneXReadabilityMethod).toBe(
      'native-1x-midtone-horizontal-equipment-v1',
    );
    expect(
      validation.checks?.serverRackFaceplatesReadAsHorizontalEquipmentAtNative1x,
    ).toBe(true);
    const compactBasicOneX = Object.values(
      validation.serverRackFaceplateProfiles ?? {},
    ).filter((record) => (
      record.serverVisualKey === 'basic-server'
      && record.rackVisualKey === 'compact-rack'
      && record.resolution === '1x'
    ));
    expect(compactBasicOneX).toHaveLength(2);
    for (const record of compactBasicOneX) {
      expect(record.medianVisibleLuma).toBeGreaterThanOrEqual(32);
      expect(record.midtoneVisiblePixelFraction).toBeGreaterThanOrEqual(0.50);
      expect(record.deepShadowVisiblePixelFraction).toBeLessThanOrEqual(0.25);
      expect(record.horizontalEquipmentBandCount).toBeGreaterThanOrEqual(2);
      expect(record.strongHorizontalBoundaryCount).toBeGreaterThanOrEqual(2);
      expect(record.nativeOneXEquipmentReadable).toBe(true);
    }
  });

  it('records deterministic world-space assembly for the shared character mesh', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      character?: { assemblyMethod?: string };
    };

    expect(validation.character?.assemblyMethod).toBe(
      'deterministic-quantized-topology-concatenation-v2',
    );
  });

  it('records the exact raw RGBA8 sRGB faceplate color pipeline', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      checks?: { serverRackFaceplateColorPipelineExact?: boolean };
      serverRackFaceplateColorPipeline?: Record<string, {
        normalization?: {
          visibleRgbaByteExact?: boolean;
          transparentRgbZeroed?: boolean;
        };
        downsample?: {
          method?: string;
          factor?: number;
          semanticStrictLedCandidateBlocks?: number;
          semanticStrictLedBlocks?: number;
          semanticStrictLedMaxTargetPixels?: number;
          semanticNeutralizedBlocks?: number;
          semanticNonRetainedCandidateMethod?: string;
          semanticNonRetainedLinearRedToGreenMin?: number;
          uniformSrgbByteRoundTripExact?: boolean;
          semanticSourcePredicate?: {
            alphaMinExclusive?: number;
            linearGreenMin?: number;
            linearBlueMin?: number;
            linearGreenMinusRedMin?: number;
            linearBlueMinusRedMin?: number;
            linearRedToGreenMaxInclusive?: number;
          };
        };
        cropMethod?: string;
      }>;
      source?: {
        pngWriteMethod?: string;
        serverFaceplateDownsampleMethod?: string;
        serverFaceplateNativeOneXReadabilityMethod?: string;
        serverFaceplateNativeOneXReadabilityPolicy?: {
          medianVisibleLumaMin?: number;
          midtoneLumaMin?: number;
          midtoneVisibleFractionMin?: number;
          deepShadowLumaMax?: number;
          deepShadowVisibleFractionMax?: number;
          readableRowMinWidthFraction?: number;
          horizontalBandProminenceLuma?: number;
          horizontalBandMinRows?: number;
          strongBoundaryDeltaLuma?: number;
          horizontalBandCountMin?: number;
          strongBoundaryCountMin?: number;
        };
        serverFaceplateStrictLedLocalizationPolicy?: {
          maximumVisibleFraction?: number;
          minimumPixelsPerPixelScaleSquared?: number;
          maximumConnectedComponents?: number;
          componentConnectivityRadiusPerPixelScale?: number;
          minimumPixelsMaySpanNearbyComponents?: boolean;
          maximumLogicalSpan?: number;
          tinyAssetAbsoluteFallback?: {
            maximumConnectedComponents?: number;
            maximumPixelsPerPixelScaleSquared?: number;
            maximumLogicalWidth?: number;
            maximumLogicalHeight?: number;
          };
        };
      };
    };

    expect(validation.source?.pngWriteMethod).toBe(
      'temporary-render-and-staged-replace-v1',
    );
    expect(validation.source?.serverFaceplateDownsampleMethod).toBe(
      'raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2',
    );
    expect(validation.source?.serverFaceplateNativeOneXReadabilityMethod).toBe(
      'native-1x-midtone-horizontal-equipment-v1',
    );
    expect(validation.source?.serverFaceplateNativeOneXReadabilityPolicy).toEqual({
      medianVisibleLumaMin: 32,
      midtoneLumaMin: 30,
      midtoneVisibleFractionMin: 0.5,
      deepShadowLumaMax: 20,
      deepShadowVisibleFractionMax: 0.25,
      readableRowMinWidthFraction: 2 / 3,
      horizontalBandProminenceLuma: 6,
      horizontalBandMinRows: 2,
      strongBoundaryDeltaLuma: 8,
      horizontalBandCountMin: 2,
      strongBoundaryCountMin: 2,
    });
    expect(validation.source?.serverFaceplateStrictLedLocalizationPolicy).toEqual({
      maximumVisibleFraction: 0.03,
      minimumPixelsPerPixelScaleSquared: 1,
      maximumConnectedComponents: 2,
      componentConnectivityRadiusPerPixelScale: 1,
      minimumPixelsMaySpanNearbyComponents: true,
      maximumLogicalSpan: 6,
      tinyAssetAbsoluteFallback: {
        maximumConnectedComponents: 1,
        maximumPixelsPerPixelScaleSquared: 4,
        maximumLogicalWidth: 2,
        maximumLogicalHeight: 2,
      },
    });
    expect(validation.checks?.serverRackFaceplateColorPipelineExact).toBe(true);
    expect(Object.keys(validation.serverRackFaceplateColorPipeline ?? {})).toHaveLength(58);
    for (const record of Object.values(validation.serverRackFaceplateColorPipeline ?? {})) {
      expect(record.normalization?.visibleRgbaByteExact).toBe(true);
      expect(record.normalization?.transparentRgbZeroed).toBe(true);
      expect(record.cropMethod).toBe('raw-rgba8-byte-preserving-v1');
      expect(record.downsample?.method).toBe(
        'raw-rgba8-srgb-linear-premultiplied-box-with-semantic-cyan-preservation-v2',
      );
      expect(record.downsample?.factor).toBe(2);
      expect(record.downsample?.semanticStrictLedBlocks ?? 0).toBeGreaterThanOrEqual(1);
      expect(record.downsample?.semanticStrictLedBlocks ?? 3).toBeLessThanOrEqual(2);
      expect(record.downsample?.semanticStrictLedMaxTargetPixels).toBe(2);
      expect(record.downsample?.semanticStrictLedCandidateBlocks ?? 0).toBeGreaterThanOrEqual(
        record.downsample?.semanticStrictLedBlocks ?? 1,
      );
      expect(record.downsample?.semanticNonRetainedCandidateMethod).toBe(
        'linear-luma-preserving-chroma-neutralization-v1',
      );
      expect(record.downsample?.semanticNonRetainedLinearRedToGreenMin).toBe(0.5);
      expect(record.downsample?.semanticNeutralizedBlocks ?? -1).toBeGreaterThanOrEqual(0);
      expect(record.downsample?.uniformSrgbByteRoundTripExact).toBe(true);
      expect(record.downsample?.semanticSourcePredicate).toEqual({
        alphaMinExclusive: 0.05,
        linearGreenMin: 0.12,
        linearBlueMin: 0.18,
        linearGreenMinusRedMin: 0.10,
        linearBlueMinusRedMin: 0.16,
        linearRedToGreenMaxInclusive: 0.45,
      });
    }
  });
});

interface DecodedPng {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
}

function visibleAlphaCentroidSlope(png: DecodedPng, alphaThreshold: number): number {
  const columns: Array<{ readonly x: number; readonly meanY: number }> = [];
  for (let x = 0; x < png.width; x += 1) {
    let visibleCount = 0;
    let yTotal = 0;
    for (let y = 0; y < png.height; y += 1) {
      if (png.rgba[(y * png.width + x) * 4 + 3]! < alphaThreshold) continue;
      visibleCount += 1;
      yTotal += y;
    }
    if (visibleCount > 0) columns.push({ x, meanY: yTotal / visibleCount });
  }
  if (columns.length < 2) throw new Error('Faceplate needs at least two visible columns for projection validation.');
  const meanX = columns.reduce((sum, point) => sum + point.x, 0) / columns.length;
  const meanY = columns.reduce((sum, point) => sum + point.meanY, 0) / columns.length;
  const covariance = columns.reduce((sum, point) => sum + (point.x - meanX) * (point.meanY - meanY), 0);
  const varianceX = columns.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
  return covariance / varianceX;
}

function decodeRgbaPng(bytes: Uint8Array): DecodedPng {
  if (!equalBytes(bytes.subarray(0, 8), new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))) {
    throw new Error('Visual-production faceplate is not a PNG.');
  }
  let width = 0;
  let height = 0;
  const compressed: Uint8Array[] = [];
  for (let offset = 8; offset < bytes.length;) {
    const length = uint32Be(bytes, offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = uint32Be(data, 0);
      height = uint32Be(data, 4);
      const [bitDepth, colorType, compression, filter, interlace] = data.subarray(8, 13);
      if (bitDepth !== 8 || colorType !== 6 || compression !== 0 || filter !== 0 || interlace !== 0) {
        throw new Error('Visual-production faceplates must be non-interlaced RGBA8 PNGs.');
      }
    } else if (type === 'IDAT') {
      compressed.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += length + 12;
  }
  if (width <= 0 || height <= 0 || compressed.length === 0) throw new Error('Visual-production faceplate PNG is incomplete.');
  const scanlines = inflateSync(concatBytes(compressed));
  const stride = width * 4;
  if (scanlines.length !== (stride + 1) * height) throw new Error('Visual-production faceplate PNG scanline length is invalid.');
  const rgba = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = scanlines[y * (stride + 1)]!;
    const sourceOffset = y * (stride + 1) + 1;
    const targetOffset = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = scanlines[sourceOffset + x]!;
      const left = x >= 4 ? rgba[targetOffset + x - 4]! : 0;
      const up = y > 0 ? rgba[targetOffset + x - stride]! : 0;
      const upLeft = y > 0 && x >= 4 ? rgba[targetOffset + x - stride - 4]! : 0;
      rgba[targetOffset + x] = unfilter(raw, filter, left, up, upLeft);
    }
  }
  return { width, height, rgba };
}

function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const result = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function equalBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function uint32Be(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset]! * 0x1000000)
    + (bytes[offset + 1]! << 16)
    + (bytes[offset + 2]! << 8)
    + bytes[offset + 3]!) >>> 0;
}

function unfilter(raw: number, filter: number, left: number, up: number, upLeft: number): number {
  switch (filter) {
    case 0: return raw;
    case 1: return (raw + left) & 0xff;
    case 2: return (raw + up) & 0xff;
    case 3: return (raw + Math.floor((left + up) / 2)) & 0xff;
    case 4: return (raw + paeth(left, up, upLeft)) & 0xff;
    default: throw new Error(`Unsupported PNG filter '${filter}'.`);
  }
}

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const diagonalDistance = Math.abs(estimate - upLeft);
  if (leftDistance <= upDistance && leftDistance <= diagonalDistance) return left;
  return upDistance <= diagonalDistance ? up : upLeft;
}
