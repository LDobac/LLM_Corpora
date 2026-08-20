const BOTTOM_REVEAL_PADDING = 16;
const EMPTY_STATE_MESSAGE_HEIGHT = 24;
const FACILITY_EMPTY_STATE_TOP_INSET = 10;
const SERVER_EMPTY_STATE_TOP_INSET = 12;
const STAFF_CANDIDATE_COLUMN_COUNT = 3;
const STAFF_CANDIDATE_COLUMN_GAP = 16;
const STAFF_CANDIDATE_CARD_HEIGHT = 88;
const STAFF_CANDIDATE_ROW_PITCH = 104;
const STAFF_RESEARCHER_ROW_PITCH = 98;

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
  if (menu === 'servers' || menu === 'facility') return BOTTOM_SYSTEM_WORKSPACE_HEADER_LAYOUT;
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
  readonly inventoryItemCount: number;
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
  cursor += rows(input.purchasableItemCount, 3) * 82 + 12;

  const inventoryTitle = cursor;
  cursor += 30;
  const inventoryCardsTop = cursor;
  const inventoryBottom = input.inventoryItemCount > 0
    ? inventoryCardsTop + (rows(input.inventoryItemCount, 3) - 1) * 72 + 58
    : inventoryCardsTop + FACILITY_EMPTY_STATE_TOP_INSET + EMPTY_STATE_MESSAGE_HEIGHT;

  return {
    facilityTitle,
    facilityCardsTop,
    operatingTitle,
    operatingCardsTop,
    selectedCardTop,
    purchaseTitle,
    purchaseCardsTop,
    inventoryTitle,
    inventoryCardsTop,
    contentHeight: inventoryBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

export interface ServerWorkspaceLayoutInput {
  readonly rackTemplateCount: number;
  readonly serverTemplateCount: number;
  readonly inventoryRackCount: number;
  readonly placedRackCount: number;
  readonly looseServerCount: number;
  readonly installedServerCount: number;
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

export function createServerWorkspaceLayout(input: ServerWorkspaceLayoutInput) {
  let cursor = 0;
  const rackCatalogTitle = cursor;
  cursor += 30;
  const rackTemplateCardsTop = cursor;
  cursor += rows(input.rackTemplateCount, 4) * 96 + 12;

  const serverCatalogTitle = cursor;
  cursor += 30;
  const serverTemplateCardsTop = cursor;
  cursor += rows(input.serverTemplateCount, 3) * 100 + 12;

  const inventoryRackTitle = input.inventoryRackCount > 0 ? cursor : null;
  const inventoryRackCardsTop = input.inventoryRackCount > 0 ? cursor + 30 : null;
  if (inventoryRackCardsTop !== null) cursor = inventoryRackCardsTop + rows(input.inventoryRackCount, 3) * 66 + 12;

  const installationTitle = cursor;
  cursor += 30;
  const placedRackCardsTop = cursor;
  cursor += Math.max(1, rows(input.placedRackCount, 3)) * 76 + 8;

  const looseServerCardsTop = cursor;
  cursor += rows(input.looseServerCount, 3) * 66;
  const installedServerCardsTop = cursor;

  const lastCardBottom = input.installedServerCount > 0
    ? installedServerCardsTop + (rows(input.installedServerCount, 3) - 1) * 66 + 52
    : input.looseServerCount > 0
      ? looseServerCardsTop + (rows(input.looseServerCount, 3) - 1) * 66 + 52
      : input.placedRackCount > 0
        ? placedRackCardsTop + (rows(input.placedRackCount, 3) - 1) * 76 + 60
        : placedRackCardsTop + SERVER_EMPTY_STATE_TOP_INSET + EMPTY_STATE_MESSAGE_HEIGHT;

  return {
    rackCatalogTitle,
    rackTemplateCardsTop,
    serverCatalogTitle,
    serverTemplateCardsTop,
    inventoryRackTitle,
    inventoryRackCardsTop,
    installationTitle,
    placedRackCardsTop,
    looseServerCardsTop,
    installedServerCardsTop,
    contentHeight: lastCardBottom + BOTTOM_REVEAL_PADDING,
  } as const;
}

function rows(count: number, columns: number): number {
  return Math.ceil(count / columns);
}
