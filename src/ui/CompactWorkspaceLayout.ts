import {
  MANAGEMENT_CONTENT_ORIGIN_X,
  SYSTEM_WORKSPACE_CONTENT_INSET,
} from './SystemWorkspaceLayout';

export const COMPACT_WORKSPACE_SCREEN_RATIO = 0.5;
export const COMPACT_WORKSPACE_CONTENT_GAP = 16;
export const RESEARCH_INSPECTOR_LAYOUT = {
  widthRatio: 0.4,
  minimumWidth: 240,
  maximumWidth: 310,
} as const;
export const RESEARCH_INSPECTOR_FLOW_LAYOUT = {
  titleTopOffset: 36,
  minimumDescriptionTopOffset: 82,
  titleDescriptionGap: 8,
  minimumDividerTopOffset: 132,
  descriptionDividerGap: 12,
} as const;
export const RESEARCH_INSPECTOR_DETAILS_LAYOUT = {
  footerHeight: 100,
  detailsBottomPadding: 8,
  wheelStep: 48,
  progressLabelBottomInset: 92,
  progressBarBottomInset: 75,
  actionTopBottomInset: 50,
  actionCenterBottomInset: 30,
  actionHeight: 40,
} as const;

export const OVERVIEW_WORKSPACE_LAYOUT = {
  chartHeight: 202,
  statusHeight: 168,
  statusSummaryTopOffset: 42,
  statusSummaryHeight: 74,
  statusOperatingTopOffset: 124,
  statusOperatingHeight: 38,
  riskHeight: 124,
  sectionGap: 16,
  cashFlowTitleGap: 20,
  cashFlowTitleHeight: 24,
  cashFlowRowPitch: 54,
  cashFlowRowHeight: 42,
  bottomRevealPadding: 16,
} as const;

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

export function getCompactWorkspaceBounds(workspace: WorkspaceBounds, screenWidth: number): WorkspaceBounds {
  const width = Math.min(workspace.width, screenWidth * COMPACT_WORKSPACE_SCREEN_RATIO);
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
  const twoColumnWidth = (contentWidth - COMPACT_WORKSPACE_CONTENT_GAP) / 2;
  const overviewStatusTopOffset = OVERVIEW_WORKSPACE_LAYOUT.chartHeight + OVERVIEW_WORKSPACE_LAYOUT.sectionGap;
  const riskTopOffset = overviewStatusTopOffset
    + OVERVIEW_WORKSPACE_LAYOUT.statusHeight
    + OVERVIEW_WORKSPACE_LAYOUT.sectionGap;
  const cashFlowTitleTopOffset = riskTopOffset
    + OVERVIEW_WORKSPACE_LAYOUT.riskHeight
    + OVERVIEW_WORKSPACE_LAYOUT.cashFlowTitleGap;
  const cashFlowRowsTopOffset = cashFlowTitleTopOffset + OVERVIEW_WORKSPACE_LAYOUT.cashFlowTitleHeight + 6;
  const inspectorWidth = Math.min(
    RESEARCH_INSPECTOR_LAYOUT.maximumWidth,
    Math.max(RESEARCH_INSPECTOR_LAYOUT.minimumWidth, Math.round(workspaceWidth * RESEARCH_INSPECTOR_LAYOUT.widthRatio)),
  );

  return {
    contentLeft,
    contentWidth,
    contentRight: contentLeft + contentWidth,
    overviewChart: {
      left: contentLeft,
      width: contentWidth,
      topOffset: 0,
      height: OVERVIEW_WORKSPACE_LAYOUT.chartHeight,
    },
    overviewStatus: {
      left: contentLeft,
      width: contentWidth,
      topOffset: overviewStatusTopOffset,
      height: OVERVIEW_WORKSPACE_LAYOUT.statusHeight,
      summaryTopOffset: OVERVIEW_WORKSPACE_LAYOUT.statusSummaryTopOffset,
      summaryHeight: OVERVIEW_WORKSPACE_LAYOUT.statusSummaryHeight,
      operatingTopOffset: OVERVIEW_WORKSPACE_LAYOUT.statusOperatingTopOffset,
      operatingHeight: OVERVIEW_WORKSPACE_LAYOUT.statusOperatingHeight,
    },
    riskTopOffset,
    cashFlowTitleTopOffset,
    cashFlowRowsTopOffset,
    cashFlowRowPitch: OVERVIEW_WORKSPACE_LAYOUT.cashFlowRowPitch,
    twoColumns: [
      { left: contentLeft, width: twoColumnWidth },
      { left: contentLeft + twoColumnWidth + COMPACT_WORKSPACE_CONTENT_GAP, width: twoColumnWidth },
    ],
    research: {
      treeWidth: workspaceWidth - inspectorWidth,
      inspectorWidth,
    },
  } as const;
}

export function getResearchInspectorFlowLayout(titleHeight: number, descriptionHeight: number) {
  const descriptionTopOffset = Math.max(
    RESEARCH_INSPECTOR_FLOW_LAYOUT.minimumDescriptionTopOffset,
    RESEARCH_INSPECTOR_FLOW_LAYOUT.titleTopOffset + titleHeight + RESEARCH_INSPECTOR_FLOW_LAYOUT.titleDescriptionGap,
  );
  return {
    titleTopOffset: RESEARCH_INSPECTOR_FLOW_LAYOUT.titleTopOffset,
    titleDescriptionGap: RESEARCH_INSPECTOR_FLOW_LAYOUT.titleDescriptionGap,
    descriptionTopOffset,
    descriptionDividerGap: RESEARCH_INSPECTOR_FLOW_LAYOUT.descriptionDividerGap,
    dividerTopOffset: Math.max(
      RESEARCH_INSPECTOR_FLOW_LAYOUT.minimumDividerTopOffset,
      descriptionTopOffset + descriptionHeight + RESEARCH_INSPECTOR_FLOW_LAYOUT.descriptionDividerGap,
    ),
  } as const;
}

export function getResearchInspectorDetailsLayout(inspectorHeight: number) {
  const detailsHeight = Math.max(0, inspectorHeight - RESEARCH_INSPECTOR_DETAILS_LAYOUT.footerHeight);
  return {
    detailsTopOffset: 0,
    detailsHeight,
    detailsBottomOffset: detailsHeight,
    detailsBottomPadding: RESEARCH_INSPECTOR_DETAILS_LAYOUT.detailsBottomPadding,
    footerTopOffset: detailsHeight,
    progressLabelTopOffset: inspectorHeight - RESEARCH_INSPECTOR_DETAILS_LAYOUT.progressLabelBottomInset,
    progressBarTopOffset: inspectorHeight - RESEARCH_INSPECTOR_DETAILS_LAYOUT.progressBarBottomInset,
    actionTopOffset: inspectorHeight - RESEARCH_INSPECTOR_DETAILS_LAYOUT.actionTopBottomInset,
    actionCenterOffset: inspectorHeight - RESEARCH_INSPECTOR_DETAILS_LAYOUT.actionCenterBottomInset,
    actionHeight: RESEARCH_INSPECTOR_DETAILS_LAYOUT.actionHeight,
  } as const;
}

export function getResearchInspectorScrollLimit(
  contentBottomOffset: number,
  viewportHeight: number,
): number {
  return Math.max(
    0,
    contentBottomOffset + RESEARCH_INSPECTOR_DETAILS_LAYOUT.detailsBottomPadding - viewportHeight,
  );
}

export function getResearchInspectorScrollOffsetAfterWheel(
  currentOffset: number,
  wheelDeltaY: number,
  maximumOffset: number,
): number {
  const nextOffset = currentOffset
    + Math.sign(wheelDeltaY) * RESEARCH_INSPECTOR_DETAILS_LAYOUT.wheelStep;
  return Math.min(Math.max(0, maximumOffset), Math.max(0, nextOffset));
}

const FINANCE_HISTORY_FIELD_WEIGHTS = [0.17, 0.19, 0.19, 0.21, 0.24] as const;
const FINANCE_HISTORY_HORIZONTAL_INSET = 18;

export function getFinanceHistoryRowLayout(contentLeft: number, contentWidth: number) {
  const usableLeft = contentLeft + FINANCE_HISTORY_HORIZONTAL_INSET;
  const usableWidth = contentWidth - FINANCE_HISTORY_HORIZONTAL_INSET * 2;
  let cursor = usableLeft;
  return FINANCE_HISTORY_FIELD_WEIGHTS.map((weight, index) => {
    const width = index === FINANCE_HISTORY_FIELD_WEIGHTS.length - 1
      ? usableLeft + usableWidth - cursor
      : usableWidth * weight;
    const field = { left: cursor, width } as const;
    cursor += width;
    return field;
  });
}

export function getOverviewWorkspaceContentHeight(historyRowCount: number): number {
  const layout = getCompactWorkspaceContentLayout(640);
  if (historyRowCount <= 0) return layout.cashFlowRowsTopOffset + OVERVIEW_WORKSPACE_LAYOUT.bottomRevealPadding;
  return layout.cashFlowRowsTopOffset
    + (historyRowCount - 1) * layout.cashFlowRowPitch
    + OVERVIEW_WORKSPACE_LAYOUT.cashFlowRowHeight
    + OVERVIEW_WORKSPACE_LAYOUT.bottomRevealPadding;
}
