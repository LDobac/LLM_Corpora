import { describe, expect, it } from 'vitest';
import createGameSource from '../game/createGame.ts?raw';
import officeSceneSource from './OfficeScene.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

describe('right-click furniture placement controls integration', () => {
  it('disables the browser context menu for right-click World controls', () => {
    expect(createGameSource).toContain('disableContextMenu: true');
  });

  it('starts move placement directly from the secondary-click binding', () => {
    expect(officeSceneSource).toContain('bindOfficeObjectInput<Phaser.Input.Pointer>(');
    expect(officeSceneSource).toContain('() => this.beginFurnitureMovePlacement(selection.itemId)');
    expect(officeSceneSource).toContain('createFurnitureMovePlacementStart(item)');
    expect(officeSceneSource).not.toContain('openFurnitureContext(');
    expect(officeSceneSource).not.toContain('furnitureContextItemId');
  });

  it('updates an active move candidate from each hovered floor tile', () => {
    expect(officeSceneSource).toContain('createFurniturePlacementHoverUpdate(');
    expect(officeSceneSource).toContain('candidateOrigin: hoverUpdate.candidateOrigin');
    expect(officeSceneSource).not.toContain('this.placement !== null && this.placement.candidateOrigin === null');
  });

  it('routes furniture and server-rack placement sale through the domain command and reconciles confirmed removal', () => {
    const methodStart = officeSceneSource.indexOf('private sellFurnitureDuringPlacement(): void');
    const methodEnd = officeSceneSource.indexOf('\n  private ', methodStart + 1);
    const method = officeSceneSource.slice(methodStart, methodEnd);

    expect(officeSceneSource).toContain("else if (button.action === 'sell') this.sellFurnitureDuringPlacement()");
    expect(officeSceneSource).toContain("type: 'facility/sell-placed-item'");
    expect(officeSceneSource).toContain('reconcileFurniturePlacementWithPlacedItems(');
    expect(method).toContain("item.kind !== 'furniture' && item.kind !== 'server-rack'");
    expect(method).toContain('display.server.installed.some(');
  });

  it('clears placement before synchronous sale dispatch and restores it on rejection', () => {
    const methodStart = officeSceneSource.indexOf('private sellFurnitureDuringPlacement(): void');
    const methodEnd = officeSceneSource.indexOf('\n  private ', methodStart + 1);
    const method = officeSceneSource.slice(methodStart, methodEnd);

    expect(methodStart).toBeGreaterThan(-1);
    expect(method.indexOf('this.placement = null;')).toBeLessThan(method.indexOf('this.runtime.dispatch({'));
    expect(method).toContain('this.placement = placement;');
    expect(method).toContain('this.render();');
  });

  it('renders furniture and server-rack sale confirmation with sale-specific chrome and existing confirm controls', () => {
    expect(uiSceneSource).toContain("pendingConfirmation.saleConfirmationAccepted !== true");
    expect(uiSceneSource).toContain("item.kind === 'furniture'");
    expect(uiSceneSource).toContain("item.kind === 'server-rack'");
    expect(uiSceneSource).toContain("kind: isFurnitureSaleConfirmation ? 'furniture-sale' : 'default'");
    expect(uiSceneSource).toContain('confirmationChrome.confirmLabel');
    expect(uiSceneSource).toContain('confirmationChrome.confirmTone');
    expect(uiSceneSource).toContain('this.runtime.confirmPending();');
    expect(uiSceneSource).toContain('this.runtime.cancelPending();');
  });
});
