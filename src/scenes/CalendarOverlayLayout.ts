const DAYS_PER_WEEK = 7;
const MAX_CALENDAR_WEEK_COUNT = 6;

export const CALENDAR_OVERLAY_SPACING = {
  contentHorizontalInset: 18,
  titleTopInset: 14,
  weekdayCenterTopInset: 60,
  legendBottomInset: 54,
  navigationBottomInset: 18,
  navigationHorizontalInset: 78,
  dayHighlightHorizontalInset: 3,
  dayHighlightHeight: 25,
  dayTextCenterOffset: -6,
  eventMarkerCenterOffset: 7,
  legendStartInset: 69,
  legendItemGap: 88,
} as const;

export interface CalendarOverlayBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Pure geometry for keeping the compact calendar balanced inside its overlay surface. */
export function getCalendarOverlayLayout(bounds: CalendarOverlayBounds, occupiedWeekCount: number) {
  if (!Number.isInteger(occupiedWeekCount) || occupiedWeekCount < 2 || occupiedWeekCount > MAX_CALENDAR_WEEK_COUNT) {
    throw new Error('Calendar overlay requires between two and six occupied weeks.');
  }

  const spacing = CALENDAR_OVERLAY_SPACING;
  const contentX = bounds.x + spacing.contentHorizontalInset;
  const weekdayY = bounds.y + spacing.weekdayCenterTopInset;
  const legendY = bounds.y + bounds.height - spacing.legendBottomInset;
  const navigationY = bounds.y + bounds.height - spacing.navigationBottomInset;
  const rowGap = (legendY - weekdayY) / (occupiedWeekCount + 1);
  const dayRowCenters = Array.from(
    { length: occupiedWeekCount },
    (_, row) => weekdayY + (row + 1) * rowGap,
  );
  const dateAreaTop = requiredRowCenter(dayRowCenters, 0);
  const dateAreaBottom = requiredRowCenter(dayRowCenters, occupiedWeekCount - 1);
  const cellWidth = (bounds.width - spacing.contentHorizontalInset * 2) / DAYS_PER_WEEK;

  return {
    titleX: contentX,
    titleY: bounds.y + spacing.titleTopInset,
    weekdayY,
    gridX: contentX,
    cellWidth,
    dayHighlightWidth: cellWidth - spacing.dayHighlightHorizontalInset * 2,
    dayHighlightHeight: spacing.dayHighlightHeight,
    dateAreaTop,
    dateAreaBottom,
    dayRowCenters,
    dayTextY: (row: number) => requiredRowCenter(dayRowCenters, row) + spacing.dayTextCenterOffset,
    eventMarkerY: (row: number) => requiredRowCenter(dayRowCenters, row) + spacing.eventMarkerCenterOffset,
    legendStartX: bounds.x + spacing.legendStartInset,
    legendItemGap: spacing.legendItemGap,
    legendY,
    navigationY,
    previousMonthX: bounds.x + spacing.navigationHorizontalInset,
    nextMonthX: bounds.x + bounds.width - spacing.navigationHorizontalInset,
  } as const;
}

function requiredRowCenter(dayRowCenters: readonly number[], row: number): number {
  const center = dayRowCenters[row];
  if (center === undefined) throw new Error('Calendar overlay row is outside the occupied date area.');
  return center;
}
