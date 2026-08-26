import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  RUNTIME_ITEM_ATLAS_MANIFEST_SHA256,
  createRuntimeItemAtlasPreloadPlan,
  parseRuntimeItemAtlasPackage,
  resolveRuntimeItemAtlasFrame,
} from '../../src/game/assets/RuntimeItemAtlasPackage';
import {
  CANONICAL_VISUAL_AUTHORITY_SHA256,
  createVisualProductionPackageFromItemAtlas,
  resolveCharacterProjection,
  resolvePlaceableProjection,
  resolvePlaceableRackForegroundProjection,
  resolveServerAssetProjection,
  resolveServerRackFaceplateProjection,
} from '../../src/game/assets/VisualProductionPackage';

const itemManifestPath = fileURLToPath(new URL(
  '../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json',
  import.meta.url,
));
const sourceContractPath = fileURLToPath(new URL(
  '../../src/game/assets/fixtures/runtime-item-atlas-source-frame-contract.json',
  import.meta.url,
));
const legacyPublicRoot = fileURLToPath(new URL(
  '../../public/assets/runtime/visual-production/r01',
  import.meta.url,
));

const itemManifestText = readFileSync(itemManifestPath, 'utf8');
const sourceContractText = readFileSync(sourceContractPath, 'utf8');
const itemManifest = JSON.parse(itemManifestText) as unknown;
const itemAtlas = parseRuntimeItemAtlasPackage(itemManifest);
const visualProduction = createVisualProductionPackageFromItemAtlas(itemAtlas);

interface SourceFrameContract {
  readonly family: string;
  readonly sourceId: string;
  readonly sourceManifestSha256: string;
  readonly sourceTextureKey: string;
  readonly sourcePngSha256: string;
  readonly sourceSize: readonly [number, number];
  readonly alphaBounds: readonly [number, number, number, number];
  readonly sourceRgbaSha256: string;
  readonly trimmedRgbaSha256: string;
}

interface SourceContract {
  readonly sourceAuthorities: readonly {
    readonly sourceId: string;
    readonly family: string;
    readonly packageRevision: string;
    readonly manifestSha256: string;
    readonly authoritySha256?: string;
  }[];
  readonly familyFrameCountsPerResolution: Readonly<Record<string, number>>;
  readonly resolutions: Readonly<Record<'1x' | '2x', readonly SourceFrameContract[]>>;
}

const sourceContract = JSON.parse(sourceContractText) as SourceContract;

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

describe('derived visual-production item-atlas contract', () => {
  it('pins the immutable visual-production manifest and canonical authority through the item overlay', () => {
    expect(sha256(itemManifestText)).toBe(RUNTIME_ITEM_ATLAS_MANIFEST_SHA256);
    const runtimeAuthority = itemAtlas.sourceAuthorities.find(
      ({ sourceId }) => sourceId === 'visual-production/r01',
    );
    const fixtureAuthority = sourceContract.sourceAuthorities.find(
      ({ sourceId }) => sourceId === 'visual-production/r01',
    );
    const expected = {
      sourceId: 'visual-production/r01',
      family: 'visual-production',
      packageRevision: 'visual-production-r01',
      manifestSha256: '4618C7B2AE2A081D051CDF855CEE15B9EB5A0D67FFD5B1141700F9518A7A259E',
      authoritySha256: CANONICAL_VISUAL_AUTHORITY_SHA256,
    };

    expect(runtimeAuthority).toEqual(expected);
    expect(fixtureAuthority).toEqual(expected);
    expect(visualProduction).toMatchObject({
      schemaVersion: '1.1.0',
      packageRevision: 'visual-production-r01',
      status: 'first-pass-integrated',
      authoritySha256: CANONICAL_VISUAL_AUTHORITY_SHA256,
      projection: {
        tileBasis1x: [64, 32],
        sourceBasis1x: [[32, -16], [-32, -16]],
        runtimeBasis1x: [[32, 16], [-32, 16]],
        characterStandingHeight1x: 80,
        bodyShadowBaked: false,
      },
    });
  });

  it('preserves all 79 active visual-production frames at both resolutions with exact source provenance', () => {
    expect(sourceContract.familyFrameCountsPerResolution['visual-production']).toBe(79);
    const semanticKeysByResolution = new Map<'1x' | '2x', Set<string>>();

    for (const resolution of ['1x', '2x'] as const) {
      const fixtureFrames = sourceContract.resolutions[resolution]
        .filter(({ family }) => family === 'visual-production');
      const runtimeFrames = itemAtlas.resolutionsById[resolution].frames
        .filter(({ family }) => family === 'visual-production');
      expect(fixtureFrames).toHaveLength(79);
      expect(runtimeFrames).toHaveLength(79);
      expect(new Set(fixtureFrames.map(({ sourceTextureKey }) => sourceTextureKey)).size).toBe(79);

      for (const fixture of fixtureFrames) {
        const runtime = itemAtlas.resolutionsById[resolution]
          .framesBySourceTextureKey[fixture.sourceTextureKey];
        expect(runtime, fixture.sourceTextureKey).toBeDefined();
        expect(runtime).toMatchObject({
          sourceId: 'visual-production/r01',
          sourceManifestSha256: fixture.sourceManifestSha256,
          sourceTextureKey: fixture.sourceTextureKey,
          sourceSha256: fixture.sourcePngSha256,
          sourceRgbaSha256: fixture.sourceRgbaSha256,
          trimmedRgbaSha256: fixture.trimmedRgbaSha256,
          sourceSize: fixture.sourceSize,
          spriteSourceSize: {
            x: fixture.alphaBounds[0],
            y: fixture.alphaBounds[1],
            width: fixture.alphaBounds[2] - fixture.alphaBounds[0],
            height: fixture.alphaBounds[3] - fixture.alphaBounds[1],
          },
        });
      }

      const keys = new Set(fixtureFrames.map(({ sourceTextureKey }) => (
        sourceTextureKey.replace(/::(?:1x|2x)$/, '')
      )));
      semanticKeysByResolution.set(resolution, keys);
      expect(countFrameKinds(fixtureFrames)).toEqual({
        placeable: 6,
        foreground: 6,
        server: 9,
        faceplate: 58,
      });
    }

    expect(semanticKeysByResolution.get('2x')).toEqual(semanticKeysByResolution.get('1x'));
  });

  it('loads one shared WebP atlas page per tier and projects all 79 visuals into it', () => {
    for (const resolution of ['1x', '2x'] as const) {
      const atlasPlan = createRuntimeItemAtlasPreloadPlan(itemAtlas, resolution);
      const visualFrames = sourceContract.resolutions[resolution]
        .filter(({ family }) => family === 'visual-production')
        .map(({ sourceTextureKey }) => resolveRuntimeItemAtlasFrame(itemAtlas, sourceTextureKey, resolution));
      expect(atlasPlan.atlases).toHaveLength(1);
      expect(atlasPlan.atlases[0]?.imageUrl).toMatch(/\.webp$/);
      expect(Object.keys(atlasPlan.atlases[0]?.frames ?? {})).toHaveLength(96);
      expect(visualFrames).toHaveLength(79);
      expect(visualFrames.every(({ textureKey }) => textureKey === atlasPlan.atlases[0]?.textureKey)).toBe(true);
      expect(new Set(visualFrames.map(({ frameName }) => frameName)).size).toBe(79);
      expect(atlasPlan.atlases.every(({ imageUrl, atlasUrl }) => (
        imageUrl.startsWith('/assets/runtime/item-atlas/')
        && atlasUrl.startsWith('/assets/runtime/item-atlas/')
      ))).toBe(true);
    }
  });

  it('preserves placeable projection, orientation, hit, depth, and item-atlas frame mapping', () => {
    expect(Object.keys(visualProduction.placeablesByVisualKey)).toEqual([
      'basic-rack',
      'expansion-rack',
      'high-density-rack',
    ]);
    for (const placeable of Object.values(visualProduction.placeablesByVisualKey)) {
      expect(placeable.rotationPolicy).toBe('furniture-orientations');
      expect(placeable.orientations.map(({ orientation }) => orientation)).toEqual(['o000', 'o090']);
      for (const orientation of placeable.orientations) {
        const [canonicalWidth, canonicalHeight] = placeable.footprint;
        const [width, height] = orientation.orientation === 'o000'
          ? [canonicalWidth, canonicalHeight]
          : [canonicalHeight, canonicalWidth];
        const [originX, originY] = orientation.origin1x;
        const expected = [
          [-0.5, -0.5],
          [width - 0.5, -0.5],
          [width - 0.5, height - 0.5],
          [-0.5, height - 0.5],
        ].map(([x, y]) => [originX + x! * 32 - y! * 32, originY + x! * 16 + y! * 16]);
        expect(orientation.hitPolygon1x).toHaveLength(4);
        orientation.hitPolygon1x.forEach((point, index) => {
          expect(point[0]).toBeCloseTo(expected[index]![0]!, 3);
          expect(point[1]).toBeCloseTo(expected[index]![1]!, 3);
        });
        expect(orientation.depthAnchor1x[0]).toBeCloseTo(expected[2]![0]!, 3);
        expect(orientation.depthAnchor1x[1]).toBeCloseTo(expected[2]![1]!, 3);
        expect(orientation.visibleBoundsPixels1x.width).toBeGreaterThan(0);
        expect(orientation.visibleBoundsPixels1x.height).toBeGreaterThan(0);

        for (const resolution of ['1x', '2x'] as const) {
          const projection = resolvePlaceableProjection(
            visualProduction,
            placeable.visualKey,
            orientation.orientation,
            resolution,
            itemAtlas,
          );
          expect(projection.runtimeFrame).toEqual(
            resolveRuntimeItemAtlasFrame(itemAtlas, projection.representation.textureKey, resolution),
          );
          expect(projection.representation.publicUrl).toBe(
            `/assets/runtime/item-atlas/r01/runtime-item-atlas-r01_${resolution}_p00.webp`,
          );
        }
      }
    }
  });

  it('preserves native rack mount bays and foreground frames without a generic backplate', () => {
    const expectedBayCounts: Readonly<Record<string, number>> = {
      'basic-rack': 1,
      'expansion-rack': 1,
      'high-density-rack': 2,
    };
    for (const rack of Object.values(visualProduction.placeablesByVisualKey)) {
      for (const orientation of rack.orientations) {
        expect(orientation.mountBays1x).toHaveLength(expectedBayCounts[rack.visualKey]);
        expect(orientation.mountBays1x?.map(({ bayIndex }) => bayIndex)).toEqual(
          Array.from({ length: expectedBayCounts[rack.visualKey]! }, (_, index) => index),
        );
        for (const bay of orientation.mountBays1x ?? []) {
          expect([bay.x, bay.y, bay.width, bay.height].every(Number.isFinite)).toBe(true);
          expect(bay.width).toBeGreaterThan(0);
          expect(bay.height).toBeGreaterThan(0);
          expect([Math.round(bay.width), Math.round(bay.height)]).not.toEqual([34, 72]);
        }
        expect(orientation.foregroundRepresentations?.map(({ resolution }) => resolution))
          .toEqual(['1x', '2x']);
        expect(orientation.foregroundRepresentations?.map(({ dimensions }) => dimensions))
          .toEqual(orientation.representations.map(({ dimensions }) => dimensions));
        expect(orientation.foregroundRepresentations?.every(({ textureKey, publicUrl }) => (
          textureKey.includes('/foreground-frame::')
          && /^\/assets\/runtime\/item-atlas\/r01\/runtime-item-atlas-r01_(?:1x|2x)_p00\.webp$/.test(publicUrl)
          && !publicUrl.includes('backplate')
        ))).toBe(true);

        for (const resolution of ['1x', '2x'] as const) {
          const foreground = resolvePlaceableRackForegroundProjection(
            visualProduction,
            rack.visualKey,
            orientation.orientation,
            resolution,
            itemAtlas,
          );
          expect(foreground.runtimeFrame?.frameName).toBe(foreground.representation.textureKey);
        }
      }
    }
  });

  it('preserves every compatible rack-native faceplate profile and server frame at 1x and 2x', () => {
    expect(Object.keys(visualProduction.serverAssetsByVisualKey)).toEqual(Object.keys(serverRequiredU));
    let profileCount = 0;
    for (const server of Object.values(visualProduction.serverAssetsByVisualKey)) {
      const requiredU = serverRequiredU[server.visualKey as keyof typeof serverRequiredU];
      if (requiredU === undefined) throw new Error(`Unknown server visual key '${server.visualKey}'.`);
      expect(server.representations.map(({ resolution }) => resolution)).toEqual(['1x', '2x']);
      for (const resolution of ['1x', '2x'] as const) {
        const projection = resolveServerAssetProjection(
          visualProduction,
          server.visualKey,
          resolution,
          itemAtlas,
        );
        expect(projection.runtimeFrame?.frameName).toBe(projection.representation.textureKey);
      }

      const compatibleRacks = Object.entries(rackCapacityU)
        .filter(([, capacityU]) => requiredU <= capacityU)
        .map(([rackVisualKey]) => rackVisualKey);
      profileCount += server.rackFaceplateProfiles.length;
      expect(server.rackFaceplateProfiles.map(({ rackVisualKey, orientation }) => (
        `${rackVisualKey}:${orientation}`
      ))).toEqual(compatibleRacks.flatMap((rackVisualKey) => [
        `${rackVisualKey}:o000`,
        `${rackVisualKey}:o090`,
      ]));

      for (const profile of server.rackFaceplateProfiles) {
        const capacityU = rackCapacityU[profile.rackVisualKey];
        expect(profile).toMatchObject({
          mountProfileId: `${profile.rackVisualKey}::bay-0::${capacityU}u`,
          authoredRequiredU: requiredU,
          referenceBayCapacityU: capacityU,
          referenceBayIndex: 0,
        });
        expect(profile.representations.map(({ resolution }) => resolution)).toEqual(['1x', '2x']);
        expect(profile.representations.map(({ pixelScale }) => pixelScale)).toEqual([1, 2]);
        expect(profile.representations[1]?.dimensions).toEqual(
          profile.representations[0]?.dimensions.map((value) => value * 2),
        );
        for (const resolution of ['1x', '2x'] as const) {
          const projection = resolveServerRackFaceplateProjection(visualProduction, {
            serverVisualKey: server.visualKey,
            rackVisualKey: profile.rackVisualKey,
            orientation: profile.orientation,
            requiredU,
            installationBayCapacityU: capacityU,
            resolution,
          }, itemAtlas);
          expect(projection.runtimeFrame?.frameName).toBe(projection.representation.textureKey);
          expect(projection.representation.publicUrl).toBe(
            `/assets/runtime/item-atlas/r01/runtime-item-atlas-r01_${resolution}_p00.webp`,
          );
        }
      }
    }
    expect(profileCount).toBe(58);
  });

  it('keeps staff-c semantic scale explicit while shipping no legacy character fallback', () => {
    expect(visualProduction.character).toMatchObject({
      stableAssetId: 'pilot/staff-c',
      framePixels1x: [32, 48],
      columns: 12,
      rows: 8,
      standingHeight1x: 80,
      representations: [],
      animations: [],
    });
    expect(sourceContract.resolutions['1x'].filter(({ family, sourceTextureKey }) => (
      family === 'visual-production' && /staff-c|character/i.test(sourceTextureKey)
    ))).toEqual([]);
    expect(() => resolveCharacterProjection(visualProduction, '1x')).toThrow(/no.*staff-c.*fallback/i);
  });

  it('does not require or reference the pruned visual-production manifest and technical validation', () => {
    expect(existsSync(legacyPublicRoot)).toBe(false);
    expect(itemManifestText).not.toContain('/assets/runtime/visual-production/');
    expect(sourceContractText).not.toContain('/assets/runtime/visual-production/');
    expect(itemManifestText).not.toContain('visual-production-r01.technical-validation.json');
    expect(sourceContractText).not.toContain('visual-production-r01.technical-validation.json');
  });
});

function countFrameKinds(frames: readonly SourceFrameContract[]): {
  readonly placeable: number;
  readonly foreground: number;
  readonly server: number;
  readonly faceplate: number;
} {
  return frames.reduce((counts, { sourceTextureKey }) => {
    if (sourceTextureKey.includes('/rack-faceplate-profile/')) counts.faceplate += 1;
    else if (sourceTextureKey.includes('/foreground-frame::')) counts.foreground += 1;
    else if (sourceTextureKey.startsWith('llm.visual::server/')) counts.server += 1;
    else counts.placeable += 1;
    return counts;
  }, { placeable: 0, foreground: 0, server: 0, faceplate: 0 });
}

function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex').toUpperCase();
}
