import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

describe('generated visual-production manifest', () => {
  it('satisfies the strict runtime parser and produces complete preload plans', () => {
    const parsed = parseVisualProductionPackage(JSON.parse(readFileSync(manifestPath, 'utf8')));
    const oneX = createVisualProductionPreloadPlan(parsed, '1x');
    const twoX = createVisualProductionPreloadPlan(parsed, '2x');

    expect(oneX.images).toHaveLength(39);
    expect(twoX.images).toHaveLength(39);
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

  it('publishes two shallow transparent rack faceplates for every server visual key', () => {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      serverAssets: Array<{
        visualKey: string;
        rackFaceplates?: Array<{
          orientation: 'o000' | 'o090';
          representations: Array<{
            resolution: '1x' | '2x';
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
        serverRackFaceplatesComplete?: boolean;
        serverRackFaceplatesHaveTransparentCorners?: boolean;
        noCommonRackBackplateConcept?: boolean;
      };
    };

    expect(manifest.serverAssets).toHaveLength(9);
    for (const server of manifest.serverAssets) {
      expect(server.rackFaceplates?.map((entry) => entry.orientation)).toEqual(['o000', 'o090']);
      for (const faceplate of server.rackFaceplates ?? []) {
        expect(faceplate.representations.map((entry) => entry.resolution)).toEqual(['1x', '2x']);
        expect(faceplate.representations.map((entry) => entry.dimensions)).toEqual([[128, 64], [256, 128]]);
        expect(faceplate.representations.every((entry) => entry.publicUrl.includes('_faceplate'))).toBe(true);
      }
    }
    expect(validation.checks.rackLayerAssetsComplete).toBe(true);
    expect(validation.checks.rackMountBayMetadataExact).toBe(true);
    expect(validation.checks.serverRackFaceplatesComplete).toBe(true);
    expect(validation.checks.serverRackFaceplatesHaveTransparentCorners).toBe(true);
    expect(validation.checks.noCommonRackBackplateConcept).toBe(true);
  });

  it('records deterministic world-space assembly for the shared character mesh', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      character?: { assemblyMethod?: string };
    };

    expect(validation.character?.assemblyMethod).toBe(
      'deterministic-quantized-topology-concatenation-v2',
    );
  });

  it('records staged PNG writes for repeatable Windows regeneration', () => {
    const validation = JSON.parse(readFileSync(validationPath, 'utf8')) as {
      source?: { pngWriteMethod?: string };
    };

    expect(validation.source?.pngWriteMethod).toBe(
      'temporary-render-and-staged-replace-v1',
    );
  });
});
