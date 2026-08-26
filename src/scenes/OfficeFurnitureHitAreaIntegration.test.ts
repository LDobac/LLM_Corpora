import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('office furniture selection hit areas', () => {
  it('uses visible item-atlas texture alpha for placeables whose semantic hit polygon is only the floor footprint', () => {
    const branchStart = officeSceneSource.indexOf(
      "if (visualProductionPackage?.placeablesByVisualKey[item.visualKey] !== undefined && runtimeItemAtlas !== undefined)",
    );
    const branchEnd = officeSceneSource.indexOf('\n      const itemContainer = this.add.container(0, 0);', branchStart);
    const branch = officeSceneSource.slice(branchStart, branchEnd);

    expect(branchStart).toBeGreaterThan(-1);
    expect(branchEnd).toBeGreaterThan(branchStart);
    expect(branch).toContain('this.bindTextureAlphaOfficeObjectSelection([image], {');
    expect(branch).not.toContain('projection.nativeHitPolygon');
  });

  it('makes both visible personal-PC furniture layers selectable instead of reusing its floor footprint', () => {
    expect(officeSceneSource.match(
      /this\.bindTextureAlphaOfficeObjectSelection\(furnitureLayerObjects, \{/g,
    )).toHaveLength(2);
  });

  it('limits per-pixel sampling to production item-atlas frames and keeps accepted alpha hulls as polygons', () => {
    const helperStart = officeSceneSource.indexOf('private bindTextureAlphaOfficeObjectSelection(');
    const helperEnd = officeSceneSource.indexOf('\n  private ', helperStart + 1);
    const helper = officeSceneSource.slice(helperStart, helperEnd);
    const standaloneStart = officeSceneSource.indexOf(
      'if (standaloneRuntimePackages?.byVisualKey[item.visualKey] !== undefined && runtimeItemAtlas !== undefined)',
    );
    const standaloneEnd = officeSceneSource.indexOf(
      "if (visualProductionPackage?.placeablesByVisualKey[item.visualKey] !== undefined && runtimeItemAtlas !== undefined)",
      standaloneStart,
    );
    const standaloneBranch = officeSceneSource.slice(standaloneStart, standaloneEnd);

    expect(helperStart).toBeGreaterThan(-1);
    expect(helper).toContain('pixelPerfect: true');
    expect(helper).toContain('alphaTolerance: FURNITURE_SELECTION_VISIBLE_ALPHA_THRESHOLD');
    expect(helper).toContain("cursor: 'pointer'");
    expect(standaloneBranch).toContain('projection.nativeHitPolygon');
    expect(standaloneBranch).not.toContain('bindTextureAlphaOfficeObjectSelection');
  });
});
