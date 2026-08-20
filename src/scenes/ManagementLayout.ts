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
export const MANAGEMENT_SCROLL_TRACK_INSET = 8;
export const MANAGEMENT_SCROLL_THUMB_MIN_HEIGHT = 44;

export interface ManagementViewport {
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
}

const DEFAULT_MANAGEMENT_VIEWPORT: ManagementViewport = {
  top: MANAGEMENT_VIEWPORT_TOP,
  bottom: MANAGEMENT_VIEWPORT_BOTTOM,
  height: MANAGEMENT_VIEWPORT_HEIGHT,
};

export function doesManagementControlIntersectViewport(
  y: number,
  height: number,
  viewport: ManagementViewport = DEFAULT_MANAGEMENT_VIEWPORT,
): boolean {
  return y + height / 2 > viewport.top && y - height / 2 < viewport.bottom;
}

export function getManagementScrollLimit(contentHeight: number, viewportHeight = MANAGEMENT_VIEWPORT_HEIGHT): number {
  return Math.max(0, contentHeight - viewportHeight);
}

export function getManagementScrollIndicator(
  contentHeight: number,
  scroll: number,
  viewport: ManagementViewport = DEFAULT_MANAGEMENT_VIEWPORT,
) {
  const scrollLimit = getManagementScrollLimit(contentHeight, viewport.height);
  if (scrollLimit === 0) return null;
  const trackTop = viewport.top + MANAGEMENT_SCROLL_TRACK_INSET;
  const trackHeight = viewport.height - MANAGEMENT_SCROLL_TRACK_INSET * 2;
  const thumbHeight = Math.max(MANAGEMENT_SCROLL_THUMB_MIN_HEIGHT, trackHeight * viewport.height / contentHeight);
  const clampedScroll = Math.min(scrollLimit, Math.max(0, scroll));
  const thumbTop = trackTop + (trackHeight - thumbHeight) * clampedScroll / scrollLimit;
  return {
    trackTop,
    trackHeight,
    thumbTop,
    thumbHeight,
    canScrollUp: clampedScroll > 0,
    canScrollDown: clampedScroll < scrollLimit,
  } as const;
}
