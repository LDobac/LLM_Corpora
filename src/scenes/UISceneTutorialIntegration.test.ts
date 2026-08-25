import { describe, expect, it } from 'vitest';
import officeSceneSource from './OfficeScene.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI scene tutorial integration', () => {
  it('dismisses customer details while blocking guidance is active and ignores hover reopening', () => {
    const render = sourceBetween(
      'private render(force = false)',
      'private handleRuntimeNotification(',
    );
    const customerPointerMove = sourceBetween(
      'private handleCustomerStatusPointerMove(',
      'private releaseResearchCanvasPointer(',
    );

    expect(render).toContain('const tutorialGuidanceActive = this.isBlockingTutorialGuidanceActive(view)');
    expect(render).toContain("{ type: 'dismiss-details' }");
    expect(customerPointerMove).toContain('this.isBlockingTutorialGuidanceActive(this.runtime.getDisplayModel())');
  });

  it('targets the integrated server-usage bar separately from the customer-growth focus', () => {
    const customerStatus = sourceBetween(
      'private renderCustomerStatus(',
      'private renderCustomerDemandChart(',
    );

    expect(customerStatus).toContain("this.registerTutorialTarget('status:server-usage'");
    expect(customerStatus).toContain('x: usageBar.left');
    expect(customerStatus).toContain('y: usageBar.centerY - usageBar.height / 2');
    expect(customerStatus).toContain('width: usageBar.width');
    expect(customerStatus).toContain('height: usageBar.height');
  });

  it('wires the shortage explanation next button to its named tutorial command', () => {
    const tutorialOverlay = sourceBetween(
      'private renderTutorialOverlay(',
      'private renderPromotionTutorialOverlay(',
    );

    expect(tutorialOverlay).toContain('if (presentation.nextCommandType !== null)');
    expect(tutorialOverlay).toContain('label: GAME_TEXT.common.next');
    expect(tutorialOverlay).toContain('type: presentation.nextCommandType!');
  });

  it('selects the configured next research before guiding its start action', () => {
    const tutorialAlignment = sourceBetween(
      'private alignTutorialWorkspace(',
      'private renderTutorialOverlay(',
    );

    expect(tutorialAlignment).toContain("view.tutorial.step === 'start-next-research'");
    expect(tutorialAlignment).toContain('this.selectedResearchId = view.tutorialDefinition.nextResearchId');
  });

  it('opens the final office explanation at the top of the facility workspace', () => {
    const primaryMenuToggle = sourceBetween(
      'private togglePrimaryMenu(',
      'private ensureResearchCanvasPan(',
    );

    expect(primaryMenuToggle).toContain("tutorial.step === 'open-office-overview' && menu === 'facility'");
    expect(primaryMenuToggle).toContain("type: 'tutorial/open-office-overview'");
    expect(primaryMenuToggle).toContain("this.tab = 'facility'");
    expect(primaryMenuToggle).toContain('this.managementScroll = 0');
  });

  it('uses the rendered starter rack bounds instead of treating the whole office as the rack', () => {
    const tutorialOverlay = sourceBetween(
      'private renderTutorialOverlay(',
      'private renderPromotionTutorialOverlay(',
    );

    expect(tutorialOverlay).toContain('resolveStarterRackTutorialTarget({');
    expect(tutorialOverlay).toContain('racks: view.server.racks');
    expect(tutorialOverlay).toContain('starterRackDefinitionId: view.tutorialDefinition.starterRackDefinitionId');
    expect(tutorialOverlay).toContain('getPlacedItemLogicalScreenBounds: (itemId) => office.getPlacedItemLogicalScreenBounds(itemId)');
    expect(tutorialOverlay).not.toContain("interactionTargetKey === 'world:server-rack'");
  });

  it('targets the newly placed tutorial research seat instead of the whole office', () => {
    const placementCompletion = sourceBetween(
      'private readonly handleFurniturePlacementCompleted',
      'private readonly handleSeatedCharacterHover',
    );
    const tutorialOverlay = sourceBetween(
      'private renderTutorialOverlay(',
      'private renderPromotionTutorialOverlay(',
    );

    expect(placementCompletion).toContain('this.tutorialResearchSeatItemId = completion.itemId');
    expect(tutorialOverlay).toContain("if (presentation.interactionTargetKeys.includes('world:research-seat'))");
    expect(tutorialOverlay).toContain('office.getPlacedItemLogicalScreenBounds(this.tutorialResearchSeatItemId)');
    expect(tutorialOverlay).not.toContain("interactionTargetKey === 'world:research-seat'");
  });

  it('exposes authored visible placed-item bounds instead of transparent texture bounds', () => {
    expect(officeSceneSource).toContain('getPlacedItemLogicalScreenBounds(itemId: string)');
    expect(officeSceneSource).toContain('this.placedItemVisibleWorldBounds.get(itemId)');
    expect(officeSceneSource).toContain('createAnchoredVisibleWorldRectangle({');
    expect(officeSceneSource).toContain('visibleBoundsPixels1x: layer.metadata.visibleBoundsPixels1x');
    expect(officeSceneSource).toContain('visibleBoundsPixels1x: layer.orientation.visibleBoundsPixels1x');
    expect(officeSceneSource).toContain('projectWorldRectanglesToLogicalScreen({');
    expect(officeSceneSource).toContain('scrollX: camera.scrollX');
    expect(officeSceneSource).not.toContain("console.debug('__tutorialRackBounds__'");
  });
});
