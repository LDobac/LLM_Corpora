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
  isManagementControlFullyVisible,
} from './ManagementLayout';

describe('management panel layout', () => {
  it('keeps the active section title below every tab and above scrolling content', () => {
    expect(MANAGEMENT_TAB_BOTTOM).toBeLessThan(MANAGEMENT_HEADER_Y);
    expect(MANAGEMENT_HEADER_BOTTOM).toBeLessThanOrEqual(MANAGEMENT_VIEWPORT_TOP);
    expect(MANAGEMENT_CONTENT_START_Y).toBeGreaterThanOrEqual(MANAGEMENT_VIEWPORT_TOP);
    expect(isManagementControlFullyVisible(MANAGEMENT_CONTENT_START_Y, 28)).toBe(true);
  });

  it('clips controls against the actual content viewport', () => {
    expect(isManagementControlFullyVisible(MANAGEMENT_VIEWPORT_TOP + 14, 28)).toBe(true);
    expect(isManagementControlFullyVisible(MANAGEMENT_VIEWPORT_TOP + 13, 28)).toBe(false);
    expect(isManagementControlFullyVisible(MANAGEMENT_VIEWPORT_BOTTOM - 14, 28)).toBe(true);
    expect(isManagementControlFullyVisible(MANAGEMENT_VIEWPORT_BOTTOM - 13, 28)).toBe(false);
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
});
