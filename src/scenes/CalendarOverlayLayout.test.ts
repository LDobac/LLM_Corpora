import { describe, expect, it } from 'vitest';
import { CALENDAR_OVERLAY_SPACING, getCalendarOverlayLayout } from './CalendarOverlayLayout';

const OVERLAY_BOUNDS = { x: 88, y: 78, width: 330, height: 348 } as const;

describe('calendar overlay layout', () => {
  it('keeps the month title as the only header row above the weekdays', () => {
    const layout = getCalendarOverlayLayout(OVERLAY_BOUNDS, 4);

    expect(CALENDAR_OVERLAY_SPACING).not.toHaveProperty('subtitleTopInset');
    expect(layout).not.toHaveProperty('subtitleX');
    expect(layout).not.toHaveProperty('subtitleY');
  });

  it('keeps a readable gap between weekday labels and the first date row', () => {
    const layout = getCalendarOverlayLayout(OVERLAY_BOUNDS, 4);

    expect(layout.dayRowCenters[0]! - layout.weekdayY).toBeGreaterThanOrEqual(24);
    expect(layout.dayTextY(0) - layout.weekdayY).toBeGreaterThanOrEqual(18);
  });

  it.each([4, 5, 6])('distributes %i occupied weeks evenly between the weekdays and legend', (occupiedWeekCount) => {
    const layout = getCalendarOverlayLayout(OVERLAY_BOUNDS, occupiedWeekCount);
    const verticalAnchors = [layout.weekdayY, ...layout.dayRowCenters, layout.legendY];
    const gaps = verticalAnchors.slice(1).map((center, index) => center - verticalAnchors[index]!);

    expect(layout.dayRowCenters).toHaveLength(occupiedWeekCount);
    expect(layout.dayRowCenters[0]).toBe(layout.dateAreaTop);
    expect(layout.dayRowCenters.at(-1)).toBe(layout.dateAreaBottom);
    expect(gaps.every((gap) => Math.abs(gap - gaps[0]!) < 0.001)).toBe(true);
  });

  it('uses the full vertical space while keeping the dates clear of the legend', () => {
    const fourWeekMonth = getCalendarOverlayLayout(OVERLAY_BOUNDS, 4);
    const sixWeekMonth = getCalendarOverlayLayout(OVERLAY_BOUNDS, 6);

    expect(fourWeekMonth.dateAreaTop).toBeGreaterThan(sixWeekMonth.dateAreaTop);
    expect(fourWeekMonth.dateAreaBottom).toBeLessThan(sixWeekMonth.dateAreaBottom);
    for (const occupiedWeekCount of [4, 5, 6]) {
      const layout = getCalendarOverlayLayout(OVERLAY_BOUNDS, occupiedWeekCount);
      expect(layout.legendY - layout.eventMarkerY(occupiedWeekCount - 1)).toBeGreaterThanOrEqual(24);
    }
    expect(fourWeekMonth.legendY).toBeLessThan(OVERLAY_BOUNDS.y + OVERLAY_BOUNDS.height);
  });

  it('places previous and next month controls below the legend', () => {
    const layout = getCalendarOverlayLayout(OVERLAY_BOUNDS, 5);

    expect(layout.navigationY).toBeGreaterThan(layout.legendY);
    expect(layout.previousMonthX).toBeLessThan(layout.nextMonthX);
    expect(layout.navigationY).toBeLessThan(OVERLAY_BOUNDS.y + OVERLAY_BOUNDS.height);
  });
});
