import {
  MANAGEMENT_CONTENT_ORIGIN_X,
  SYSTEM_WORKSPACE_CONTENT_INSET,
} from './SystemWorkspaceLayout';

export const COMPACT_WORKSPACE_MAX_WIDTH = 856;
export const COMPACT_WORKSPACE_CONTENT_GAP = 16;
export const RESEARCH_INSPECTOR_WIDTH = 310;

export interface WorkspaceBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export function getCompactWorkspaceBounds(workspace: WorkspaceBounds): WorkspaceBounds {
  const width = Math.min(workspace.width, COMPACT_WORKSPACE_MAX_WIDTH);
  return {
    ...workspace,
    width,
    right: workspace.x + width,
  };
}

export function getWorkspaceBodySurfaceGeometry(
  workspace: WorkspaceBounds,
  headerHeight: number,
  cornerRadius: number,
) {
  return {
    x: workspace.x,
    y: workspace.y + headerHeight,
    width: workspace.width,
    height: workspace.height - headerHeight,
    radius: { tl: 0, tr: 0, br: cornerRadius, bl: cornerRadius },
  } as const;
}

export function getCompactWorkspaceContentLayout(workspaceWidth: number) {
  const contentLeft = MANAGEMENT_CONTENT_ORIGIN_X;
  const contentWidth = workspaceWidth - SYSTEM_WORKSPACE_CONTENT_INSET * 2;
  const overviewStatusWidth = 276;
  const overviewChartWidth = contentWidth - COMPACT_WORKSPACE_CONTENT_GAP - overviewStatusWidth;
  const twoColumnWidth = (contentWidth - COMPACT_WORKSPACE_CONTENT_GAP) / 2;

  return {
    contentLeft,
    contentWidth,
    contentRight: contentLeft + contentWidth,
    overviewChart: { left: contentLeft, width: overviewChartWidth },
    overviewStatus: {
      left: contentLeft + overviewChartWidth + COMPACT_WORKSPACE_CONTENT_GAP,
      width: overviewStatusWidth,
    },
    twoColumns: [
      { left: contentLeft, width: twoColumnWidth },
      { left: contentLeft + twoColumnWidth + COMPACT_WORKSPACE_CONTENT_GAP, width: twoColumnWidth },
    ],
    research: {
      treeWidth: workspaceWidth - RESEARCH_INSPECTOR_WIDTH,
      inspectorWidth: RESEARCH_INSPECTOR_WIDTH,
    },
  } as const;
}
