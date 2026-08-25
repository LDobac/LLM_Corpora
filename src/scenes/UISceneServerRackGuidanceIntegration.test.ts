import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from '../game/content/GameText';
import gameTextSource from '../game/content/GameText.ts?raw';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI scene server rack guidance integration', () => {
  it('does not render the redundant contiguous-U shortage guide', () => {
    expect('insufficientRackCapacity' in GAME_TEXT.workspace).toBe(false);
    expect(`${gameTextSource}\n${uiSceneSource}`).not.toContain('연속 U 부족');
    expect(uiSceneSource).not.toContain('GAME_TEXT.workspace.insufficientRackCapacity');
  });

  it('keeps every owned server draggable while accepting only a valid rack drop candidate', () => {
    const inventoryRenderer = sourceBetween(
      'private renderServerRackInventoryAndPurchaseList(',
      'private renderServerRackMoveDestinationList(',
    );
    const dragBinder = sourceBetween(
      'private bindServerRackDrag(',
      'private renderServerRackInspector(',
    );

    expect(inventoryRenderer).toContain('if (clipped !== null) {');
    expect(inventoryRenderer).not.toContain('clipped !== null && ownedServer.canInstall');
    expect(inventoryRenderer).toContain('this.bindServerRackDrag(root, target, {');
    expect(dragBinder).toContain('bindServerRackDragInput(target, {');
    expect(dragBinder).toContain('onDrag: (pointer: Phaser.Input.Pointer) => {');
    expect(dragBinder).toContain('onDrop: input.onDrop,');
  });

  it('lets a purchase card drag purchase and install atomically while retaining buy-to-inventory', () => {
    const inventoryRenderer = sourceBetween(
      'private renderServerRackInventoryAndPurchaseList(',
      'private renderServerRackMoveDestinationList(',
    );

    expect(inventoryRenderer).toContain("type: 'server/purchase-and-install'");
    expect(inventoryRenderer).toContain('definitionId: purchaseServer.definitionId');
    expect(inventoryRenderer).toContain('rackItemId: presentation.rack.itemId');
    expect(inventoryRenderer).toContain('startU,');
    expect(inventoryRenderer).toContain("type: 'facility/purchase-item'");
  });

  it('opens a newly purchased rack immediately after placement completion', () => {
    const placementCompletion = sourceBetween(
      'private readonly handleFurniturePlacementCompleted',
      'private readonly handleSeatedCharacterHover',
    );

    expect(placementCompletion).toContain("completion.itemKind === 'server-rack'");
    expect(placementCompletion).toContain("completion.mode === 'purchase'");
    expect(placementCompletion).toContain('this.openServerRackPopup(completion.itemId');
  });

  it('renders concise rack metrics without current-rack compatibility guidance', () => {
    const popupRenderer = sourceBetween(
      'private renderServerRackManagementPopup(',
      'private createServerRackPopupRightListLayout(',
    );
    const inventoryRenderer = sourceBetween(
      'private renderServerRackInventoryAndPurchaseList(',
      'private renderServerRackMoveDestinationList(',
    );

    expect(popupRenderer).toContain('GAME_TEXT.workspace.serverRackUsageSummary(');
    expect(uiSceneSource).not.toContain('GAME_TEXT.workspace.serverRackUnitHelp');
    expect(uiSceneSource).not.toContain('GAME_TEXT.workspace.serverPurchaseInstallNotice');
    expect(inventoryRenderer).toContain('GAME_TEXT.workspace.serverCardMetricLabels');
    expect(inventoryRenderer).toContain('GAME_TEXT.workspace.serverRackSpaceValue(');
    expect(inventoryRenderer).toContain('GAME_TEXT.workspace.serverBaseCapacityValue(');
    expect(inventoryRenderer).toContain('GAME_TEXT.workspace.serverMonthlyElectricityValue(');
    expect(inventoryRenderer).not.toContain('GAME_TEXT.workspace.serverCompatibility');
    expect(uiSceneSource).not.toContain('compatibilityTopInset');
    expect(inventoryRenderer).toContain('GAME_TEXT.workspace.serverPurchaseAction(');
  });

  it('opens a world-clicked installed server as the selected inspector item', () => {
    const officeSelectionHandler = sourceBetween(
      'private readonly handleOfficeSelection',
      'private readonly handleFurniturePlacementCompleted',
    );
    const rackPopupHelper = sourceBetween(
      'private openServerRackPopup(',
      'private readonly handleSeatedCharacterHover',
    );

    expect(officeSelectionHandler).toContain('selection.serverItemId');
    expect(rackPopupHelper).toContain('this.selectedInstalledServerItemId =');
  });

  it('keeps a primary press selected when rack dragging starts from tiny pointer movement', () => {
    const popupRenderer = sourceBetween(
      'private renderServerRackManagementPopup(',
      'private createServerRackPopupRightListLayout(',
    );

    expect(popupRenderer).toContain("target.on('pointerdown', (pointer: Phaser.Input.Pointer) => {");
    expect(popupRenderer).toContain(
      'if (pointer.button === 0) this.selectedInstalledServerItemId = server.serverItemId;',
    );
  });

  it('keeps the installed-server inspector concise and clear of the action row', () => {
    const inspectorRenderer = sourceBetween(
      'private renderServerRackInspector(',
      'private renderServerRackMoveInspector(',
    );

    expect(inspectorRenderer).toContain('createServerRackInspectorContentLayout(');
    expect(inspectorRenderer).toContain('layout.title.y, selected.label,');
    expect(inspectorRenderer).toContain('GAME_TEXT.workspace.serverInspectorRackSpace(');
    expect(inspectorRenderer).toContain('titleText.x + titleText.width');
    expect(inspectorRenderer).toContain("fontSize: '10px', color: UI_THEME.text.muted");
    expect(inspectorRenderer).not.toContain('GAME_TEXT.workspace.serverInspectorTitle');
    expect(inspectorRenderer).not.toContain('GAME_TEXT.workspace.serverOccupiedRange');
    expect(inspectorRenderer).not.toContain('GAME_TEXT.workspace.serverCardMetricLabels.rackSpace');
    expect(inspectorRenderer).toContain('GAME_TEXT.workspace.serverCardMetricLabels.baseCapacity');
    expect(inspectorRenderer).toContain('GAME_TEXT.workspace.serverCardMetricLabels.monthlyElectricity');
    expect(inspectorRenderer).not.toContain('GAME_TEXT.common.move');
  });

  it('uses the state-aware centered rack viewport for rendering and owned-server drops', () => {
    const popupRenderer = sourceBetween(
      'private renderServerRackManagementPopup(',
      'private createServerRackPopupRightListLayout(',
    );
    const inventoryRenderer = sourceBetween(
      'private renderServerRackInventoryAndPurchaseList(',
      'private renderServerRackMoveDestinationList(',
    );

    expect(popupRenderer).toContain('getServerRackFrontViewport(');
    expect(popupRenderer).toContain('bounds: rackViewport');
    expect(popupRenderer).toContain('installationBayCapacityU: displayedRack.installationBayCapacityU');
    expect(popupRenderer).toContain('listLayout, rackLayout');
    expect(inventoryRenderer).toContain('rackLayout: ServerRackFrontLayout');
    expect(inventoryRenderer).toContain('rackLayout,');
    expect(inventoryRenderer).not.toContain('bounds: SERVER_RACK_POPUP_LAYOUT.rackViewport');
  });

  it('renders and targets each installed server as one indivisible body', () => {
    const popupRenderer = sourceBetween(
      'private renderServerRackManagementPopup(',
      'private createServerRackPopupRightListLayout(',
    );
    const rackFrontRenderer = sourceBetween(
      'private renderServerRackFront(',
      'private bindServerRackDrag(',
    );

    expect(popupRenderer).toContain('serverLayout.body');
    expect(rackFrontRenderer).toContain('serverLayout.body');
    expect(`${popupRenderer}\n${rackFrontRenderer}`).not.toContain('serverLayout.fragments');
  });

  it('passes the rack electricity discount into concise purchase details', () => {
    const facilityRenderer = sourceBetween(
      'private facility(',
      'private renderServerRackManagementPopup(',
    );

    expect(facilityRenderer).toContain('rackMonthlyElectricityDiscountPercent');
    expect(facilityRenderer).toContain('GAME_TEXT.workspace.equipmentPurchaseDetails({');
  });

  it('keeps rack move and sale out of the left-click server management popup', () => {
    const popupRenderer = sourceBetween(
      'private renderServerRackManagementPopup(',
      'private createServerRackPopupRightListLayout(',
    );

    expect(popupRenderer).not.toContain('rackEquipment.canMove');
    expect(popupRenderer).not.toContain('rackEquipment.canSell');
    expect(popupRenderer).not.toContain('this.selectMove(rackItemId)');
    expect(popupRenderer).not.toContain("type: 'facility/sell-placed-item'");
    expect(popupRenderer).toContain('movingServer !== null');
    expect(uiSceneSource).toContain("type: 'server/install'");
    expect(uiSceneSource).toContain("type: 'server/remove'");
    expect(uiSceneSource).toContain("type: 'server/move'");
    expect(uiSceneSource).toContain("type: 'server/sell'");
    expect(uiSceneSource).not.toContain('private selectMove(itemId: string): void');
  });
});
