import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string, fromIndex = 0): string {
  const start = officeSceneSource.indexOf(startMarker, fromIndex);
  const end = officeSceneSource.indexOf(endMarker, start + startMarker.length);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return officeSceneSource.slice(start, end);
}

describe('OfficeScene rack placement visual integration', () => {
  it('resolves an already placed visual-production rack with its saved orientation', () => {
    const placedRackBranch = sourceBetween(
      "if (visualProductionPackage?.placeablesByVisualKey[item.visualKey] !== undefined && runtimeItemAtlas !== undefined)",
      '\n      const itemContainer = this.add.container(0, 0);',
    );

    expect(placedRackBranch).toMatch(
      /resolvePlaceableProjection\(\s*visualProductionPackage,\s*item\.visualKey,\s*item\.orientation,\s*runtimeResolution,\s*runtimeItemAtlas,?\s*\)/,
    );
    expect(placedRackBranch).toMatch(
      /createProductionPlaceableProjection\(\s*position,\s*layer\.orientation,\s*layer\.representation\.pixelScale,?\s*\)/,
    );
  });

  it('passes the production package into placement preview and renders its orientation-specific image', () => {
    const previewCall = sourceBetween(
      'const previewObjects = this.createFurniturePlacementPreview({',
      '\n        });',
    );
    expect(previewCall).toContain('visualProductionPackage,');
    expect(previewCall).toContain('runtimeItemAtlas: this.registry.get(RUNTIME_ITEM_ATLAS_PACKAGE_REGISTRY_KEY)');

    const previewHelper = sourceBetween(
      'private createFurniturePlacementPreview(input: {',
      '\n  private renderFurniturePlacementControls(',
    );
    expect(previewHelper).toContain(
      'readonly visualProductionPackage: VisualProductionPackage | undefined;',
    );
    expect(previewHelper).toContain(
      'readonly runtimeItemAtlas: RuntimeItemAtlasPackage | undefined;',
    );

    const productionBranchStart = previewHelper.indexOf(
      'if (input.visualProductionPackage?.placeablesByVisualKey[input.item.visualKey] !== undefined && input.runtimeItemAtlas !== undefined)',
    );
    const genericPrismStart = previewHelper.indexOf(
      'const base = getIsometricFootprintPolygon(input.origin, input.footprint, FLOOR_ORIGIN);',
    );
    expect(productionBranchStart).toBeGreaterThan(-1);
    expect(genericPrismStart).toBeGreaterThan(productionBranchStart);
    const productionBranch = previewHelper.slice(productionBranchStart, genericPrismStart);

    expect(productionBranch).toMatch(
      /resolvePlaceableProjection\(\s*input\.visualProductionPackage,\s*input\.item\.visualKey,\s*input\.orientation,\s*input\.runtimeResolution,\s*input\.runtimeItemAtlas,?\s*\)/,
    );
    expect(productionBranch).toMatch(
      /createProductionPlaceableProjection\(\s*position,\s*layer\.orientation,\s*layer\.representation\.pixelScale,?\s*\)/,
    );
    expect(productionBranch).toContain(
      'this.add.image(position.x, position.y, layer.runtimeFrame!.textureKey, layer.runtimeFrame!.frameName)',
    );
    expect(productionBranch).toContain(
      '.setDisplayOrigin(projection.nativeDisplayOrigin[0], projection.nativeDisplayOrigin[1])',
    );
    expect(productionBranch).toContain('.setScale(layer.displayScale)');
    expect(productionBranch).toContain('resolvePlaceableRackForegroundProjection(');
    expect(productionBranch).toContain('previewImages.push(tintPreview(this.add.image(');
    expect(productionBranch).not.toContain('this.add.graphics()');
    expect(productionBranch).not.toContain('getIsometricFootprintPolygon(');
  });

  it('positions production preview controls from orientation-specific visible bounds', () => {
    const previewHelper = sourceBetween(
      'private createFurniturePlacementPreview(input: {',
      '\n  private renderFurniturePlacementControls(',
    );
    const productionBranchStart = previewHelper.indexOf(
      'if (input.visualProductionPackage?.placeablesByVisualKey[input.item.visualKey] !== undefined && input.runtimeItemAtlas !== undefined)',
    );
    const genericPrismStart = previewHelper.indexOf(
      'const base = getIsometricFootprintPolygon(input.origin, input.footprint, FLOOR_ORIGIN);',
    );
    expect(productionBranchStart).toBeGreaterThan(-1);
    expect(genericPrismStart).toBeGreaterThan(productionBranchStart);
    const productionBranch = previewHelper.slice(productionBranchStart, genericPrismStart);

    expect(productionBranch).toContain('const top = getFurniturePreviewVisibleTop({');
    expect(productionBranch).toContain(
      'pixelAuthoritativeOriginY1x: layer.orientation.origin1x[1]',
    );
    expect(productionBranch).toContain(
      'visibleBoundsY1x: layer.orientation.visibleBoundsPixels1x.y',
    );
  });

  it('composes the standalone compact rack placement preview with its foreground frame', () => {
    const previewHelper = sourceBetween(
      'private createFurniturePlacementPreview(input: {',
      '\n  private renderFurniturePlacementControls(',
    );
    const standaloneStart = previewHelper.indexOf(
      'if (input.standaloneRuntimePackages?.byVisualKey[input.item.visualKey] !== undefined && input.runtimeItemAtlas !== undefined)',
    );
    const productionStart = previewHelper.indexOf(
      'if (input.visualProductionPackage?.placeablesByVisualKey[input.item.visualKey] !== undefined && input.runtimeItemAtlas !== undefined)',
    );
    const standaloneBranch = previewHelper.slice(standaloneStart, productionStart);

    expect(standaloneBranch).toContain('resolveStandaloneRackForegroundProjection(');
    expect(standaloneBranch).toContain('previewImages.push(tintPreview(this.add.image(');
  });

  it('passes rack visual identity and orientation to every installed-server image projection', () => {
    const rackProfileAwareCalls = officeSceneSource.match(
      /this\.createServerModuleImages\(\s*position,\s*item\.itemId,\s*item\.visualKey,\s*item\.orientation,\s*serverModuleProjections,/g,
    ) ?? [];

    expect(rackProfileAwareCalls).toHaveLength(2);
  });
});
