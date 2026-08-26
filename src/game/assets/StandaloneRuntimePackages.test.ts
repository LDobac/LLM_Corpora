import { describe, expect, it } from 'vitest';
import itemManifestRaw from '../../../public/assets/runtime/item-atlas/r01/runtime-item-atlas-r01.manifest.json?raw';
import standaloneSource from './StandaloneRuntimePackages.ts?raw';
import {
  createStandaloneRuntimePackagesFromItemAtlas,
  resolveStandaloneRackForegroundProjection,
  resolveStandaloneRuntimeFailure,
  resolveStandaloneRuntimeProjection,
} from './StandaloneRuntimePackages';
import { parseRuntimeItemAtlasPackage } from './RuntimeItemAtlasPackage';

describe('standalone item-atlas runtime packages', () => {
  it('derives the complete six-package semantic catalog from the item atlas', () => {
    const runtimePackages = createPackages();

    expect(Object.keys(runtimePackages.byVisualKey)).toEqual([
      'sofa',
      'coffee-machine',
      'compact-rack',
      'data-center-hvac',
      'data-center-vent',
      'ocean-support-column',
    ]);
    expect(runtimePackages.byVisualKey.sofa?.manifest.packageRevision).toBe('c1-r02p02');
    expect(runtimePackages.byVisualKey.sofa?.metadataByOrientation.o000.visibleBoundsPixels1x)
      .toEqual({ x: 58, y: 31, width: 107, height: 112 });
    expect(runtimePackages.byVisualKey['compact-rack']?.manifest.layerCompositionOrder)
      .toEqual(['body', 'mounted-servers', 'foreground-frame']);
    expect(runtimePackages.byVisualKey['compact-rack']?.manifest.foregroundRepresentations).toHaveLength(4);
    expect(runtimePackages.byVisualKey['data-center-hvac']?.rotationPolicy).toBe('fixed-o000');
  });

  it('projects furniture, rack foreground, and fixed fixtures through item-atlas frames', () => {
    const itemAtlas = parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown);
    const runtimePackages = createStandaloneRuntimePackagesFromItemAtlas(itemAtlas);
    const sofa = resolveStandaloneRuntimeProjection(runtimePackages, 'sofa', 'o090', '2x', itemAtlas);
    const rackForeground = resolveStandaloneRackForegroundProjection(
      runtimePackages,
      'compact-rack',
      'o090',
      '2x',
      itemAtlas,
    );
    const fixture = resolveStandaloneRuntimeProjection(
      runtimePackages,
      'data-center-hvac',
      'o090',
      '2x',
      itemAtlas,
    );

    expect([sofa.orientation, sofa.runtimeFrame!.textureKey, sofa.runtimeFrame!.frameName, sofa.displayScale])
      .toEqual([
        'o090',
        'llm.runtime::item-atlas::runtime-item-atlas-r01::2x::page-00',
        'llm.asset::furniture/sofa::c1-r02p02::o090::2x',
        0.5,
      ]);
    expect(rackForeground.runtimeFrame!.frameName)
      .toBe('llm.asset::equipment/compact-rack::c3-b-r02p01::o090::foreground-frame::2x');
    expect(fixture.orientation).toBe('o000');
    expect(fixture.runtimeFrame!.frameName)
      .toBe('llm.asset::furniture/data-center-hvac::facility-fixture-r01::o000::2x');
    expect([sofa, rackForeground, fixture].every((projection) => (
      !('url' in projection) && !('binaryKey' in projection)
    ))).toBe(true);
  });

  it('keeps explicit development fallback while removing every predecessor bootstrap API', () => {
    expect(resolveStandaloneRuntimeFailure({ production: true, explicitDevelopmentFallback: true })).toBe('fail-closed');
    expect(resolveStandaloneRuntimeFailure({ production: false, explicitDevelopmentFallback: false })).toBe('fail-closed');
    expect(resolveStandaloneRuntimeFailure({ production: false, explicitDevelopmentFallback: true })).toBe('graphics-fallback');
    expect(standaloneSource).not.toContain('STANDALONE_RUNTIME_BOOTSTRAPS');
    expect(standaloneSource).not.toContain('createStandaloneRuntimePreloadPlan');
    expect(standaloneSource).not.toContain('parseStandaloneRuntimePackages');
    expect(standaloneSource).not.toContain('source-authority:');
  });
});

function createPackages() {
  return createStandaloneRuntimePackagesFromItemAtlas(
    parseRuntimeItemAtlasPackage(JSON.parse(itemManifestRaw) as unknown),
  );
}
