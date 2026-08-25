import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';

describe('OfficeScene furniture bonus presentation integration', () => {
  it('uses the placement candidate only for Euclidean range tiles', () => {
    expect(officeSceneSource).toContain('createFurnitureBonusPreview({');
    expect(officeSceneSource).toContain('floorTiles: facility.floorTiles');
    expect(officeSceneSource).toContain('this.renderFurnitureBonusRange(');
    expect(officeSceneSource).not.toContain('increasedResearcherIds');
    expect(officeSceneSource).not.toContain('createCurrentFurnitureBonusStatus');
  });

  it('renders permanent indicators from the domain-backed runtime projection', () => {
    expect(officeSceneSource).toContain('display.workforce.nearbyFurnitureBoostedResearcherIds');
    expect(officeSceneSource).toContain('createFurnitureBonusIndicatorPresentation({');
    expect(officeSceneSource).toContain('this.renderFurnitureBonusIndicators(');
    expect(officeSceneSource).toContain('this.createFurnitureBonusIncreaseIndicator(');
  });

  it('attaches seated and ambient researcher indicators to their existing ending targets', () => {
    const indicatorSource = officeSceneSource.slice(
      officeSceneSource.indexOf('private renderFurnitureBonusIndicators('),
      officeSceneSource.indexOf('private createFurnitureBonusIncreaseIndicator('),
    );

    expect(indicatorSource).toContain('this.endingTargets.get(presentation.endingTargetId)');
    expect(indicatorSource.indexOf('if (endingTarget === undefined) continue;'))
      .toBeLessThan(indicatorSource.indexOf('this.createFurnitureBonusIncreaseIndicator('));
    expect(indicatorSource).toContain('objects: [...endingTarget.objects, indicator]');
  });

  it('draws a filled upward arrow and a distinct plus sign instead of a stroked shirt-like glyph', () => {
    const indicatorSource = officeSceneSource.slice(
      officeSceneSource.indexOf('private createFurnitureBonusIncreaseIndicator('),
      officeSceneSource.indexOf('private createFurniturePlacementPreview('),
    );

    expect(indicatorSource).toContain('createFurnitureBonusIncreaseBadgePresentation()');
    expect(indicatorSource).toContain('indicator.fillRoundedRect(');
    expect(indicatorSource).toContain('indicator.fillTriangle(');
    expect(indicatorSource).toContain('indicator.fillRect(');
    expect(indicatorSource).toContain('badge.plus.horizontal');
    expect(indicatorSource).not.toContain('indicator.fillCircle(');
  });

  it('clears placement before synchronous runtime notification and restores it after rejection', () => {
    const placeAtSource = officeSceneSource.slice(
      officeSceneSource.indexOf('private placeAt('),
      officeSceneSource.indexOf('private bindOfficeObjectSelection('),
    );

    expect(placeAtSource.indexOf('this.placement = null;'))
      .toBeLessThan(placeAtSource.indexOf('this.runtime.dispatch('));
    expect(placeAtSource).toContain('if (!result.accepted) {');
    expect(placeAtSource).toContain('this.placement = placement;');
  });
});
