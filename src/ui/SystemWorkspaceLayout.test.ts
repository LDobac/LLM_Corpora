import { describe, expect, it } from 'vitest';
import {
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_VIEWPORT_BOTTOM,
  getManagementScrollLimit,
} from '../scenes/ManagementLayout';
import {
  MANAGEMENT_CONTENT_ORIGIN_X,
  SYSTEM_WORKSPACE_CONTENT_INSET,
  createFacilityWorkspaceLayout,
  createServerWorkspaceLayout,
  createStaffWorkspaceLayout,
  getSystemWorkspaceContentGrid,
  getSystemWorkspaceHeaderLayout,
  getSystemWorkspaceInnerLayout,
} from './SystemWorkspaceLayout';

function bottomAtMaximumScroll(contentHeight: number, itemBottomOffset: number): number {
  return MANAGEMENT_CONTENT_START_Y - getManagementScrollLimit(contentHeight) + itemBottomOffset;
}

describe('system workspace content layout', () => {
  it('halves the bottom Workspace titles and icons while omitting their context status bands', () => {
    const defaultHeader = getSystemWorkspaceHeaderLayout('staff');
    const modelHeader = getSystemWorkspaceHeaderLayout('model');
    const serverHeader = getSystemWorkspaceHeaderLayout('servers');
    const facilityHeader = getSystemWorkspaceHeaderLayout('facility');

    expect(serverHeader).toMatchObject({
      headerHeight: 40,
      iconTileSize: 23,
      iconSize: 12,
      titleFontSize: 10.5,
      showContextBand: false,
    });
    expect(serverHeader.iconTileSize).toBe(defaultHeader.iconTileSize * 0.5);
    expect(serverHeader.iconSize).toBe(defaultHeader.iconSize * 0.5);
    expect(serverHeader.titleFontSize).toBe(defaultHeader.titleFontSize * 0.5);
    expect(facilityHeader).toEqual(serverHeader);
    expect(defaultHeader.showContextBand).toBe(true);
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

  it('places the three recruitment candidates in one horizontal row', () => {
    const layout = createStaffWorkspaceLayout({ candidateCount: 3, researcherCount: 0 });
    const grid = getSystemWorkspaceContentGrid(856, layout.candidateColumnCount, layout.candidateColumnGap);

    expect(layout).toMatchObject({
      candidateColumnCount: 3,
      candidateRows: 1,
      candidateCardsTop: 30,
      researcherTitle: 148,
      researcherCardsTop: 178,
    });
    expect(grid.columns).toHaveLength(3);
    expect(grid.columns.every((column) => column.width >= 250)).toBe(true);
  });

  it('wraps only candidates beyond the configured three-card row and grows scroll height from that row count', () => {
    const threeCandidates = createStaffWorkspaceLayout({ candidateCount: 3, researcherCount: 2 });
    const fourCandidates = createStaffWorkspaceLayout({ candidateCount: 4, researcherCount: 2 });

    expect(threeCandidates.candidateRows).toBe(1);
    expect(fourCandidates.candidateRows).toBe(2);
    expect(fourCandidates.researcherTitle - threeCandidates.researcherTitle).toBe(104);
    expect(fourCandidates.contentHeight - threeCandidates.contentHeight).toBe(104);
  });

  it('keeps the last installed-server remove action reachable in a dense server workspace', () => {
    const layout = createServerWorkspaceLayout({
      rackTemplateCount: 4,
      serverTemplateCount: 9,
      inventoryRackCount: 1,
      placedRackCount: 1,
      looseServerCount: 1,
      installedServerCount: 1,
    });
    const lastCardBottom = layout.installedServerCardsTop + 52;

    expect(bottomAtMaximumScroll(layout.contentHeight, lastCardBottom)).toBeLessThanOrEqual(MANAGEMENT_VIEWPORT_BOTTOM);
    expect(bottomAtMaximumScroll(layout.contentHeight, lastCardBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });

  it('keeps the last inventory sale action reachable in a dense facility workspace', () => {
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 6,
      releasableFacilityCount: 2,
      hasSelectedItem: true,
      purchasableItemCount: 12,
      inventoryItemCount: 4,
    });
    const lastRowBottom = layout.inventoryCardsTop + (Math.ceil(4 / 3) - 1) * 72 + 58;

    expect(bottomAtMaximumScroll(layout.contentHeight, lastRowBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });

  it('keeps the empty facility-inventory message visible at maximum scroll', () => {
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 6,
      releasableFacilityCount: 0,
      hasSelectedItem: false,
      purchasableItemCount: 16,
      inventoryItemCount: 0,
    });
    const emptyMessageBottom = layout.inventoryCardsTop + 10 + 24;

    expect(bottomAtMaximumScroll(layout.contentHeight, emptyMessageBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });

  it('keeps the empty rack-installation message visible at maximum scroll', () => {
    const layout = createServerWorkspaceLayout({
      rackTemplateCount: 4,
      serverTemplateCount: 9,
      inventoryRackCount: 0,
      placedRackCount: 0,
      looseServerCount: 0,
      installedServerCount: 0,
    });
    const emptyMessageBottom = layout.placedRackCardsTop + 12 + 24;

    expect(bottomAtMaximumScroll(layout.contentHeight, emptyMessageBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });
});
