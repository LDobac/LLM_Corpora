import { describe, expect, it } from 'vitest';
import {
  BOTTOM_MENU_ITEMS,
  LEFT_RAIL_BUTTON_LAYOUT,
  LEFT_MENU_ITEMS,
  LEFT_RAIL_WIDTH,
  CASH_STATUS_DETAILS_BOUNDS,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  CUSTOMER_SERVER_USAGE_BAR_LAYOUT,
  STATUS_BAR_CUSTOMER_BASE_BOUNDS,
  STATUS_BAR_CASH_BASE_BOUNDS,
  MODEL_STATUS_BAR_GRAPH_LAYOUT,
  STATUS_BAR_METRIC_LAYOUT,
  STATUS_BAR_METRIC_ICON_X,
  STATUS_BAR_SETTINGS_BUTTON_LAYOUT,
  createPrimaryMenuSelection,
  createStatusBarInputFromDisplayModel,
  createStatusBarPresentation,
  getDockButtonPresentation,
  getDockButtonBackgroundGeometry,
  getDockButtonContentLayout,
  getIconOnlyDockButtonContentLayout,
  getDefaultManagementTab,
  getManagementTabForOfficeSelection,
  getOverlayChromeLayout,
  getLeftRailMenuItemLayout,
  getLeftRailSeparatorLayouts,
  getBottomDockSurfaceLayout,
  getPrimaryMenuShortcut,
  getPrimaryMenuShortcutLabel,
  getPrimaryMenuForManagementTab,
  getWorkspaceLayoutForMenu,
  getWorkspaceTransition,
  WORKSPACE_BACKDROP_ALPHA,
} from './OverlayUiPresentation';
import { UI_THEME } from './UiTheme';

describe('overlay UI presentation', () => {
  it('keeps the office fully visible outside a workspace overlay', () => {
    expect(WORKSPACE_BACKDROP_ALPHA).toBe(0);
  });

  it('keeps the status bar, four-item left rail, and office workspace separated inside a 16:9 frame', () => {
    const layout = getOverlayChromeLayout(1280, 720);

    expect(layout.statusBar).toMatchObject({ x: 10, y: 10, width: 1260, height: 60 });
    expect(LEFT_RAIL_WIDTH).toBe(50);
    expect(layout.leftRail).toMatchObject({ x: 10, y: 218, width: 50, height: 365, bottom: 583 });
    expect(layout.bottomDock.width).toBeLessThanOrEqual(760);
    expect(layout.bottomDock.bottom).toBe(708);
    expect(layout.workspace.top).toBeGreaterThan(layout.statusBar.bottom);
    expect(layout.workspace.bottom).toBeLessThan(layout.bottomDock.top);
    expect(layout.workspace.left).toBeGreaterThan(layout.leftRail.right);
    expect(layout.workspace).toMatchObject({ x: 72, width: 640, right: 712 });
  });

  it('keeps the rail below time controls and extends it downward for shortcut badges', () => {
    const layout = getOverlayChromeLayout(1280, 720);

    expect(layout.leftRail.y).toBe(218);
    expect(layout.leftRail.bottom).toBe(583);
    expect(layout.leftRail.bottom).toBeLessThan(720);
  });

  it('keeps facility in the labeled left rail and removes the researcher menu', () => {
    expect(LEFT_MENU_ITEMS).toEqual([
      { id: 'research', label: '연구', icon: 'flask' },
      { id: 'facility', label: '시설', icon: 'building' },
      { id: 'model', label: '모델', icon: 'connected-nodes' },
      { id: 'finance', label: '재정', icon: 'bar-chart' },
    ]);
  });

  it('removes the bottom inventory menu', () => {
    expect(BOTTOM_MENU_ITEMS).toEqual([]);
  });

  it('uses the same half-screen workspace region for all four left-rail systems', () => {
    const chrome = getOverlayChromeLayout(1280, 720);
    const layouts = LEFT_MENU_ITEMS.map((item) => getWorkspaceLayoutForMenu(chrome, item.id));
    const [research, facility, model] = layouts;

    layouts.forEach((layout) => expect(layout.workspace).toMatchObject({ x: 72, width: 640, right: 712 }));
    expect(research.viewport).toEqual({ top: 218, bottom: 622, height: 404, contentStart: 234 });
    expect(model.viewport).toEqual({ top: 146, bottom: 622, height: 476, contentStart: 162 });
    expect(facility.viewport).toEqual({ top: 146, bottom: 622, height: 476, contentStart: 162 });
  });

  it('never creates a bottom menu surface', () => {
    const chrome = getOverlayChromeLayout(1280, 720);

    expect(getBottomDockSurfaceLayout(chrome, false, 'facility')).toBeNull();
    expect(getBottomDockSurfaceLayout(chrome, true, 'research')).toBeNull();
    expect(getBottomDockSurfaceLayout(chrome, true, 'facility')).toBeNull();
  });

  it('centers every bottom-tab label directly below its icon', () => {
    const content = getDockButtonContentLayout(112, 54);

    expect(content.icon.x).toBe(0);
    expect(content.label.x).toBe(content.icon.x);
    expect(content.label.origin).toEqual({ x: 0.5, y: 0.5 });
    expect(content.label.y).toBeGreaterThan(content.icon.y);
    expect(content.label.y - content.icon.y).toBeGreaterThanOrEqual(20);
  });

  it('keeps the longest left-rail label visible inside the narrower rail', () => {
    const buttonWidth = LEFT_RAIL_WIDTH - LEFT_RAIL_BUTTON_LAYOUT.horizontalInset * 2;
    const content = getDockButtonContentLayout(buttonWidth, LEFT_RAIL_BUTTON_LAYOUT.buttonHeight);

    expect(buttonWidth).toBe(46);
    expect(content.label.maxWidth).toBe(42);
  });

  it('groups the icon, label, and shortcut badge inside one rounded menu control', () => {
    const buttonWidth = LEFT_RAIL_WIDTH - LEFT_RAIL_BUTTON_LAYOUT.horizontalInset * 2;
    const buttonHeight = LEFT_RAIL_BUTTON_LAYOUT.buttonHeight;
    const content = getDockButtonContentLayout(buttonWidth, buttonHeight);
    const group = getDockButtonBackgroundGeometry(buttonWidth, buttonHeight, 'labeled-rounded');

    const labelBottom = content.label.y + content.label.height / 2;
    const badgeTop = content.shortcutBadge.y - content.shortcutBadge.diameter / 2;
    const badgeBottom = content.shortcutBadge.y + content.shortcutBadge.diameter / 2;

    expect(content.shortcutBadge.diameter).toBe(18);
    expect(LEFT_RAIL_BUTTON_LAYOUT.shortcutBadgeProtrusion).toBe(5);
    expect(labelBottom).toBeLessThanOrEqual(badgeTop);
    expect(badgeTop - buttonHeight / 2).toBe(0);
    expect(group).toEqual({
      kind: 'rounded-rectangle',
      x: -23,
      y: -30.5,
      width: 46,
      height: 74,
      radius: UI_THEME.radius.control,
    });
    if (group.kind !== 'rounded-rectangle') throw new Error('Expected a grouped left-rail card.');
    expect(badgeBottom - (group.y + group.height)).toBe(LEFT_RAIL_BUTTON_LAYOUT.shortcutBadgeProtrusion);
    expect(content.hitArea).toEqual({ x: 0, y: 10.5, width: 46, height: 82 });
    expect(content.hitArea.y + content.hitArea.height / 2 - badgeBottom).toBe(3);
    expect(getOverlayChromeLayout(1280, 720).leftRail).toMatchObject({ y: 218, height: 365 });
  });

  it('keeps shortcut badges separated and the last badge inside the extended rail', () => {
    const rail = getOverlayChromeLayout(1280, 720).leftRail;
    const items = LEFT_MENU_ITEMS.map((_, index) => getLeftRailMenuItemLayout(rail.y, index));

    expect(items.map((item) => item.buttonCenterY)).toEqual([256.5, 345.5, 434.5, 523.5]);
    expect(items.map((item) => item.shortcutBadgeCenterY)).toEqual([296, 385, 474, 563]);
    items.slice(1).forEach((item, index) => {
      expect(item.interaction.top - items[index]!.interaction.bottom).toBe(7);
    });
    expect(rail.bottom - items.at(-1)!.interaction.bottom).toBe(LEFT_RAIL_BUTTON_LAYOUT.bottomPadding);
  });

  it('centers a non-interactive separator in the visual gap between adjacent menu groups', () => {
    const rail = getOverlayChromeLayout(1280, 720).leftRail;
    const items = LEFT_MENU_ITEMS.map((_, index) => getLeftRailMenuItemLayout(rail.y, index));
    const separators = getLeftRailSeparatorLayouts(rail);

    expect(separators).toEqual([
      { x: 17, y: 310, width: 36, height: 1 },
      { x: 17, y: 399, width: 36, height: 1 },
      { x: 17, y: 488, width: 36, height: 1 },
    ]);
    separators.forEach((separator, index) => {
      const previousBadgeBottom = items[index]!.shortcutBadgeCenterY
        + LEFT_RAIL_BUTTON_LAYOUT.shortcutBadgeDiameter / 2;
      const nextButtonTop = items[index + 1]!.buttonCenterY
        - LEFT_RAIL_BUTTON_LAYOUT.buttonHeight / 2;
      expect(separator.y - separator.height / 2).toBeGreaterThan(previousBadgeBottom);
      expect(separator.y + separator.height / 2).toBeLessThan(nextButtonTop);
    });
  });

  it('centers an icon without reserving a text label inside a circular bottom button', () => {
    expect(getIconOnlyDockButtonContentLayout(50)).toEqual({
      icon: { x: 0, y: 0, size: 24 },
    });
  });

  it('uses a true circle instead of a rounded box for bottom inventory buttons', () => {
    expect(getDockButtonBackgroundGeometry(50, 50, 'icon-only-circle')).toEqual({
      kind: 'circle',
      radius: 25,
    });
  });

  it('maps legacy management sections into the approved primary-menu structure', () => {
    expect(getPrimaryMenuForManagementTab('research')).toBe('research');
    expect(getPrimaryMenuForManagementTab('campaign')).toBe('finance');
    expect(getPrimaryMenuForManagementTab('loans')).toBe('finance');
    expect(getPrimaryMenuForManagementTab('overview')).toBe('finance');
    expect(getDefaultManagementTab('facility')).toBe('facility');
    expect(getDefaultManagementTab('finance')).toBe('overview');
    expect(createPrimaryMenuSelection('research')).toEqual({ tab: 'research', managementScroll: 0 });
    expect(createPrimaryMenuSelection('finance')).toEqual({ tab: 'overview', managementScroll: 0 });
  });

  it('routes world selections to the Workspace that owns their actions', () => {
    expect(getManagementTabForOfficeSelection('overview', { researcherId: 'researcher-1' })).toBe('overview');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'server-rack' } })).toBe('facility');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'furniture', workforceEffectType: 'research-seat' } })).toBe('facility');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'furniture' } })).toBe('facility');
    expect(getManagementTabForOfficeSelection('overview', {})).toBe('overview');
  });

  it('opens a clicked menu and closes it when the active dock tab is clicked again', () => {
    expect(getWorkspaceTransition('finance', false, 'research')).toEqual({ open: true, tab: 'research', managementScroll: 0 });
    expect(getWorkspaceTransition('research', true, 'research')).toEqual({ open: false, tab: 'research', managementScroll: 0 });
    expect(getWorkspaceTransition('research', true, 'facility')).toEqual({ open: true, tab: 'facility', managementScroll: 0 });
  });

  it('maps 1 through 4 to the four menu items and ignores modified or repeated presses', () => {
    expect(LEFT_MENU_ITEMS.map((item) => getPrimaryMenuShortcutLabel(item.id))).toEqual(['1', '2', '3', '4']);
    expect(getPrimaryMenuShortcut({ code: 'Digit1', repeat: false })).toBe('research');
    expect(getPrimaryMenuShortcut({ code: 'Digit2', repeat: false })).toBe('facility');
    expect(getPrimaryMenuShortcut({ code: 'Digit3', repeat: false })).toBe('model');
    expect(getPrimaryMenuShortcut({ code: 'Digit4', repeat: false })).toBe('finance');
    expect(getPrimaryMenuShortcut({ code: 'Numpad4', repeat: false })).toBe('finance');
    expect(getPrimaryMenuShortcut({ code: 'Digit1', repeat: true })).toBeNull();
    expect(getPrimaryMenuShortcut({ code: 'Digit2', repeat: false, ctrlKey: true })).toBeNull();
    expect(getPrimaryMenuShortcut({ code: 'Digit3', repeat: false, altKey: true })).toBeNull();
    expect(getPrimaryMenuShortcut({ code: 'Digit4', repeat: false, metaKey: true })).toBeNull();
    expect(getPrimaryMenuShortcut({ code: 'Digit5', repeat: false })).toBeNull();
  });

  it('uses the confirmed primary-soft selected-tab treatment', () => {
    expect(getDockButtonPresentation(true, false)).toEqual({
      background: 0xdcecf8,
      backgroundAlpha: 1,
      border: 0x2b6fa8,
      icon: 0x215a8b,
      label: '#215A8B',
      underline: 0x2b6fa8,
    });
  });

  it('keeps every inactive rounded menu group visibly distinct from the rail', () => {
    expect(getDockButtonPresentation(false, false)).toEqual({
      background: 0xeaf0f6,
      backgroundAlpha: 1,
      border: 0xdce5ee,
      icon: 0x647386,
      label: '#3F4E61',
      underline: null,
    });
    expect(getDockButtonPresentation(false, true)).toMatchObject({
      background: 0xdcecf8,
      backgroundAlpha: 1,
      icon: 0x647386,
      label: '#3F4E61',
    });
  });

  it('projects status values without exposing monthly electricity as a top-bar metric', () => {
    const customers = {
      basePromotion: 1,
      wordOfMouthPromotion: 0.02,
      campaignPromotionBonus: 2,
      promotion: 3.02,
      customerCount: 12,
      demandRequestsPerDay: 12,
      processedRequestsPerDay: 10,
      unprocessedRequestsPerDay: 2,
      revenuePerDay: 30,
      trust: 50,
      overloadStage: 'normal',
      overloadStageLabel: '정상',
      overloadConsecutiveGameHours: 0,
    };
    const servicePerformance = { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverBurden: 1 };

    expect(createStatusBarInputFromDisplayModel({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      workforce: { totalResearchPower: 7 },
      research: {
        progress: {
          researchLabel: '기초 언어 모델 연구',
          progress: 6,
          requiredResearchPoints: 24,
        },
      },
      server: {
        totalCapacityPerDay: 45,
        reservedCapacityPerDay: 5,
        availableToGeneralCustomersPerDay: 40,
        generalCustomerDemandPerDay: 20,
      },
      model: {
        editing: { performance: { quality: 99, hallucinationRate: 99, generationSpeed: 99, contextWindow: 99, serverBurden: 99 } },
        maximumPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverBurden: 8 },
        service: { performance: servicePerformance },
      },
      customers,
    })).toEqual({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      availableServerCapacityPerDay: 40,
      customerServerDemandPerDay: 20,
      activeResearch: {
        researchLabel: '기초 언어 모델 연구',
        progress: 6,
        requiredResearchPoints: 24,
      },
      serviceModelPerformance: servicePerformance,
      maximumModelPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverBurden: 8 },
      customers,
    });
  });

  it('uses only domain-backed values in the status bar', () => {
    const presentation = createStatusBarPresentation({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      activeResearch: null,
      availableServerCapacityPerDay: 40,
      customerServerDemandPerDay: 20,
      serviceModelPerformance: { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverBurden: 1 },
      maximumModelPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverBurden: 8 },
      customers: {
        basePromotion: 1,
        wordOfMouthPromotion: 0.02,
        campaignPromotionBonus: 0,
        promotion: 1.02,
        customerCount: 10,
        demandRequestsPerDay: 10,
        processedRequestsPerDay: 10,
        unprocessedRequestsPerDay: 0,
        revenuePerDay: 30,
        trust: 50,
        overloadStage: 'normal',
        overloadStageLabel: '정상',
        overloadConsecutiveGameHours: 0,
      },
    });

    expect(presentation.date).toBe('2026.01.03');
    expect(presentation.time).toBe('09:00');
    expect(presentation.metrics.map((metric) => [metric.label, metric.value])).toEqual([
      ['자금', '1,500 C'],
    ]);
    expect(presentation.model).toMatchObject({
      label: '모델 · 부담 1',
      primaryLine: '품 2 · 환 -1',
      secondaryLine: '속 1 · 문 1',
    });
  });

  it('packs model, customer, operations, and research metrics before the time controls without overlap', () => {
    const justifiedGap = (1_020 - 212 * 4) / 3;
    expect(STATUS_BAR_METRIC_ICON_X).toEqual({
      model: 202,
      customer: 190 + 212 + justifiedGap + 12,
      cash: 190 + (212 + justifiedGap) * 2 + 12,
      'research-workforce': 1_010,
    });
    expect(STATUS_BAR_METRIC_LAYOUT).toEqual({
      model: { x: 190, width: 212 },
      customer: { x: 190 + 212 + justifiedGap, width: 212 },
      cash: { x: 190 + (212 + justifiedGap) * 2, width: 212 },
      'research-workforce': { x: 998, width: 212 },
    });
    const slots = Object.values(STATUS_BAR_METRIC_LAYOUT);
    slots.slice(0, -1).forEach((slot, index) => {
      expect(slots[index + 1]!.x - slot.x - slot.width).toBeCloseTo(justifiedGap);
    });
    expect(STATUS_BAR_METRIC_LAYOUT['research-workforce'].x + STATUS_BAR_METRIC_LAYOUT['research-workforce'].width)
      .toBeLessThan(STATUS_BAR_SETTINGS_BUTTON_LAYOUT.left);
  });

  it('places the pause settings button at the far right of the top status bar', () => {
    expect(STATUS_BAR_SETTINGS_BUTTON_LAYOUT).toEqual({
      x: 1_242,
      y: 40,
      size: 40,
      left: 1_222,
      right: 1_262,
      top: 20,
      bottom: 60,
    });
    expect(STATUS_BAR_SETTINGS_BUTTON_LAYOUT.right).toBeLessThan(1_270);
  });

  it('keeps the model graph compact inside its equal-width status metric slot', () => {
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT).toEqual({
      left: 222,
      width: 119,
      firstCenterY: 24,
      barHeight: 6,
      barGap: 2,
    });
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.width).toBeCloseTo((212 - 42) * 0.7, 0);
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.barGap).toBeLessThan(MODEL_STATUS_BAR_GRAPH_LAYOUT.barHeight);
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.left + MODEL_STATUS_BAR_GRAPH_LAYOUT.width)
      .toBeLessThanOrEqual(STATUS_BAR_METRIC_LAYOUT.model.x + STATUS_BAR_METRIC_LAYOUT.model.width);
  });

  it('anchors the customer hover details directly below the customer metric', () => {
    const customerX = 190 + 212 + (1_020 - 212 * 4) / 3;
    expect(STATUS_BAR_CUSTOMER_BASE_BOUNDS).toEqual({ x: customerX, y: 10, width: 212, height: 60 });
    expect(CUSTOMER_SERVER_USAGE_BAR_LAYOUT).toEqual({ left: customerX + 30, width: 166, centerY: 53, height: 8 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS).toEqual({ x: customerX, y: 76, width: 544, height: 270 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.x);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.y + STATUS_BAR_CUSTOMER_BASE_BOUNDS.height + 6);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x + CUSTOMER_STATUS_DETAILS_BOUNDS.width).toBeLessThanOrEqual(1_280);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y + CUSTOMER_STATUS_DETAILS_BOUNDS.height).toBeLessThanOrEqual(720);
  });

  it('anchors the cash hover details below its justified metric without covering time controls', () => {
    const justifiedGap = (1_020 - 212 * 4) / 3;
    expect(STATUS_BAR_CASH_BASE_BOUNDS).toEqual({ x: 190 + (212 + justifiedGap) * 2, y: 10, width: 212, height: 60 });
    expect(CASH_STATUS_DETAILS_BOUNDS).toEqual({ x: 564, y: 76, width: 544, height: 190 });
    expect(CASH_STATUS_DETAILS_BOUNDS.x + CASH_STATUS_DETAILS_BOUNDS.width).toBe(1_108);
  });

  it('defines an explicit green token for positive cash movement', () => {
    expect(UI_THEME.color.cashPositive).toBe(0x2f8f62);
    expect(UI_THEME.text.positive).toBe('#2F8F62');
  });
});
