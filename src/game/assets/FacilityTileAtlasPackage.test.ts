import { describe, expect, it } from 'vitest';
import {
  FACILITY_TILE_ATLAS_MANIFEST_SHA256,
  FACILITY_TILE_ATLAS_MANIFEST_URL,
  assertFacilityTileAtlasTextureContract,
  createFacilityTileAtlasPreloadPlan,
  parseFacilityTileAtlasPackage,
  resolveFacilityTileAtlasProjection,
} from './FacilityTileAtlasPackage';

const FRAMES: Record<string, { x: number; y: number; width: number; height: number }> = {
  'floor-a': { x: 0, y: 0, width: 160, height: 160 },
  'floor-b': { x: 160, y: 0, width: 160, height: 160 },
  'floor-cable': { x: 320, y: 0, width: 160, height: 160 },
  'rear-wall-x': { x: 0, y: 160, width: 160, height: 160 },
  'rear-wall-y': { x: 160, y: 160, width: 160, height: 160 },
  'rear-corner': { x: 320, y: 160, width: 160, height: 160 },
  'front-plinth-x': { x: 0, y: 320, width: 160, height: 160 },
  'front-plinth-y': { x: 160, y: 320, width: 160, height: 160 },
  'front-corner': { x: 320, y: 320, width: 160, height: 160 },
};

function manifest() {
  return {
    schemaVersion: '1.0.0',
    recordType: 'facility-tile-atlas-runtime-package',
    packageRevision: 'facility-tile-atlas-r01',
    status: 'first-pass-integrated',
    authoritySha256: 'A'.repeat(64),
    projection: {
      tileBasis1x: [64, 32],
      sourceBasis1x: [[32, -16], [-32, -16]],
      runtimeBasis1x: [[32, 16], [-32, 16]],
      framePixels1x: [160, 160],
      origin1x: [80, 120],
      bodyShadowBaked: false,
    },
    atlases: ['home', 'starter-office', 'expansion-office', 'data-center', 'ocean-facility', 'space-facility'].map((visualKey) => ({
      visualKey,
      stableAssetId: `facility-atlas/${visualKey}`,
      representations: [
        {
          resolution: '1x', pixelScale: 1,
          textureKey: `llm.visual::facility-atlas/${visualKey}::facility-tile-atlas-r01::1x`,
          imageUrl: `/assets/runtime/facility-tile-atlas/r01/${visualKey}_1x.png`,
          atlasUrl: `/assets/runtime/facility-tile-atlas/r01/${visualKey}_1x.atlas.json`,
          imageSha256: 'B'.repeat(64), atlasSha256: 'C'.repeat(64), dimensions: [480, 480], frames: FRAMES,
        },
        {
          resolution: '2x', pixelScale: 2,
          textureKey: `llm.visual::facility-atlas/${visualKey}::facility-tile-atlas-r01::2x`,
          imageUrl: `/assets/runtime/facility-tile-atlas/r01/${visualKey}_2x.png`,
          atlasUrl: `/assets/runtime/facility-tile-atlas/r01/${visualKey}_2x.atlas.json`,
          imageSha256: 'D'.repeat(64), atlasSha256: 'E'.repeat(64), dimensions: [960, 960],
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
    expect(FACILITY_TILE_ATLAS_MANIFEST_URL).toBe('/assets/runtime/facility-tile-atlas/r01/facility-tile-atlas-r01.manifest.json');
    expect(FACILITY_TILE_ATLAS_MANIFEST_SHA256).toBe('59EA3A3A8A7EE3E6E193A5979374C08858DB0C3DBFA8AB97107F841B06D8C39B');
  });

  it('strictly accepts six complete 1x/2x modular atlases and resolves logical display scale', () => {
    const runtimePackage = parseFacilityTileAtlasPackage(manifest());
    const home1x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '1x');
    const home2x = resolveFacilityTileAtlasProjection(runtimePackage, 'home', '2x');

    expect(Object.keys(runtimePackage.atlasesByVisualKey)).toHaveLength(6);
    expect(Object.keys(home1x.representation.frames)).toEqual(Object.keys(FRAMES));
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
});
