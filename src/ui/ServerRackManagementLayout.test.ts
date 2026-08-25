import { describe, expect, it } from 'vitest';
import {
  SERVER_RACK_RIGHT_LIST_LAYOUT,
  createServerRackPopupChromePresentation,
  createServerRackFrontLayout,
  createServerRackInspectorContentLayout,
  createServerRackPopupLayout,
  createServerRackRightListLayout,
  getAvailableServerRackStartUs,
  getServerRackDropCandidate,
  getServerRackDropPreviewSlots,
  getServerRackFrontViewport,
  getServerRackPopupOpenOverlayState,
  getServerRackListScrollOffsetAfterWheel,
  getServerRackListScrollOffsetPreservingPurchaseAnchor,
  getServerRackStartUAtPoint,
  shouldRenderServerRackInspectorPanel,
  validateServerRackPlacement,
  type ServerRackRightListLayoutEntryInput,
} from './ServerRackManagementLayout';

const rackBounds = { x: 20, y: 30, width: 300, height: 300 } as const;

describe('server rack popup layout', () => {
  it('fits between the status bar, left rail, and bottom-right SNS launcher', () => {
    const layout = createServerRackPopupLayout({
      statusBarBottom: 70,
      leftRailRight: 60,
      socialLauncherLeft: 1204,
      socialLauncherTop: 644,
    });

    expect(layout.panel).toEqual({ x: 72, y: 82, width: 1120, height: 550 });
    expect(layout.panel.x).toBeGreaterThan(60);
    expect(layout.panel.y).toBeGreaterThan(70);
    expect(layout.panel.x + layout.panel.width).toBeLessThan(1204);
    expect(layout.panel.y + layout.panel.height).toBeLessThan(644);
    expect(layout.rackViewport).toEqual({ x: 106, y: 196, width: 548, height: 260 });
    expect(layout.inspector).toEqual({ x: 94, y: 472, width: 572, height: 126 });
    expect(layout.rightListViewport).toEqual({ x: 696, y: 180, width: 464, height: 416 });
    expect({
      bodyTop: layout.bodyTop,
      dividerX: layout.dividerX,
      dividerBottom: layout.dividerBottom,
    }).toEqual({ bodyTop: 166, dividerX: 680, dividerBottom: 604 });
  });

  it('centers the rack front across the full left area while the inspector is hidden', () => {
    const layout = createServerRackPopupLayout({
      statusBarBottom: 70,
      leftRailRight: 60,
      socialLauncherLeft: 1204,
      socialLauncherTop: 644,
    });
    const hiddenInspectorViewport = getServerRackFrontViewport(layout, false);
    const visibleInspectorViewport = getServerRackFrontViewport(layout, true);
    const leftAreaTop = layout.rackViewport.y;
    const leftAreaBottom = layout.inspector.y + layout.inspector.height;

    expect(hiddenInspectorViewport).toEqual({ x: 106, y: 267, width: 548, height: 260 });
    expect(hiddenInspectorViewport.x + hiddenInspectorViewport.width / 2)
      .toBe(layout.inspector.x + layout.inspector.width / 2);
    expect(hiddenInspectorViewport.y + hiddenInspectorViewport.height / 2)
      .toBe((leftAreaTop + leftAreaBottom) / 2);
    expect(visibleInspectorViewport).toEqual(layout.rackViewport);
  });

  it('closes an open SNS feed before showing the popup while keeping the launcher available', () => {
    expect(getServerRackPopupOpenOverlayState({
      socialFeedState: 'open',
      socialFeedScrollOffset: 144,
    })).toEqual({
      socialFeedState: 'closed',
      socialFeedScrollOffset: 0,
    });
  });
});

describe('server rack front layout', () => {
  it.each([6, 12, 36, 60, 128])('projects every U exactly once for a %iU rack', (totalU) => {
    const layout = createServerRackFrontLayout({ totalU, bounds: rackBounds });

    expect(layout.slots).toHaveLength(totalU);
    expect(layout.slots.map((slot) => slot.u)).toEqual(
      Array.from({ length: totalU }, (_, index) => index + 1),
    );
    expect(new Set(layout.slots.map((slot) => slot.u)).size).toBe(totalU);
    expect(layout.columns.length).toBeGreaterThanOrEqual(1);
    expect(layout.slots.every((slot) => slot.x >= rackBounds.x
      && slot.y >= rackBounds.y
      && slot.x + slot.width <= rackBounds.x + rackBounds.width
      && slot.y + slot.height <= rackBounds.y + rackBounds.height)).toBe(true);
  });

  it('shrinks tall racks and then adds horizontal columns while preserving continuous U numbering', () => {
    const six = createServerRackFrontLayout({ totalU: 6, bounds: rackBounds });
    const thirtySix = createServerRackFrontLayout({ totalU: 36, bounds: rackBounds });
    const sixty = createServerRackFrontLayout({
      totalU: 60,
      installationBayCapacityU: 30,
      bounds: rackBounds,
    });

    expect(thirtySix.slotHeight).toBeLessThan(six.slotHeight);
    expect(thirtySix.columns).toHaveLength(1);
    expect(sixty.columns).toEqual([
      expect.objectContaining({ index: 0, startU: 1, endU: 30 }),
      expect.objectContaining({ index: 1, startU: 31, endU: 60 }),
    ]);
    expect(sixty.rowsPerColumn).toBe(30);
  });

  it('uses one physical installation bay by default regardless of viewport height', () => {
    const layout = createServerRackFrontLayout({
      totalU: 36,
      bounds: { ...rackBounds, height: 80 },
    });

    expect(layout.installationBayCapacityU).toBe(36);
    expect(layout.columns).toEqual([
      expect.objectContaining({ startU: 1, endU: 36 }),
    ]);
  });

  it('keeps a small rack visually substantial before larger racks begin shrinking', () => {
    const six = createServerRackFrontLayout({ totalU: 6, bounds: rackBounds });

    expect(six.rackBounds.height).toBeGreaterThanOrEqual(rackBounds.height * 0.5);
    expect(six.rackBounds.width).toBeGreaterThanOrEqual(rackBounds.width * 0.5);
  });

  it('makes a server occupy every U from startU through its exact requiredU range', () => {
    const layout = createServerRackFrontLayout({
      totalU: 12,
      bounds: rackBounds,
      installedServers: [{ serverItemId: 'server-a', startU: 3, requiredU: 4 }],
    });

    expect(layout.slots.filter((slot) => slot.serverItemId === 'server-a').map((slot) => slot.u))
      .toEqual([3, 4, 5, 6]);
    expect(layout.servers[0]?.body).toEqual(expect.objectContaining({
      columnIndex: 0,
      startU: 3,
      endU: 6,
      height: expect.closeTo(layout.slotHeight * 4),
    }));
    expect(layout.servers[0]).not.toHaveProperty('fragments');
  });

  it('rejects an installed server that crosses a physical installation-bay boundary', () => {
    expect(() => createServerRackFrontLayout({
      totalU: 60,
      installationBayCapacityU: 30,
      bounds: rackBounds,
      installedServers: [{ serverItemId: 'server-a', startU: 19, requiredU: 24 }],
    })).toThrow("Invalid installed server 'server-a' rack range: crosses-installation-bay.");
  });

  it('maps a pointer inside a slot to its one-based startU and rejects column gaps', () => {
    const layout = createServerRackFrontLayout({
      totalU: 60,
      installationBayCapacityU: 30,
      bounds: rackBounds,
    });
    const slot = layout.slots.find((candidate) => candidate.u === 42)!;
    const first = layout.columns[0]!;
    const second = layout.columns[1]!;

    expect(getServerRackStartUAtPoint(layout, {
      x: slot.x + slot.width / 2,
      y: slot.y + slot.height / 2,
    })).toBe(42);
    expect(getServerRackStartUAtPoint(layout, {
      x: (first.x + first.width + second.x) / 2,
      y: first.y + first.height / 2,
    })).toBeNull();
  });
});

describe('server rack placement validation', () => {
  const installed = [
    { serverItemId: 'server-a', startU: 3, requiredU: 3 },
    { serverItemId: 'server-b', startU: 9, requiredU: 2 },
  ] as const;

  it('rejects a range outside the rack and a range overlapping any occupied U', () => {
    expect(validateServerRackPlacement({ totalU: 12, startU: 11, requiredU: 3, installedServers: installed }))
      .toEqual({ valid: false, reason: 'out-of-rack', startU: 11, endU: 13, conflictingServerItemIds: [] });
    expect(validateServerRackPlacement({ totalU: 12, startU: 5, requiredU: 2, installedServers: installed }))
      .toEqual({ valid: false, reason: 'overlap', startU: 5, endU: 6, conflictingServerItemIds: ['server-a'] });
  });

  it('can ignore the moving server while validating its new exact slot', () => {
    expect(validateServerRackPlacement({
      totalU: 12,
      startU: 4,
      requiredU: 3,
      installedServers: installed,
      ignoreServerItemId: 'server-a',
    })).toEqual({ valid: true, startU: 4, endU: 6 });
  });

  it('enumerates only starts backed by a contiguous empty range', () => {
    expect(getAvailableServerRackStartUs(12, 3, installed)).toEqual([6]);
  });

  it('enumerates starts only within each physical installation bay', () => {
    expect(getAvailableServerRackStartUs(60, 24, [], undefined, 30)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
      31, 32, 33, 34, 35, 36, 37,
    ]);
    expect(validateServerRackPlacement({
      totalU: 60,
      installationBayCapacityU: 30,
      startU: 19,
      requiredU: 24,
      installedServers: [],
    })).toEqual({
      valid: false,
      reason: 'crosses-installation-bay',
      startU: 19,
      endU: 42,
      conflictingServerItemIds: [],
    });
  });

  it('returns an invalid drop candidate without losing the pointer-derived startU', () => {
    const layout = createServerRackFrontLayout({ totalU: 12, bounds: rackBounds });
    const slot = layout.slots.find((candidate) => candidate.u === 4)!;

    expect(getServerRackDropCandidate({
      layout,
      point: { x: slot.x + 1, y: slot.y + 1 },
      requiredU: 2,
      installedServers: installed,
    })).toEqual({
      valid: false,
      reason: 'overlap',
      startU: 4,
      endU: 5,
      conflictingServerItemIds: ['server-a'],
    });
  });

  it('marks a same-rack drop at the moving server\'s current startU as unchanged', () => {
    const layout = createServerRackFrontLayout({ totalU: 12, bounds: rackBounds });
    const slot = layout.slots.find((candidate) => candidate.u === 3)!;

    expect(getServerRackDropCandidate({
      layout,
      point: { x: slot.x + 1, y: slot.y + 1 },
      requiredU: 3,
      installedServers: installed,
      ignoreServerItemId: 'server-a',
      currentStartU: 3,
    })).toEqual({
      valid: false,
      reason: 'unchanged',
      startU: 3,
      endU: 5,
      conflictingServerItemIds: [],
    });
  });

  it('rejects a drop candidate that would split one server across installation bays', () => {
    const layout = createServerRackFrontLayout({
      totalU: 60,
      installationBayCapacityU: 30,
      bounds: rackBounds,
    });
    const slot = layout.slots.find((candidate) => candidate.u === 19)!;

    const candidate = getServerRackDropCandidate({
      layout,
      point: { x: slot.x + 1, y: slot.y + 1 },
      requiredU: 24,
      installedServers: [],
    });

    expect(candidate).toEqual({
      valid: false,
      reason: 'crosses-installation-bay',
      startU: 19,
      endU: 42,
      conflictingServerItemIds: [],
    });
    expect(getServerRackDropPreviewSlots(layout, candidate)).toEqual([]);
  });
});

describe('server rack unified right list layout', () => {
  function entries(ownedCount: number): readonly ServerRackRightListLayoutEntryInput[] {
    return [
      { key: 'section:owned', kind: 'section-header' },
      ...Array.from({ length: ownedCount }, (_, index) => ({
        key: `owned:${index}`,
        kind: 'owned-server' as const,
      })),
      { key: 'section:purchase', kind: 'section-header' },
      ...Array.from({ length: 7 }, (_, index) => ({
        key: `purchase:server-${index}`,
        kind: 'purchase-option' as const,
      })),
    ];
  }

  const viewport = { x: 640, y: 150, width: 320, height: 280 } as const;

  it('keeps labeled metric cards compact without a compatibility row', () => {
    expect(SERVER_RACK_RIGHT_LIST_LAYOUT.cardHeight).toBe(60);
    expect(SERVER_RACK_RIGHT_LIST_LAYOUT.wheelStep).toBe(68);
  });

  it('keeps one clipped list, clamps scrolling, and places its thumb at the bounded offset', () => {
    const top = createServerRackRightListLayout({ viewport, entries: entries(3), requestedScrollOffset: -100 });
    const bottom = createServerRackRightListLayout({ viewport, entries: entries(3), requestedScrollOffset: Number.POSITIVE_INFINITY });

    expect(top.items.map((item) => item.key)).toEqual(entries(3).map((entry) => entry.key));
    expect(top.clip).toEqual(viewport);
    expect(top.offset).toBe(0);
    expect(top.maxOffset).toBeGreaterThan(0);
    expect(bottom.offset).toBe(bottom.maxOffset);
    expect(bottom.thumb?.y).toBeCloseTo(
      (bottom.track?.y ?? 0) + (bottom.track?.height ?? 0) - (bottom.thumb?.height ?? 0),
    );
    expect(bottom.items.filter((item) => item.visibleBounds !== null).every((item) => {
      const visible = item.visibleBounds!;
      return visible.y >= viewport.y && visible.y + visible.height <= viewport.y + viewport.height;
    })).toBe(true);
  });

  it('bounds wheel scrolling at both ends', () => {
    const layout = createServerRackRightListLayout({ viewport, entries: entries(3), requestedScrollOffset: 0 });

    expect(getServerRackListScrollOffsetAfterWheel(0, -100, layout.maxOffset)).toBe(0);
    expect(getServerRackListScrollOffsetAfterWheel(0, 100, layout.maxOffset)).toBeGreaterThan(0);
    expect(getServerRackListScrollOffsetAfterWheel(layout.maxOffset, 100, layout.maxOffset))
      .toBe(layout.maxOffset);
  });

  it('compensates for a newly owned card so the purchased card keeps the same visual anchor', () => {
    const before = createServerRackRightListLayout({ viewport, entries: entries(1), requestedScrollOffset: 120 });
    const uncorrectedAfter = createServerRackRightListLayout({ viewport, entries: entries(2), requestedScrollOffset: 120 });
    const correctedOffset = getServerRackListScrollOffsetPreservingPurchaseAnchor(
      before,
      uncorrectedAfter,
      'server-3',
    );
    const correctedAfter = createServerRackRightListLayout({
      viewport,
      entries: entries(2),
      requestedScrollOffset: correctedOffset,
    });

    expect(correctedAfter.items.find((item) => item.key === 'purchase:server-3')?.y)
      .toBeCloseTo(before.items.find((item) => item.key === 'purchase:server-3')!.y);
  });
});

describe('server rack inspector chrome', () => {
  it('reserves non-overlapping title, metric, preview, and action regions', () => {
    const bounds = { x: 94, y: 472, width: 572, height: 126 } as const;
    const layout = createServerRackInspectorContentLayout(bounds);

    expect(layout).toEqual({
      preview: { x: 106, y: 485, width: 76, height: 72 },
      title: { x: 198, y: 490, width: 452, height: 16 },
      metrics: { x: 198, y: 516, width: 452, height: 24 },
      actions: {
        remove: { x: 474, y: 560, width: 72, height: 30 },
        sell: { x: 556, y: 560, width: 72, height: 30 },
      },
    });
    expect(layout.metrics.y + layout.metrics.height).toBeLessThan(layout.actions.remove.y);
    expect(layout.preview.y + layout.preview.height).toBeLessThan(layout.actions.remove.y);
    expect(layout.actions.remove.x + layout.actions.remove.width).toBeLessThan(layout.actions.sell.x);
    expect(layout.actions.sell.x + layout.actions.sell.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(layout.actions.sell.y + layout.actions.sell.height).toBeLessThanOrEqual(bounds.y + bounds.height);
  });

  it('shows only the popup title without a capacity subtitle', () => {
    expect(createServerRackPopupChromePresentation({
      title: '서버 설치',
      selectedServerItemId: null,
      movingServerItemId: null,
    })).toEqual({
      title: '서버 설치',
      subtitle: null,
      inspectorVisible: false,
    });
  });

  it('does not reserve a guide panel when no installed server or move flow is selected', () => {
    expect(shouldRenderServerRackInspectorPanel({
      selectedServerItemId: null,
      movingServerItemId: null,
    })).toBe(false);
    expect(shouldRenderServerRackInspectorPanel({
      selectedServerItemId: 'server-a',
      movingServerItemId: null,
    })).toBe(true);
    expect(shouldRenderServerRackInspectorPanel({
      selectedServerItemId: null,
      movingServerItemId: 'server-a',
    })).toBe(true);
  });
});
