import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function sourceBetween(startMarker: string, endMarker: string): string {
  const start = uiSceneSource.indexOf(startMarker);
  const end = uiSceneSource.indexOf(endMarker, start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('UI insufficient cash alert integration', () => {
  it('observes every domain command result once and releases the observer on shutdown', () => {
    const create = sourceBetween('create(): void', 'private render(');
    const dispose = sourceBetween('private dispose()', 'private handleTimeToggle');

    expect(create).toContain('subscribeCommandResults(this.handleCommandResult)');
    expect(dispose).toContain('this.unsubscribeCommandResults?.()');
    expect(dispose).toContain('this.unsubscribeCommandResults = undefined');
  });

  it('shows the common alert only for the exact insufficient-cash result reason', () => {
    const handler = sourceBetween('private readonly handleCommandResult', 'private enqueueFixedCostWarningNotifications');

    expect(handler).toContain('resolveCommandResultActionAlert(event.result)');
    expect(handler).toContain('this.showActionAlertWithWarning(presentation)');
    expect(handler).not.toContain("command.type ===");
  });

  it('makes only cash-disabled server and research buttons produce disabled-click feedback', () => {
    const serverList = sourceBetween(
      'private renderServerRackInventoryAndPurchaseList(',
      'private renderServerRackMoveDestinationList(',
    );
    const researchInspector = sourceBetween('private renderResearchInspector(', 'private renderResearchEffectRow(');

    expect(serverList).toContain('view.cash < purchaseServer.cost');
    expect(serverList).toContain('onDisabledClick: () => this.showInsufficientCashAlert()');
    expect(researchInspector).toContain("inspector.disabledReason === 'insufficient-cash'");
    expect(researchInspector).toContain('onDisabledClick: () => this.showInsufficientCashAlert()');
  });

  it('rejects an unaffordable furniture or rack purchase before starting placement', () => {
    const facility = sourceBetween(
      'private facility(',
      'private renderServerRackManagementPopup(',
    );
    const cashGuard = facility.indexOf('if (latestView.cash < item.cost)');
    const generatedId = facility.indexOf('createFurniturePlacementItemId({');

    expect(cashGuard).toBeGreaterThanOrEqual(0);
    expect(cashGuard).toBeLessThan(generatedId);
    expect(facility).toContain('this.showInsufficientCashAlert()');
  });

  it('replaces the previous nonmodal action alert and fades the new one', () => {
    const renderer = sourceBetween('private showActionAlert(', 'private clearActionAlert(');

    expect(renderer).toContain('this.clearActionAlert()');
    expect(renderer).toContain('UI_LAYER_DEPTH.actionAlert');
    expect(renderer).toContain('delay: presentation.holdMs');
    expect(renderer).toContain('duration: presentation.fadeMs');
  });
});
