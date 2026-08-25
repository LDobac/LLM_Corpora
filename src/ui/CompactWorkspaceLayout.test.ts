import { describe, expect, it } from 'vitest';
import { LEFT_MENU_ITEMS } from './OverlayUiPresentation';
import { getSystemWorkspaceContentGrid } from './SystemWorkspaceLayout';
import { UI_THEME } from './UiTheme';
import {
  COMPACT_WORKSPACE_SCREEN_RATIO,
  OVERVIEW_WORKSPACE_LAYOUT,
  getCompactWorkspaceBounds,
  getCompactWorkspaceContentLayout,
  getFinanceHistoryRowLayout,
  getOverviewWorkspaceContentHeight,
  getResearchInspectorDetailsLayout,
  getResearchInspectorFlowLayout,
  getResearchInspectorScrollLimit,
  getResearchInspectorScrollOffsetAfterWheel,
  getWorkspaceBodySurfaceGeometry,
} from './CompactWorkspaceLayout';

describe('compact workspace layout', () => {
  const fullWorkspace = {
    x: 72,
    y: 82,
    width: 1198,
    height: 552,
    left: 72,
    right: 1270,
    top: 82,
    bottom: 634,
  } as const;

  it('limits every left-rail workspace to half of the logical screen width', () => {
    const boundsByMenu = LEFT_MENU_ITEMS.map((item) => [item.id, getCompactWorkspaceBounds(fullWorkspace, 1280)] as const);

    expect(COMPACT_WORKSPACE_SCREEN_RATIO).toBe(0.5);
    expect(boundsByMenu).toHaveLength(4);
    for (const [, bounds] of boundsByMenu) {
      expect(bounds).toMatchObject({ x: 72, width: 640, right: 712, height: 552, bottom: 634 });
    }
  });

  it('stacks finance overview cards and keeps all content inside the half-width inset', () => {
    const layout = getCompactWorkspaceContentLayout(640);

    expect(layout.contentWidth).toBe(604);
    expect(layout.overviewChart).toMatchObject({ left: 56, width: 604, topOffset: 0 });
    expect(layout.overviewStatus.left).toBe(56);
    expect(layout.overviewStatus.width).toBe(604);
    expect(layout.overviewStatus.topOffset).toBe(
      layout.overviewChart.topOffset + layout.overviewChart.height + OVERVIEW_WORKSPACE_LAYOUT.sectionGap,
    );
    for (const columns of [1, 2]) {
      const grid = getSystemWorkspaceContentGrid(640, columns);
      expect(grid.columns[0]!.left).toBe(layout.contentLeft);
      const last = grid.columns.at(-1)!;
      expect(last.left + last.width).toBe(layout.contentRight);
    }
  });

  it('flows directly from the chart through one integrated 326px status card to cash flow', () => {
    const layout = getCompactWorkspaceContentLayout(640);
    const status = layout.overviewStatus;

    expect(status.height).toBe(326);
    expect(layout.cashFlowTitleTopOffset).toBe(
      status.topOffset + status.height + OVERVIEW_WORKSPACE_LAYOUT.cashFlowTitleGap,
    );
    expect(layout).not.toHaveProperty('riskTopOffset');
    expect(OVERVIEW_WORKSPACE_LAYOUT).not.toHaveProperty('riskHeight');
  });

  it('rounds the shared body fill at both bottom corners', () => {
    const workspace = getCompactWorkspaceBounds(fullWorkspace, 1280);

    expect(getWorkspaceBodySurfaceGeometry(workspace, 64, UI_THEME.radius.panel)).toEqual({
      x: 72,
      y: 146,
      width: 640,
      height: 488,
      radius: { tl: 0, tr: 0, br: UI_THEME.radius.panel, bl: UI_THEME.radius.panel },
    });
  });

  it('preserves usable research tree and inspector widths inside the half-width panel', () => {
    const layout = getCompactWorkspaceContentLayout(640);

    expect(layout.research.treeWidth).toBeGreaterThanOrEqual(380);
    expect(layout.research.inspectorWidth).toBeGreaterThanOrEqual(240);
    expect(layout.research.treeWidth + layout.research.inspectorWidth).toBe(640);
  });

  it('flows wrapped research titles and descriptions before the inspector divider', () => {
    const flow = getResearchInspectorFlowLayout(48, 69);

    expect(flow.descriptionTopOffset).toBeGreaterThanOrEqual(flow.titleTopOffset + 48 + flow.titleDescriptionGap);
    expect(flow.dividerTopOffset).toBeGreaterThanOrEqual(
      flow.descriptionTopOffset + 69 + flow.descriptionDividerGap,
    );
    expect(flow.dividerTopOffset).toBeLessThan(488 - 88);
  });

  it('keeps the research progress and action footer outside the scrollable details viewport', () => {
    const layout = getResearchInspectorDetailsLayout(488);

    expect(layout.detailsHeight).toBe(388);
    expect(layout.detailsBottomOffset).toBeLessThanOrEqual(layout.progressLabelTopOffset - 8);
    expect(layout.progressLabelTopOffset).toBeLessThan(layout.progressBarTopOffset);
    expect(layout.progressBarTopOffset).toBeLessThan(layout.actionTopOffset);
    expect(layout.detailsBottomOffset).toBeLessThan(layout.actionTopOffset);
    expect(layout.actionTopOffset + layout.actionHeight).toBeLessThanOrEqual(488);
  });

  it('scrolls a wrapped three-reward research node far enough to reveal its final reward above the footer', () => {
    // Measured compact rendering: two-line title, four-line description, and three
    // reward entries with wrapped titles plus a stat line reach this bottom offset.
    const wrappedMasteryContentBottomOffset = 459;
    const viewport = getResearchInspectorDetailsLayout(488);
    const limit = getResearchInspectorScrollLimit(
      wrappedMasteryContentBottomOffset,
      viewport.detailsHeight,
    );

    expect(limit).toBe(79);
    expect(wrappedMasteryContentBottomOffset - limit)
      .toBeLessThanOrEqual(viewport.detailsBottomOffset - viewport.detailsBottomPadding);
    expect(getResearchInspectorScrollOffsetAfterWheel(0, 120, limit)).toBeGreaterThan(0);
    expect(getResearchInspectorScrollOffsetAfterWheel(limit, -120, limit)).toBeLessThan(limit);
    expect(getResearchInspectorScrollOffsetAfterWheel(0, -120, limit)).toBe(0);
    expect(getResearchInspectorScrollOffsetAfterWheel(limit, 120, limit)).toBe(limit);
  });

  it('fits every daily finance field inside the half-width history row without overlap', () => {
    const layout = getCompactWorkspaceContentLayout(640);
    const fields = getFinanceHistoryRowLayout(layout.contentLeft, layout.contentWidth);

    expect(fields).toHaveLength(5);
    expect(fields[0]!.left).toBe(layout.contentLeft + 18);
    fields.slice(1).forEach((field, index) => {
      const previous = fields[index]!;
      expect(field.left).toBeGreaterThanOrEqual(previous.left + previous.width);
    });
    const last = fields.at(-1)!;
    expect(last.left + last.width).toBeLessThanOrEqual(layout.contentRight - 18);
  });

  it('includes stacked overview sections and every history row in scroll height', () => {
    const layout = getCompactWorkspaceContentLayout(640);

    expect(getOverviewWorkspaceContentHeight(0)).toBe(
      layout.cashFlowRowsTopOffset + OVERVIEW_WORKSPACE_LAYOUT.bottomRevealPadding,
    );
    expect(getOverviewWorkspaceContentHeight(3)).toBe(
      layout.cashFlowRowsTopOffset
        + 2 * layout.cashFlowRowPitch
        + OVERVIEW_WORKSPACE_LAYOUT.cashFlowRowHeight
        + OVERVIEW_WORKSPACE_LAYOUT.bottomRevealPadding,
    );
  });
});
