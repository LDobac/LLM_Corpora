import { describe, expect, it } from 'vitest';
import {
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_HEADER_BOTTOM,
  MANAGEMENT_HEADER_Y,
  MANAGEMENT_TAB_BOTTOM,
  MANAGEMENT_VIEWPORT_BOTTOM,
  MANAGEMENT_VIEWPORT_HEIGHT,
  MANAGEMENT_VIEWPORT_TOP,
  MANAGEMENT_SCROLL_STEP,
  getManagementScrollIndicator,
  getManagementScrollLimit,
  doesManagementControlIntersectViewport,
} from './ManagementLayout';

describe('management panel layout', () => {
  it('keeps the active section title below every tab and above scrolling content', () => {
    expect(MANAGEMENT_TAB_BOTTOM).toBeLessThan(MANAGEMENT_HEADER_Y);
    expect(MANAGEMENT_HEADER_BOTTOM).toBeLessThanOrEqual(MANAGEMENT_VIEWPORT_TOP);
    expect(MANAGEMENT_CONTENT_START_Y).toBeGreaterThanOrEqual(MANAGEMENT_VIEWPORT_TOP);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_CONTENT_START_Y, 28)).toBe(true);
  });

  it('renders controls as soon as any part intersects the content viewport', () => {
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_TOP + 14, 28)).toBe(true);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_TOP - 13, 28)).toBe(true);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_TOP - 14, 28)).toBe(false);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_BOTTOM - 14, 28)).toBe(true);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_BOTTOM + 13, 28)).toBe(true);
    expect(doesManagementControlIntersectViewport(MANAGEMENT_VIEWPORT_BOTTOM + 14, 28)).toBe(false);
  });

  it('derives the scroll range from the reduced viewport height', () => {
    expect(MANAGEMENT_SCROLL_STEP).toBe(96);
    expect(getManagementScrollLimit(MANAGEMENT_VIEWPORT_HEIGHT - 1)).toBe(0);
    expect(getManagementScrollLimit(MANAGEMENT_VIEWPORT_HEIGHT + 80)).toBe(80);
  });

  it('projects a proportional scroll thumb and hides it for short content', () => {
    expect(getManagementScrollIndicator(MANAGEMENT_VIEWPORT_HEIGHT, 0)).toBeNull();

    const top = getManagementScrollIndicator(MANAGEMENT_VIEWPORT_HEIGHT * 2, 0);
    const middle = getManagementScrollIndicator(MANAGEMENT_VIEWPORT_HEIGHT * 2, MANAGEMENT_VIEWPORT_HEIGHT / 2);
    const bottom = getManagementScrollIndicator(MANAGEMENT_VIEWPORT_HEIGHT * 2, MANAGEMENT_VIEWPORT_HEIGHT);

    expect(top).toMatchObject({ canScrollUp: false, canScrollDown: true });
    expect(middle).toMatchObject({ canScrollUp: true, canScrollDown: true });
    expect(bottom).toMatchObject({ canScrollUp: true, canScrollDown: false });
    expect(middle!.thumbTop).toBe((top!.thumbTop + bottom!.thumbTop) / 2);
    expect(top!.thumbHeight).toBe(bottom!.thumbHeight);
  });

  it('uses the reduced viewport supplied by a bottom-dock workspace', () => {
    const viewport = { top: 488, bottom: 634, height: 146 } as const;

    expect(doesManagementControlIntersectViewport(502, 28, viewport)).toBe(true);
    expect(doesManagementControlIntersectViewport(475, 28, viewport)).toBe(true);
    expect(doesManagementControlIntersectViewport(474, 28, viewport)).toBe(false);
    expect(getManagementScrollLimit(246, viewport.height)).toBe(100);
    expect(getManagementScrollIndicator(292, 146, viewport)).toMatchObject({
      trackTop: 496,
      trackHeight: 130,
      canScrollUp: true,
      canScrollDown: false,
    });
  });
});
