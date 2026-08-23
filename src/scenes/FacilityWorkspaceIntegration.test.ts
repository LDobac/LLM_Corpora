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
    expect(source).toContain('GAME_TEXT.workspace.contractFacility');
    expect(source).toContain('contractFacilityAndSelect(');
    expect(source).not.toContain('getFacilityTemplateAction');
    expect(source).not.toContain('releasable');
    expect(source).not.toContain("type: 'facility/release'");
    expect(source).not.toContain('operatingFacilities');
  });

  it('renders equipment purchases before contract candidates', () => {
    const source = facilityWorkspaceSource();

    expect(source.indexOf('GAME_TEXT.workspace.equipmentPurchase')).toBeGreaterThanOrEqual(0);
    expect(source.indexOf('GAME_TEXT.workspace.availableFacilities')).toBeGreaterThan(
      source.indexOf('GAME_TEXT.workspace.equipmentPurchase'),
    );
  });

  it('does not render a selected-equipment summary or its move and sale actions', () => {
    const source = facilityWorkspaceSource();

    expect(source).not.toContain('GAME_TEXT.workspace.selectedEquipment');
    expect(source).not.toContain('createEquipmentManagementActions');
    expect(source).not.toContain('selectMove(');
    expect(source).not.toContain("type: 'facility/sell-placed-item'");
  });
});
