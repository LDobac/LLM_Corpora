import { describe, expect, it } from 'vitest';
import uiSceneSource from './UIScene.ts?raw';

function facilityWorkspaceSource(): string {
  const start = uiSceneSource.indexOf('private facility(');
  const end = uiSceneSource.indexOf('private renderServerRackManagementPopup', start);
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return uiSceneSource.slice(start, end);
}

describe('facility workspace integration', () => {
  it('renders runtime contract candidates as contract-only cards without owned-facility management actions', () => {
    const source = facilityWorkspaceSource();

    expect(source).toContain('view.facilityTemplates.forEach');
    expect(source).toContain('template.serverCapacityPercentBonus');
    expect(source).toContain('GAME_TEXT.workspace.contractFacility');
    expect(source).toContain('contractFacilityAndSelect(');
    expect(source).not.toContain('getFacilityTemplateAction');
    expect(source).not.toContain('releasable');
    expect(source).not.toContain("type: 'facility/release'");
    expect(source).not.toContain('operatingFacilities');
  });

  it('renders contract candidates before equipment purchases', () => {
    const source = facilityWorkspaceSource();

    expect(source.indexOf('GAME_TEXT.workspace.availableFacilities')).toBeGreaterThanOrEqual(0);
    expect(source.indexOf('GAME_TEXT.workspace.equipmentPurchase')).toBeGreaterThan(
      source.indexOf('GAME_TEXT.workspace.availableFacilities'),
    );
  });

  it('renders purchase details from the shared formatter with footprint and optional rack U', () => {
    const source = facilityWorkspaceSource();

    expect(source).toContain('GAME_TEXT.workspace.equipmentPurchaseDetails({');
    expect(source).toContain('footprint: item.footprint');
    expect(source).toContain('item.rackTotalU === undefined ? {} : { rackTotalU: item.rackTotalU }');
  });

  it('does not render a selected-equipment summary or its move and sale actions', () => {
    const source = facilityWorkspaceSource();

    expect(source).not.toContain('GAME_TEXT.workspace.selectedEquipment');
    expect(source).not.toContain('createEquipmentManagementActions');
    expect(source).not.toContain('selectMove(');
    expect(source).not.toContain("type: 'facility/sell-placed-item'");
  });

  it('uses the shared three-line contract card geometry', () => {
    const source = facilityWorkspaceSource();

    expect(source).toContain('FACILITY_CONTRACT_CARD_LAYOUT.rowPitch');
    expect(source).toContain('FACILITY_CONTRACT_CARD_LAYOUT.cardHeight');
    expect(source).toContain('FACILITY_CONTRACT_CARD_LAYOUT.detailsHeight');
  });

  it('centers asset previews independently of atlas frame pivots', () => {
    const start = uiSceneSource.indexOf('private workspaceAssetPreview(');
    const end = uiSceneSource.indexOf('private workspaceText(', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);

    expect(uiSceneSource.slice(start, end)).toContain('.setOrigin(0.5, 0.5)');
  });

  it('renders each facility thumbnail with its catalog gradient and identity icon', () => {
    const workspace = facilityWorkspaceSource();
    const previewStart = uiSceneSource.indexOf('private workspaceAssetPreview(');
    const previewEnd = uiSceneSource.indexOf('private workspaceText(', previewStart);
    const previewRenderer = uiSceneSource.slice(previewStart, previewEnd);

    expect(workspace).toContain('createFacilityCardPreview(previewPackages, template,');
    expect(previewRenderer).toContain('preview.facilityTheme');
    expect(previewRenderer).toContain('.fillGradientStyle(');
    expect(previewRenderer).toContain('.fillRect(');
    expect(previewRenderer).toContain('.filters!.internal.addMask(');
    expect(previewRenderer).toContain('.fillRoundedRect(0, 0, bounds.width, bounds.height, 9)');
    expect(previewRenderer).toContain('mask.autoUpdate = false');
    expect(previewRenderer).toContain('createUiIcon(');
  });
});
