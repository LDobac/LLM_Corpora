import { describe, expect, it } from 'vitest';
import {
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_VIEWPORT_BOTTOM,
  getManagementScrollLimit,
} from '../scenes/ManagementLayout';
import {
  CAMPAIGN_WORKSPACE_MIN_COLUMN_WIDTH,
  FACILITY_CONTRACT_CARD_LAYOUT,
  FACILITY_WORKSPACE_MIN_COLUMN_WIDTH,
  MANAGEMENT_CONTENT_ORIGIN_X,
  SYSTEM_WORKSPACE_CONTENT_INSET,
  createCampaignWorkspaceLayout,
  createFacilityWorkspaceLayout,
  getCampaignActiveSummaryLayout,
  getResponsiveWorkspaceColumnCount,
  getSystemWorkspaceContentGrid,
  getSystemWorkspaceHeaderLayout,
  getSystemWorkspaceInnerLayout,
} from './SystemWorkspaceLayout';

function bottomAtMaximumScroll(contentHeight: number, itemBottomOffset: number): number {
  return MANAGEMENT_CONTENT_START_Y - getManagementScrollLimit(contentHeight) + itemBottomOffset;
}

describe('system workspace content layout', () => {
  it('removes the facility context band while keeping the standard compact header', () => {
    const defaultHeader = getSystemWorkspaceHeaderLayout('finance');
    const modelHeader = getSystemWorkspaceHeaderLayout('model');
    const facilityHeader = getSystemWorkspaceHeaderLayout('facility');

    expect(defaultHeader.showContextBand).toBe(true);
    expect(facilityHeader).toMatchObject({
      headerHeight: defaultHeader.headerHeight,
      showContextBand: false,
    });
    expect(modelHeader).toMatchObject({
      headerHeight: defaultHeader.headerHeight,
      showContextBand: false,
    });
  });

  it('starts every non-canvas workspace section at the title icon left edge', () => {
    const workspace = { x: 88, width: 1182 } as const;
    const layout = getSystemWorkspaceInnerLayout(workspace);

    expect(layout.titleIconLeft).toBe(workspace.x + SYSTEM_WORKSPACE_CONTENT_INSET);
    expect(layout.contextBand.x).toBe(layout.titleIconLeft);
    expect(layout.contentContainerX + MANAGEMENT_CONTENT_ORIGIN_X).toBe(layout.titleIconLeft);
    expect(layout.contextBand.width).toBe(workspace.width - SYSTEM_WORKSPACE_CONTENT_INSET * 2);
  });

  it('fits researcher, model, and promotion card columns between both title-icon inset lines', () => {
    const workspace = { x: 88, width: 1182 } as const;
    const innerLayout = getSystemWorkspaceInnerLayout(workspace);

    for (const columnCount of [2, 3]) {
      const grid = getSystemWorkspaceContentGrid(workspace.width, columnCount);
      const firstGlobalLeft = innerLayout.contentContainerX + grid.columns[0]!.left;
      const lastColumn = grid.columns.at(-1)!;
      const lastGlobalRight = innerLayout.contentContainerX + lastColumn.left + lastColumn.width;

      expect(firstGlobalLeft).toBe(innerLayout.contextBand.x);
      expect(lastGlobalRight).toBe(innerLayout.contextBand.x + innerLayout.contextBand.width);
    }
  });

  it('puts contract candidates directly after equipment purchases without a selected-equipment row', () => {
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 2,
      purchasableItemCount: 3,
      columnCount: 1,
    });

    expect(layout.purchaseTitle).toBe(0);
    expect(layout.purchaseCardsTop).toBe(30);
    expect(layout).not.toHaveProperty('selectedCardTop');
    expect(layout.facilityTitle).toBe(layout.purchaseCardsTop + 2 * 82 + 66 + 12);
    expect(layout.facilityCardsTop).toBe(layout.facilityTitle + 30);
  });

  it('keeps the last contract action reachable in a dense facility workspace', () => {
    const columnCount = getResponsiveWorkspaceColumnCount(640, 3, FACILITY_WORKSPACE_MIN_COLUMN_WIDTH);
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 6,
      purchasableItemCount: 12,
      columnCount,
    });
    const lastRowTop = layout.facilityCardsTop
      + (Math.ceil(6 / columnCount) - 1) * FACILITY_CONTRACT_CARD_LAYOUT.rowPitch;
    const lastRowBottom = lastRowTop + FACILITY_CONTRACT_CARD_LAYOUT.cardHeight;
    const lastDetailsBottom = lastRowTop
      + FACILITY_CONTRACT_CARD_LAYOUT.detailsTopInset
      + FACILITY_CONTRACT_CARD_LAYOUT.detailsHeight;

    expect(bottomAtMaximumScroll(layout.contentHeight, lastRowBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
    expect(bottomAtMaximumScroll(layout.contentHeight, lastDetailsBottom)).toBeLessThanOrEqual(
      MANAGEMENT_VIEWPORT_BOTTOM - FACILITY_CONTRACT_CARD_LAYOUT.bottomInset,
    );
  });

  it('contains a three-line contract detail block inside each facility card', () => {
    expect(
      FACILITY_CONTRACT_CARD_LAYOUT.detailsTopInset + FACILITY_CONTRACT_CARD_LAYOUT.detailsHeight,
    ).toBeLessThanOrEqual(
      FACILITY_CONTRACT_CARD_LAYOUT.cardHeight - FACILITY_CONTRACT_CARD_LAYOUT.bottomInset,
    );
    expect(FACILITY_CONTRACT_CARD_LAYOUT.rowPitch - FACILITY_CONTRACT_CARD_LAYOUT.cardHeight).toBe(16);
  });

  it('flows directly from equipment to contract candidates without management sections', () => {
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 2,
      purchasableItemCount: 1,
      columnCount: 1,
    });

    expect(layout).not.toHaveProperty('operatingTitle');
    expect(layout).not.toHaveProperty('operatingCardsTop');
    expect(layout).not.toHaveProperty('selectedCardTop');
    expect(layout.facilityTitle).toBe(layout.purchaseCardsTop + 66 + 12);
  });

  it('uses one readable card column for facility and promotion content at half-screen width', () => {
    expect(getResponsiveWorkspaceColumnCount(640, 3, FACILITY_WORKSPACE_MIN_COLUMN_WIDTH)).toBe(1);
    expect(getResponsiveWorkspaceColumnCount(640, 2, CAMPAIGN_WORKSPACE_MIN_COLUMN_WIDTH)).toBe(1);

    const facilityGrid = getSystemWorkspaceContentGrid(640, 1);
    expect(facilityGrid.columns).toEqual([{ left: MANAGEMENT_CONTENT_ORIGIN_X, width: 604 }]);

    const campaign = createCampaignWorkspaceLayout(640, 4);
    expect(campaign).toMatchObject({ columnCount: 1, rowCount: 4 });
    expect(campaign.contentHeight).toBeGreaterThan(
      campaign.cardsTopOffset + 3 * campaign.rowPitch + campaign.cardHeight,
    );
  });

  it('keeps the active promotion copy, bonus, and cancel action separated', () => {
    const layout = getCampaignActiveSummaryLayout(56, 604);

    expect(layout.summary.left).toBe(74);
    expect(layout.bonus.left).toBeGreaterThanOrEqual(layout.summary.left + layout.summary.width);
    expect(layout.action.left).toBeGreaterThanOrEqual(layout.bonus.left + layout.bonus.width);
    expect(layout.action.right).toBeLessThanOrEqual(56 + 604);
  });

});
