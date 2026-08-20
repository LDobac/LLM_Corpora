import { describe, expect, it } from 'vitest';
import { LEFT_MENU_ITEMS } from './OverlayUiPresentation';
import { getSystemWorkspaceContentGrid } from './SystemWorkspaceLayout';
import { UI_THEME } from './UiTheme';
import {
  COMPACT_WORKSPACE_MAX_WIDTH,
  getCompactWorkspaceBounds,
  getCompactWorkspaceContentLayout,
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

  it('uses the annotated width for every left-rail workspace', () => {
    const boundsByMenu = LEFT_MENU_ITEMS.map((item) => [item.id, getCompactWorkspaceBounds(fullWorkspace)] as const);

    expect(COMPACT_WORKSPACE_MAX_WIDTH).toBe(856);
    expect(boundsByMenu).toHaveLength(4);
    for (const [, bounds] of boundsByMenu) {
      expect(bounds).toMatchObject({ x: 72, width: 856, right: 928, height: 552, bottom: 634 });
    }
  });

  it('keeps one- and two-column content inside the compact workspace inset', () => {
    const layout = getCompactWorkspaceContentLayout(COMPACT_WORKSPACE_MAX_WIDTH);

    expect(layout.contentWidth).toBe(820);
    for (const columns of [1, 2]) {
      const grid = getSystemWorkspaceContentGrid(COMPACT_WORKSPACE_MAX_WIDTH, columns);
      expect(grid.columns[0]!.left).toBe(layout.contentLeft);
      const last = grid.columns.at(-1)!;
      expect(last.left + last.width).toBe(layout.contentRight);
    }
  });

  it('rounds the shared body fill at both bottom corners', () => {
    const workspace = getCompactWorkspaceBounds(fullWorkspace);

    expect(getWorkspaceBodySurfaceGeometry(workspace, 64, UI_THEME.radius.panel)).toEqual({
      x: 72,
      y: 146,
      width: 856,
      height: 488,
      radius: { tl: 0, tr: 0, br: UI_THEME.radius.panel, bl: UI_THEME.radius.panel },
    });
  });

  it('preserves usable research tree and inspector widths inside the compact panel', () => {
    const layout = getCompactWorkspaceContentLayout(COMPACT_WORKSPACE_MAX_WIDTH);

    expect(layout.research.treeWidth).toBeGreaterThan(400);
    expect(layout.research.inspectorWidth).toBe(310);
    expect(layout.research.treeWidth + layout.research.inspectorWidth).toBe(COMPACT_WORKSPACE_MAX_WIDTH);
  });
});
