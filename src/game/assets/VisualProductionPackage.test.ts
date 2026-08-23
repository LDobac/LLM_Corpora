import { describe, expect, it } from 'vitest';
import {
  CHARACTER_ANIMATION_DIRECTIONS,
  CHARACTER_ANIMATION_STATES,
  REQUIRED_FACILITY_VISUAL_KEYS,
  REQUIRED_PLACEABLE_VISUAL_KEYS,
  REQUIRED_SERVER_VISUAL_KEYS,
  PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X,
  VISUAL_PRODUCTION_MANIFEST_SHA256,
  assertVisualProductionTextureDimensions,
  createVisualProductionPreloadPlan,
  parseVisualProductionPackage,
  resolvePlaceableGroundAttachmentSupport1x,
  type CharacterAnimationManifestEntry,
  type VisualProductionRepresentation,
  type VisualProductionManifest,
} from './VisualProductionPackage';
import { assertTextSha256 } from './RuntimeAssetIntegrity';
import productionManifestRaw from '../../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json?raw';

const AUTHORITY_SHA256 = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928';

describe('visual production package', () => {
  it('parses the generated runtime manifest and pins its deployed bytes', async () => {
    await expect(assertTextSha256(
      productionManifestRaw,
      VISUAL_PRODUCTION_MANIFEST_SHA256,
      'visual-production-r01 manifest',
    )).resolves.toBeUndefined();
    const parsed = parseVisualProductionPackage(JSON.parse(productionManifestRaw) as unknown);
    expect(createVisualProductionPreloadPlan(parsed, '1x').images).toHaveLength(12);
    expect(createVisualProductionPreloadPlan(parsed, '2x').spriteSheets[0]?.endFrame).toBe(95);
  });

  it('strictly accepts the complete first-pass facility, placeable, server, and animated-character contract', () => {
    const parsed = parseVisualProductionPackage(makeManifest());

    expect(Object.keys(parsed.facilityShellsByVisualKey)).toEqual(REQUIRED_FACILITY_VISUAL_KEYS);
    expect(Object.keys(parsed.placeablesByVisualKey)).toEqual(REQUIRED_PLACEABLE_VISUAL_KEYS);
    expect(Object.keys(parsed.serverAssetsByVisualKey)).toEqual(REQUIRED_SERVER_VISUAL_KEYS);
    expect(parsed.character.animations).toHaveLength(16);
    expect(parsed.character.animations.flatMap((animation) => animation.frames)).toHaveLength(96);
    expect(parsed.character.framePixels1x).toEqual([128, 128]);
    expect(PLACEABLE_GROUND_ATTACHMENT_SUPPORT_1X).toEqual({
      'basic-rack': [128, 158],
      'expansion-rack': [129.5, 156],
      'high-density-rack': [129, 159],
      'personal-pc-station': [126.5, 157],
    });
    expect(resolvePlaceableGroundAttachmentSupport1x('expansion-rack')).toEqual([129.5, 156]);
    expect(() => resolvePlaceableGroundAttachmentSupport1x('unknown-rack')).toThrow(/ground attachment support/i);
  });

  it('creates one collision-free representation per asset for the selected 1x or 2x tier', () => {
    const parsed = parseVisualProductionPackage(makeManifest());
    const oneX = createVisualProductionPreloadPlan(parsed, '1x');
    const twoX = createVisualProductionPreloadPlan(parsed, '2x');

    expect(oneX.images).toHaveLength(12);
    expect(oneX.spriteSheets).toHaveLength(1);
    expect(twoX.images).toHaveLength(12);
    expect(twoX.spriteSheets).toHaveLength(1);
    expect(oneX.images.every((asset) => asset.displayScale === 1)).toBe(true);
    expect(twoX.images.every((asset) => asset.displayScale === 0.5)).toBe(true);
    expect(twoX.spriteSheets[0]).toMatchObject({ frameWidth: 256, frameHeight: 256, endFrame: 95, displayScale: 0.5 });
    expect(new Set([...oneX.images, ...oneX.spriteSheets].map((asset) => asset.key)).size).toBe(13);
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

  it('rejects a changed production authority, projection, baked shadow, or mismatched 2x dimensions', () => {
    const manifest = makeManifest();
    expect(() => parseVisualProductionPackage({ ...manifest, authoritySha256: 'A'.repeat(64) })).toThrow(/authority/i);
    expect(() => parseVisualProductionPackage({ ...manifest, projection: { ...manifest.projection, tileBasis1x: [32, 16] } })).toThrow(/64x32/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      placeables: manifest.placeables.map((asset, index) => index === 0 ? { ...asset, shadow: { ...asset.shadow, bakedIntoBody: true } } : asset),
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
        ? { ...asset, hitPolygon1x: [[999, 999], ...asset.hitPolygon1x.slice(1)] }
        : asset),
    })).toThrow(/hitPolygon.*canvas/i);
    expect(() => parseVisualProductionPackage({
      ...manifest,
      placeables: manifest.placeables.map((asset, index) => index === 0
        ? { ...asset, shadow: { ...asset.shadow, radiusPixels1x: [-1, 6] } }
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
    schemaVersion: '1.0.0',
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
    placeables: REQUIRED_PLACEABLE_VISUAL_KEYS.map((visualKey, index) => ({
      visualKey,
      stableAssetId: `equipment/${visualKey}`,
      footprint: ([[2, 1], [2, 2], [2, 2], [2, 2]] as const)[index]!,
      orientation: 'o000',
      origin1x: [128, 128],
      hitPolygon1x: [[88, 150], [128, 45], [168, 150]],
      depthAnchor1x: [128, 144],
      shadow: {
        enabled: true,
        centerPixels1x: [128, 148],
        radiusPixels1x: [32, 6],
        softRadiusPixels1x: 3,
        alpha: 0.19,
        color: '#0B1722',
        ringCount: 8,
        bakedIntoBody: false,
      },
      representations: representations(`equipment/${visualKey}`, [256, 205]),
    })),
    serverAssets: REQUIRED_SERVER_VISUAL_KEYS.map((visualKey) => ({
      visualKey,
      stableAssetId: `server/${visualKey}`,
      representations: representations(`server/${visualKey}`, [128, 64]),
    })),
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

function representations(stableAssetId: string, dimensions1x: readonly [number, number]): readonly VisualProductionRepresentation[] {
  return (['1x', '2x'] as const).map((resolution) => {
    const pixelScale = resolution === '1x' ? 1 : 2;
    return {
      resolution,
      pixelScale: pixelScale as 1 | 2,
      textureKey: `llm.visual::${stableAssetId}::visual-production-r01::${resolution}`,
      publicUrl: `/assets/runtime/visual-production/r01/${stableAssetId.replaceAll('/', '_')}_${resolution}.png`,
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
