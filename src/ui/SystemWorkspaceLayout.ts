const BOTTOM_REVEAL_PADDING = 16;
const EMPTY_STATE_MESSAGE_HEIGHT = 24;
const STAFF_CANDIDATE_COLUMN_COUNT = 3;
const STAFF_CANDIDATE_COLUMN_GAP = 16;
const STAFF_CANDIDATE_CARD_HEIGHT = 88;
const STAFF_CANDIDATE_ROW_PITCH = 104;
const STAFF_RESEARCHER_ROW_PITCH = 98;
const STAFF_RESEARCHER_ACTION_GAP = 8;
const STAFF_RESEARCHER_ACTION_RIGHT_INSET = 10;
const STAFF_RESEARCHER_MOVE_ACTION_WIDTH = 72;
const STAFF_RESEARCHER_DISMISS_ACTION_WIDTH = 72;

export const MANAGEMENT_CONTENT_ORIGIN_X = 56;
export const SYSTEM_WORKSPACE_CONTENT_INSET = 18;
export const BOTTOM_WORKSPACE_HEADER_HEIGHT = 40;
export const DEFAULT_SYSTEM_WORKSPACE_HEADER_HEIGHT = 64;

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

const BOTTOM_SYSTEM_WORKSPACE_HEADER_LAYOUT = {
  headerHeight: BOTTOM_WORKSPACE_HEADER_HEIGHT,
  iconTileTopInset: 8,
  iconTileSize: 23,
  iconTileRadius: 6,
  iconSize: 12,
  titleLeftInset: 53,
  titleTopInset: 13,
  titleFontSize: 10.5,
  closeCenterTopInset: 20,
  closeButtonSize: 28,
  showContextBand: false,
} as const;

export function getSystemWorkspaceHeaderLayout(menu: string) {
  if (menu === 'facility') return BOTTOM_SYSTEM_WORKSPACE_HEADER_LAYOUT;
  if (menu === 'model') return MODEL_SYSTEM_WORKSPACE_HEADER_LAYOUT;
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
  columnGap = 32,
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

export interface FacilityWorkspaceLayoutInput {
  readonly facilityTemplateCount: number;
  readonly releasableFacilityCount: number;
  readonly hasSelectedItem: boolean;
  readonly purchasableItemCount: number;
}

export function createFacilityWorkspaceLayout(input: FacilityWorkspaceLayoutInput) {
  let cursor = 0;
  const facilityTitle = cursor;
  cursor += 30;
  const facilityCardsTop = cursor;
  cursor += rows(input.facilityTemplateCount, 3) * 92 + 12;

  const operatingTitle = input.releasableFacilityCount > 0 ? cursor : null;
  const operatingCardsTop = input.releasableFacilityCount > 0 ? cursor + 30 : null;
  if (operatingCardsTop !== null) cursor = operatingCardsTop + rows(input.releasableFacilityCount, 3) * 76 + 12;

  const selectedCardTop = input.hasSelectedItem ? cursor : null;
  if (selectedCardTop !== null) cursor += 74;

  const purchaseTitle = cursor;
  cursor += 30;
  const purchaseCardsTop = cursor;
  const purchaseBottom = input.purchasableItemCount > 0
    ? purchaseCardsTop + (rows(input.purchasableItemCount, 3) - 1) * 82 + 66
    : purchaseCardsTop;

  return {
    facilityTitle,
    facilityCardsTop,
    operatingTitle,
    operatingCardsTop,
    selectedCardTop,
    purchaseTitle,
    purchaseCardsTop,
    contentHeight: purchaseBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

export interface StaffWorkspaceLayoutInput {
  readonly candidateCount: number;
  readonly researcherCount: number;
}

export function createStaffWorkspaceLayout(input: StaffWorkspaceLayoutInput) {
  const candidateRows = Math.max(1, rows(input.candidateCount, STAFF_CANDIDATE_COLUMN_COUNT));
  const candidateCardsTop = 30;
  const researcherTitle = candidateCardsTop + candidateRows * STAFF_CANDIDATE_ROW_PITCH + 14;
  const researcherCardsTop = researcherTitle + 30;
  const researcherBottom = input.researcherCount > 0
    ? researcherCardsTop + (input.researcherCount - 1) * STAFF_RESEARCHER_ROW_PITCH + 82
    : researcherCardsTop + 12 + EMPTY_STATE_MESSAGE_HEIGHT;

  return {
    candidateColumnCount: STAFF_CANDIDATE_COLUMN_COUNT,
    candidateColumnGap: STAFF_CANDIDATE_COLUMN_GAP,
    candidateRows,
    candidateCardsTop,
    candidateCardHeight: STAFF_CANDIDATE_CARD_HEIGHT,
    candidateRowPitch: STAFF_CANDIDATE_ROW_PITCH,
    researcherTitle,
    researcherCardsTop,
    researcherRowPitch: STAFF_RESEARCHER_ROW_PITCH,
    contentHeight: researcherBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

export function getStaffResearcherActionLayout(cardLeft: number, cardWidth: number) {
  const cardRight = cardLeft + cardWidth;
  const dismissRight = cardRight - STAFF_RESEARCHER_ACTION_RIGHT_INSET;
  const dismissLeft = dismissRight - STAFF_RESEARCHER_DISMISS_ACTION_WIDTH;
  const moveRight = dismissLeft - STAFF_RESEARCHER_ACTION_GAP;

  return {
    move: {
      centerX: moveRight - STAFF_RESEARCHER_MOVE_ACTION_WIDTH / 2,
      width: STAFF_RESEARCHER_MOVE_ACTION_WIDTH,
    },
    dismiss: {
      centerX: dismissRight - STAFF_RESEARCHER_DISMISS_ACTION_WIDTH / 2,
      width: STAFF_RESEARCHER_DISMISS_ACTION_WIDTH,
    },
  } as const;
}

function rows(count: number, columns: number): number {
  return Math.ceil(count / columns);
}
