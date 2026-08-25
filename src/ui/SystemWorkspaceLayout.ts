const BOTTOM_REVEAL_PADDING = 16;

export const MANAGEMENT_CONTENT_ORIGIN_X = 56;
export const SYSTEM_WORKSPACE_CONTENT_INSET = 18;
export const DEFAULT_SYSTEM_WORKSPACE_HEADER_HEIGHT = 64;
export const SYSTEM_WORKSPACE_COLUMN_GAP = 16;
export const FACILITY_WORKSPACE_MIN_COLUMN_WIDTH = 360;
export const CAMPAIGN_WORKSPACE_MIN_COLUMN_WIDTH = 320;

export const FACILITY_CONTRACT_CARD_LAYOUT = {
  cardHeight: 88,
  rowPitch: 104,
  previewLeftInset: 8,
  previewTopInset: 14,
  previewWidth: 76,
  previewHeight: 60,
  titleTopInset: 9,
  detailsTopInset: 31,
  detailsHeight: 48,
  bottomInset: 8,
  actionCenterTopInset: 44,
} as const;

const CAMPAIGN_WORKSPACE_LAYOUT = {
  maximumColumns: 2,
  activeCardHeight: 62,
  catalogTitleTopOffset: 80,
  cardsTopOffset: 110,
  rowPitch: 106,
  cardHeight: 90,
} as const;

const DEFAULT_SYSTEM_WORKSPACE_HEADER_LAYOUT = {
  headerHeight: DEFAULT_SYSTEM_WORKSPACE_HEADER_HEIGHT,
  iconTileTopInset: 13,
  iconTileSize: 46,
  iconTileRadius: 12,
  iconSize: 24,
  titleLeftInset: 78,
  titleTopInset: 22,
  titleFontSize: 21,
  closeCenterTopInset: 32,
  closeButtonSize: 36,
  showContextBand: true,
} as const;

const MODEL_SYSTEM_WORKSPACE_HEADER_LAYOUT = {
  ...DEFAULT_SYSTEM_WORKSPACE_HEADER_LAYOUT,
  showContextBand: false,
} as const;

export function getSystemWorkspaceHeaderLayout(menu: string) {
  if (menu === 'model' || menu === 'facility') return MODEL_SYSTEM_WORKSPACE_HEADER_LAYOUT;
  return DEFAULT_SYSTEM_WORKSPACE_HEADER_LAYOUT;
}

export interface SystemWorkspaceHorizontalBounds {
  readonly x: number;
  readonly width: number;
}

export function getSystemWorkspaceInnerLayout(workspace: SystemWorkspaceHorizontalBounds) {
  const titleIconLeft = workspace.x + SYSTEM_WORKSPACE_CONTENT_INSET;
  return {
    titleIconLeft,
    contextBand: {
      x: titleIconLeft,
      width: workspace.width - SYSTEM_WORKSPACE_CONTENT_INSET * 2,
    },
    contentContainerX: titleIconLeft - MANAGEMENT_CONTENT_ORIGIN_X,
  } as const;
}

export function getSystemWorkspaceContentGrid(
  workspaceWidth: number,
  columnCount: number,
  columnGap = SYSTEM_WORKSPACE_COLUMN_GAP,
) {
  const contentWidth = workspaceWidth - SYSTEM_WORKSPACE_CONTENT_INSET * 2;
  const columnWidth = (contentWidth - columnGap * (columnCount - 1)) / columnCount;
  return {
    contentWidth,
    columns: Array.from({ length: columnCount }, (_, index) => ({
      left: MANAGEMENT_CONTENT_ORIGIN_X + index * (columnWidth + columnGap),
      width: columnWidth,
    })),
  } as const;
}

export function getResponsiveWorkspaceColumnCount(
  workspaceWidth: number,
  maximumColumns: number,
  minimumColumnWidth: number,
  columnGap = SYSTEM_WORKSPACE_COLUMN_GAP,
): number {
  const contentWidth = workspaceWidth - SYSTEM_WORKSPACE_CONTENT_INSET * 2;
  const fittingColumns = Math.floor((contentWidth + columnGap) / (minimumColumnWidth + columnGap));
  return Math.max(1, Math.min(maximumColumns, fittingColumns));
}

export function createCampaignWorkspaceLayout(workspaceWidth: number, itemCount: number) {
  const columnCount = getResponsiveWorkspaceColumnCount(
    workspaceWidth,
    CAMPAIGN_WORKSPACE_LAYOUT.maximumColumns,
    CAMPAIGN_WORKSPACE_MIN_COLUMN_WIDTH,
  );
  const rowCount = rows(itemCount, columnCount);
  const cardsBottom = rowCount === 0
    ? CAMPAIGN_WORKSPACE_LAYOUT.cardsTopOffset
    : CAMPAIGN_WORKSPACE_LAYOUT.cardsTopOffset
      + (rowCount - 1) * CAMPAIGN_WORKSPACE_LAYOUT.rowPitch
      + CAMPAIGN_WORKSPACE_LAYOUT.cardHeight;
  return {
    ...CAMPAIGN_WORKSPACE_LAYOUT,
    columnCount,
    rowCount,
    contentHeight: cardsBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

export function getCampaignActiveSummaryLayout(cardLeft: number, cardWidth: number) {
  const actionWidth = 132;
  const actionRight = cardLeft + cardWidth - 10;
  const actionLeft = actionRight - actionWidth;
  const bonusWidth = 148;
  const bonusRight = actionLeft - 14;
  const bonusLeft = bonusRight - bonusWidth;
  const summaryLeft = cardLeft + 18;
  return {
    summary: { left: summaryLeft, width: bonusLeft - summaryLeft },
    bonus: { left: bonusLeft, width: bonusWidth },
    action: {
      left: actionLeft,
      right: actionRight,
      centerX: actionLeft + actionWidth / 2,
      width: actionWidth,
    },
  } as const;
}

export interface FacilityWorkspaceLayoutInput {
  readonly facilityTemplateCount: number;
  readonly purchasableItemCount: number;
  readonly columnCount: number;
}

export function createFacilityWorkspaceLayout(input: FacilityWorkspaceLayoutInput) {
  let cursor = 0;
  const purchaseTitle = cursor;
  cursor += 30;
  const purchaseCardsTop = cursor;
  const purchaseRowCount = rows(input.purchasableItemCount, input.columnCount);
  cursor = purchaseCardsTop
    + (purchaseRowCount > 0 ? (purchaseRowCount - 1) * 82 + 66 : 0)
    + 12;

  const facilityTitle = cursor;
  cursor += 30;
  const facilityCardsTop = cursor;
  const facilityRowCount = rows(input.facilityTemplateCount, input.columnCount);
  const facilityBottom = facilityCardsTop
    + (facilityRowCount > 0
      ? (facilityRowCount - 1) * FACILITY_CONTRACT_CARD_LAYOUT.rowPitch
        + FACILITY_CONTRACT_CARD_LAYOUT.cardHeight
      : 0);

  return {
    facilityTitle,
    facilityCardsTop,
    purchaseTitle,
    purchaseCardsTop,
    contentHeight: facilityBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

function rows(count: number, columns: number): number {
  return Math.ceil(count / columns);
}
