export const MANAGEMENT_TAB_FIRST_Y = 84;
export const MANAGEMENT_TAB_ROW_GAP = 34;
export const MANAGEMENT_TAB_HEIGHT = 26;
export const MANAGEMENT_TAB_ROWS = 3;
export const MANAGEMENT_TAB_BOTTOM = MANAGEMENT_TAB_FIRST_Y
  + (MANAGEMENT_TAB_ROWS - 1) * MANAGEMENT_TAB_ROW_GAP
  + MANAGEMENT_TAB_HEIGHT / 2;

export const MANAGEMENT_HEADER_Y = 174;
export const MANAGEMENT_HEADER_BOTTOM = 199;
export const MANAGEMENT_VIEWPORT_TOP = 218;
export const MANAGEMENT_VIEWPORT_BOTTOM = 622;
export const MANAGEMENT_VIEWPORT_HEIGHT = MANAGEMENT_VIEWPORT_BOTTOM - MANAGEMENT_VIEWPORT_TOP;
export const MANAGEMENT_CONTENT_START_Y = 234;
export const MANAGEMENT_SCROLL_STEP = 96;

export function isManagementControlFullyVisible(y: number, height: number): boolean {
  return y - height / 2 >= MANAGEMENT_VIEWPORT_TOP && y + height / 2 <= MANAGEMENT_VIEWPORT_BOTTOM;
}

export function getManagementScrollLimit(contentHeight: number): number {
  return Math.max(0, contentHeight - MANAGEMENT_VIEWPORT_HEIGHT);
}
