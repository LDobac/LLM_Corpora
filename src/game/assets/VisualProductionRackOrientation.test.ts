import { describe, expect, it } from 'vitest';
import type { RuntimeAssetResolution } from './RuntimeAssetContract';
import {
  createVisualProductionPreloadPlan,
  parseVisualProductionPackage,
  resolvePlaceableProjection,
  type VisualProductionPackage,
} from './VisualProductionPackage';
import productionManifestRaw from '../../../public/assets/runtime/visual-production/r01/visual-production-r01.manifest.json?raw';

const RACK_VISUAL_KEYS = ['basic-rack', 'expansion-rack', 'high-density-rack'] as const;

describe('visual-production rack orientations', () => {
  it('ships explicit o000 and o090 metadata and representations for every player-managed rack', () => {
    const manifest = JSON.parse(productionManifestRaw) as {
      readonly placeables: readonly {
        readonly visualKey: string;
        readonly rotationPolicy?: string;
        readonly orientations?: readonly {
          readonly orientation: string;
          readonly visibleBoundsPixels1x?: unknown;
          readonly representations?: readonly unknown[];
          readonly mountBays1x?: readonly unknown[];
          readonly foregroundRepresentations?: readonly unknown[];
        }[];
      }[];
    };

    for (const visualKey of RACK_VISUAL_KEYS) {
      const rack = manifest.placeables.find((entry) => entry.visualKey === visualKey);
      expect(rack?.rotationPolicy).toBe('furniture-orientations');
      expect(rack?.orientations?.map((entry) => entry.orientation)).toEqual(['o000', 'o090']);
      expect(rack?.orientations?.every((entry) => (
        entry.visibleBoundsPixels1x !== undefined
        && entry.representations?.length === 2
        && entry.mountBays1x !== undefined
        && entry.foregroundRepresentations?.length === 2
      ))).toBe(true);
    }
  });

  it('preloads both rack directions and resolves a different texture for each orientation', () => {
    const runtimePackage = parseVisualProductionPackage(JSON.parse(productionManifestRaw) as unknown);
    const resolveByOrientation = resolvePlaceableProjection as unknown as (
      runtimePackage: VisualProductionPackage,
      visualKey: string,
      orientation: 'o000' | 'o090',
      resolution: RuntimeAssetResolution,
    ) => { readonly orientation: { readonly orientation: 'o000' | 'o090' }; readonly representation: { readonly textureKey: string } };

    expect(createVisualProductionPreloadPlan(runtimePackage, '1x').images).toHaveLength(39);
    for (const visualKey of RACK_VISUAL_KEYS) {
      const o000 = resolveByOrientation(runtimePackage, visualKey, 'o000', '1x');
      const o090 = resolveByOrientation(runtimePackage, visualKey, 'o090', '1x');
      expect(o000.orientation.orientation).toBe('o000');
      expect(o090.orientation.orientation).toBe('o090');
      expect(o090.representation.textureKey).not.toBe(o000.representation.textureKey);
    }
  });
});
