import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = officeSceneSource.indexOf(startMarker);
  const end = officeSceneSource.indexOf(endMarker, start + startMarker.length);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return officeSceneSource.slice(start, end);
}

describe('OfficeScene furniture placement integration', () => {
  it('updates only the placement overlay while hovering stable floor targets', () => {
    const render = sourceBetween(
      'private render(display = this.runtime.getDisplayModel()',
      'private projectionIdentity(',
    );
    const tileHover = sourceBetween(
      'const hoverUpdate = createFurniturePlacementHoverUpdate(',
      '},\n        (pointer)',
    );

    expect(officeSceneSource).toContain('private placementRendered?: Phaser.GameObjects.Container;');
    expect(render).toContain('this.renderFurniturePlacementOverlay(');
    expect(tileHover).toContain('this.renderFurniturePlacementOverlay();');
    expect(tileHover).not.toContain('this.render();');
  });

  it('dims placed objects and seated characters while leaving the floor and preview fully visible', () => {
    expect(officeSceneSource).toContain('FURNITURE_PLACEMENT_CONTEXT_STYLE');
    expect(officeSceneSource).toContain('worldObjectAlpha');
    expect(officeSceneSource).toContain('floorAlpha');
    expect(officeSceneSource).toContain('previewAlpha');
  });

  it('keeps characters non-interactive during placement so floor tiles receive the click', () => {
    expect(officeSceneSource).toContain('createOfficeWorldInputPolicy(this.placement !== null)');
    expect(officeSceneSource).toContain('inputPolicy.seatedCharacterHoverEnabled');
    expect(officeSceneSource).not.toContain('const objectSelectionEnabled = enablesOfficeObjectSelection(');
  });

  it('uses a zoom-independent hit target and claimed pointer release for placement controls', () => {
    const controls = sourceBetween(
      'private renderFurniturePlacementControls(',
      'private createFurnitureActionIcon(',
    );

    expect(controls).toContain('button.hitRadius');
    expect(controls).toContain('button.iconSize');
    expect(controls).toContain('bindPointerClaimedAction(');
    expect(controls).not.toContain("background.on('pointerdown'");
  });
});
