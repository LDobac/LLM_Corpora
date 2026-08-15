import { describe, expect, it } from 'vitest';
import {
  MANAGEMENT_CONTENT_START_Y,
  MANAGEMENT_VIEWPORT_BOTTOM,
  getManagementScrollLimit,
} from '../scenes/ManagementLayout';
import { createFacilityWorkspaceLayout, createServerWorkspaceLayout } from './SystemWorkspaceLayout';

function bottomAtMaximumScroll(contentHeight: number, itemBottomOffset: number): number {
  return MANAGEMENT_CONTENT_START_Y - getManagementScrollLimit(contentHeight) + itemBottomOffset;
}

describe('system workspace content layout', () => {
  it('keeps the last installed-server remove action reachable in a dense server workspace', () => {
    const layout = createServerWorkspaceLayout({
      rackTemplateCount: 4,
      serverTemplateCount: 9,
      inventoryRackCount: 1,
      placedRackCount: 1,
      looseServerCount: 1,
      installedServerCount: 1,
    });
    const lastCardBottom = layout.installedServerCardsTop + 52;

    expect(bottomAtMaximumScroll(layout.contentHeight, lastCardBottom)).toBeLessThanOrEqual(MANAGEMENT_VIEWPORT_BOTTOM);
    expect(bottomAtMaximumScroll(layout.contentHeight, lastCardBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });

  it('keeps the last inventory sale action reachable in a dense facility workspace', () => {
    const layout = createFacilityWorkspaceLayout({
      facilityTemplateCount: 6,
      releasableFacilityCount: 2,
      hasSelectedItem: true,
      purchasableItemCount: 12,
      inventoryItemCount: 4,
    });
    const lastRowBottom = layout.inventoryCardsTop + (Math.ceil(4 / 3) - 1) * 72 + 58;

    expect(bottomAtMaximumScroll(layout.contentHeight, lastRowBottom)).toBe(MANAGEMENT_VIEWPORT_BOTTOM);
  });
});
