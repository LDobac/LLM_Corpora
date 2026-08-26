import { describe, expect, it } from 'vitest';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import bridgeBaySource from './BridgeBayRuntimePackage.ts?raw';
import {
  BRIDGE_BAY_PACKAGE_REVISION,
  BRIDGE_BAY_RUNTIME_ORIENTATION,
  createBridgeBayRuntimePackageFromItemAtlas,
  resolveBridgeBayEmptySeatLayers,
} from './BridgeBayRuntimePackage';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

describe('Bridge Bay item-atlas runtime boundary', () => {
  it('derives only the approved character-free empty-seat package from the item atlas', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const runtimePackage = createBridgeBayRuntimePackageFromItemAtlas(itemAtlas);

    expect(BRIDGE_BAY_PACKAGE_REVISION).toBe('bridge-bay-r02p01');
    expect(BRIDGE_BAY_RUNTIME_ORIENTATION).toBe('o000');
    expect(runtimePackage.index).toMatchObject({
      emptyComposition: ['static', 'chair-in'],
      containsCharacter: false,
      runtimeOrientation: 'o000',
    });
    expect(runtimePackage.index.getStateComposition('work')).toBeNull();
    expect(Object.keys(runtimePackage.components)).toEqual(['static', 'chairIn']);
  });

  it('projects both empty-seat layers through atlas frames at the selected resolution', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const runtimePackage = createBridgeBayRuntimePackageFromItemAtlas(itemAtlas);
    const layers = resolveBridgeBayEmptySeatLayers(runtimePackage, '2x', 'o090', itemAtlas);

    expect(layers.map((layer) => [
      layer.component,
      layer.representation.texture_key,
      layer.runtimeFrame!.textureKey,
      layer.runtimeFrame!.frameName,
      layer.displayScale,
    ])).toEqual([
      [
        'static',
        'llm.asset::furniture/research-seat::bridge-bay-r02p01::o090::2x',
        'llm.runtime::item-atlas::runtime-item-atlas-r01::2x::page-00',
        'llm.asset::furniture/research-seat::bridge-bay-r02p01::o090::2x',
        0.5,
      ],
      [
        'chair-in',
        'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o090::2x',
        'llm.runtime::item-atlas::runtime-item-atlas-r01::2x::page-00',
        'llm.asset::furniture/research-seat-chair-in::bridge-bay-r02p01::o090::2x',
        0.5,
      ],
    ]);
    expect(layers.every((layer) => !('url' in layer) && !('binaryKey' in layer))).toBe(true);
  });

  it('does not retain the predecessor bootstrap and direct-preload surface', () => {
    expect(bridgeBaySource).not.toContain('BRIDGE_BAY_RUNTIME_BOOTSTRAP');
    expect(bridgeBaySource).not.toContain('createBridgeBayPreloadPlan');
    expect(bridgeBaySource).not.toContain('parseBridgeBayRuntimePackage');
    expect(bridgeBaySource).not.toContain('verifyBridgeBayAcceptanceLocks');
    expect(bridgeBaySource).not.toContain('source-authority:');
  });
});
