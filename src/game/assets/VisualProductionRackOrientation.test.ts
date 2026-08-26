import { describe, expect, it } from 'vitest';
import {
  createVisualProductionPackageFromItemAtlas,
  resolvePlaceableProjection,
} from './VisualProductionPackage';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

const RACK_VISUAL_KEYS = ['basic-rack', 'expansion-rack', 'high-density-rack'] as const;

describe('visual-production rack orientations', () => {
  it('ships explicit o000 and o090 metadata and representations for every player-managed rack', () => {
    const manifest = createVisualProductionPackageFromItemAtlas(
      parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown),
    );

    for (const visualKey of RACK_VISUAL_KEYS) {
      const rack = manifest.placeablesByVisualKey[visualKey];
      expect(rack?.rotationPolicy).toBe('furniture-orientations');
      expect(rack?.orientations?.map((entry) => entry.orientation)).toEqual(['o000', 'o090']);
      expect(rack?.orientations?.every((entry) => (
        entry.representations?.length === 2
        && entry.mountBays1x !== undefined
        && entry.foregroundRepresentations?.length === 2
      ))).toBe(true);
    }
  });

  it('resolves both rack directions through different item-atlas frames', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const runtimePackage = createVisualProductionPackageFromItemAtlas(itemAtlas);

    for (const visualKey of RACK_VISUAL_KEYS) {
      const o000 = resolvePlaceableProjection(runtimePackage, visualKey, 'o000', '1x', itemAtlas);
      const o090 = resolvePlaceableProjection(runtimePackage, visualKey, 'o090', '1x', itemAtlas);
      expect(o000.orientation.orientation).toBe('o000');
      expect(o090.orientation.orientation).toBe('o090');
      expect(o090.representation.textureKey).not.toBe(o000.representation.textureKey);
      expect(o090.runtimeFrame!.frameName).not.toBe(o000.runtimeFrame!.frameName);
    }
  });
});
