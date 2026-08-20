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
  getBottomDockSurfaceLayout,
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

  it('keeps the status bar, left rail, office workspace, and bottom inventory dock separated inside a 16:9 frame', () => {
    const layout = getOverlayChromeLayout(1280, 720);

    expect(layout.statusBar).toMatchObject({ x: 10, y: 10, width: 1260, height: 60 });
    expect(LEFT_RAIL_WIDTH).toBe(50);
    expect(layout.leftRail).toMatchObject({ x: 10, y: 218, width: 50, height: 284 });
    expect(layout.bottomDock.width).toBeLessThanOrEqual(760);
    expect(layout.bottomDock.bottom).toBe(708);
    expect(layout.workspace.top).toBeGreaterThan(layout.statusBar.bottom);
    expect(layout.workspace.bottom).toBeLessThan(layout.bottomDock.top);
    expect(layout.workspace.left).toBeGreaterThan(layout.leftRail.right);
    expect(layout.workspace.right).toBe(1270);
  });

  it('vertically centers the four-item left system rail', () => {
    const logicalHeight = 720;
    const layout = getOverlayChromeLayout(1280, logicalHeight);

    expect(layout.leftRail.y + layout.leftRail.height / 2).toBe(logicalHeight / 2);
  });

  it('keeps promotion out of the labeled left rail', () => {
    expect(LEFT_MENU_ITEMS).toEqual([
      { id: 'research', label: '연구', icon: 'flask' },
      { id: 'staff', label: '연구원', icon: 'staff-group' },
      { id: 'model', label: '모델', icon: 'connected-nodes' },
      { id: 'finance', label: '재정', icon: 'bar-chart' },
    ]);
  });

  it('keeps only server and facility as icon-only bottom inventory actions', () => {
    expect(BOTTOM_MENU_ITEMS).toEqual([
      { id: 'servers', label: '서버', icon: 'server-rack' },
      { id: 'facility', label: '시설', icon: 'building' },
    ]);
  });

  it('keeps left-rail workspaces full-size and moves only bottom-dock workspaces into the annotated lower region', () => {
    const chrome = getOverlayChromeLayout(1280, 720);
    const research = getWorkspaceLayoutForMenu(chrome, 'research');
    const model = getWorkspaceLayoutForMenu(chrome, 'model');
    const finance = getWorkspaceLayoutForMenu(chrome, 'finance');
    const servers = getWorkspaceLayoutForMenu(chrome, 'servers');
    const facility = getWorkspaceLayoutForMenu(chrome, 'facility');

    expect(research.workspace).toEqual(chrome.workspace);
    expect(finance.workspace).toEqual(chrome.workspace);
    expect(research.viewport).toEqual({ top: 218, bottom: 622, height: 404, contentStart: 234 });
    expect(model.viewport).toEqual({ top: 146, bottom: 622, height: 476, contentStart: 162 });
    expect(servers.workspace).toMatchObject({ x: 72, y: 352, width: 1198, height: 356, bottom: 708 });
    expect(servers.viewport).toEqual({ top: 392, bottom: 634, height: 242, contentStart: 408 });
    expect(facility).toEqual(servers);
  });

  it('wraps bottom icons in a workspace-colored rounded surface only while a bottom workspace is open', () => {
    const chrome = getOverlayChromeLayout(1280, 720);

    expect(getBottomDockSurfaceLayout(chrome, false, 'servers')).toBeNull();
    expect(getBottomDockSurfaceLayout(chrome, true, 'research')).toBeNull();
    expect(getBottomDockSurfaceLayout(chrome, true, 'servers')).toMatchObject({
      x: 573,
      y: 646,
      width: 134,
      height: 62,
      bottom: 708,
    });
    expect(getBottomDockSurfaceLayout(chrome, true, 'facility')).toEqual(
      getBottomDockSurfaceLayout(chrome, true, 'servers'),
    );
    expect(getBottomDockSurfaceLayout(chrome, true, 'servers')!.top)
      .toBeLessThan(getWorkspaceLayoutForMenu(chrome, 'servers').workspace.bottom);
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
    expect(getPrimaryMenuForManagementTab('contracts')).toBe('finance');
    expect(getPrimaryMenuForManagementTab('loans')).toBe('finance');
    expect(getPrimaryMenuForManagementTab('overview')).toBe('finance');
    expect(getDefaultManagementTab('facility')).toBe('facility');
    expect(getDefaultManagementTab('finance')).toBe('overview');
    expect(createPrimaryMenuSelection('research')).toEqual({ tab: 'research', managementScroll: 0 });
    expect(createPrimaryMenuSelection('finance')).toEqual({ tab: 'overview', managementScroll: 0 });
  });

  it('routes world selections to the Workspace that owns their actions', () => {
    expect(getManagementTabForOfficeSelection('overview', { researcherId: 'researcher-1' })).toBe('staff');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'server-rack' } })).toBe('servers');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'furniture', workforceEffectType: 'research-seat' } })).toBe('staff');
    expect(getManagementTabForOfficeSelection('overview', { item: { kind: 'furniture' } })).toBe('facility');
    expect(getManagementTabForOfficeSelection('overview', {})).toBe('overview');
  });

  it('opens a clicked menu and closes it when the active dock tab is clicked again', () => {
    expect(getWorkspaceTransition('finance', false, 'research')).toEqual({ open: true, tab: 'research', managementScroll: 0 });
    expect(getWorkspaceTransition('research', true, 'research')).toEqual({ open: false, tab: 'research', managementScroll: 0 });
    expect(getWorkspaceTransition('research', true, 'staff')).toEqual({ open: true, tab: 'staff', managementScroll: 0 });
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

  it('uses light surfaces and dark content for inactive bottom tabs', () => {
    expect(getDockButtonPresentation(false, false)).toEqual({
      background: 0xf5f8fb,
      backgroundAlpha: 0,
      border: 0xdce5ee,
      icon: 0x647386,
      label: '#3F4E61',
      underline: null,
    });
    expect(getDockButtonPresentation(false, true)).toMatchObject({
      background: 0xeaf0f6,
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
      overloadConsecutiveGameHours: 0,
    };
    const servicePerformance = { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverLoad: 1 };

    expect(createStatusBarInputFromDisplayModel({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      workforce: { totalResearchPower: 7, researchers: [{ id: 'a' }, { id: 'b' }], hiringCapacity: 4 },
      server: {
        totalCapacityPerDay: 45,
        reservedCapacityPerDay: 5,
        availableToGeneralCustomersPerDay: 40,
        generalCustomerDemandPerDay: 20,
      },
      model: {
        editing: { performance: { quality: 99, hallucinationRate: 99, generationSpeed: 99, contextWindow: 99, serverLoad: 99 } },
        maximumPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverLoad: 8 },
        service: { performance: servicePerformance },
      },
      customers,
    })).toEqual({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      availableServerCapacityPerDay: 40,
      customerServerDemandPerDay: 20,
      researcherCount: 2,
      hiringCapacity: 4,
      serviceModelPerformance: servicePerformance,
      maximumModelPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverLoad: 8 },
      customers,
    });
  });

  it('uses only domain-backed values in the status bar', () => {
    const presentation = createStatusBarPresentation({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      availableServerCapacityPerDay: 40,
      customerServerDemandPerDay: 20,
      researcherCount: 3,
      hiringCapacity: 8,
      serviceModelPerformance: { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverLoad: 1 },
      maximumModelPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverLoad: 8 },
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
        overloadConsecutiveGameHours: 0,
      },
    });

    expect(presentation.date).toBe('2026.01.03');
    expect(presentation.time).toBe('09:00');
    expect(presentation.metrics.map((metric) => [metric.label, metric.value])).toEqual([
      ['자금', '1,500 C'],
    ]);
    expect(presentation.model).toMatchObject({
      label: '모델 · 부 1',
      primaryLine: '품 2 · 환 -1',
      secondaryLine: '속 1 · 문 1',
    });
  });

  it('packs model, customer, operations, and research metrics before the time controls without overlap', () => {
    const justifiedGap = 68;
    expect(STATUS_BAR_METRIC_ICON_X).toEqual({
      model: 202,
      customer: 190 + 204 + justifiedGap + 12,
      cash: 190 + (204 + justifiedGap) * 2 + 12,
      'research-workforce': 1_018,
    });
    expect(STATUS_BAR_METRIC_LAYOUT).toEqual({
      model: { x: 190, width: 204 },
      customer: { x: 190 + 204 + justifiedGap, width: 204 },
      cash: { x: 190 + (204 + justifiedGap) * 2, width: 204 },
      'research-workforce': { x: 1_006, width: 204 },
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
      width: 113,
      firstCenterY: 24,
      barHeight: 6,
      barGap: 2,
    });
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.width).toBeCloseTo((204 - 42) * 0.7, 0);
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.barGap).toBeLessThan(MODEL_STATUS_BAR_GRAPH_LAYOUT.barHeight);
    expect(MODEL_STATUS_BAR_GRAPH_LAYOUT.left + MODEL_STATUS_BAR_GRAPH_LAYOUT.width)
      .toBeLessThanOrEqual(STATUS_BAR_METRIC_LAYOUT.model.x + STATUS_BAR_METRIC_LAYOUT.model.width);
  });

  it('anchors the customer hover details directly below the customer metric', () => {
    const customerX = 190 + 204 + 68;
    expect(STATUS_BAR_CUSTOMER_BASE_BOUNDS).toEqual({ x: customerX, y: 10, width: 204, height: 60 });
    expect(CUSTOMER_SERVER_USAGE_BAR_LAYOUT).toEqual({ left: customerX + 30, width: 158, centerY: 53, height: 8 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS).toEqual({ x: customerX, y: 76, width: 366, height: 146 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.x);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.y + STATUS_BAR_CUSTOMER_BASE_BOUNDS.height + 6);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x + CUSTOMER_STATUS_DETAILS_BOUNDS.width).toBeLessThanOrEqual(1_280);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y + CUSTOMER_STATUS_DETAILS_BOUNDS.height).toBeLessThanOrEqual(720);
  });

  it('anchors the cash hover details below its justified metric without covering time controls', () => {
    expect(STATUS_BAR_CASH_BASE_BOUNDS).toEqual({ x: 190 + (204 + 68) * 2, y: 10, width: 204, height: 60 });
    expect(CASH_STATUS_DETAILS_BOUNDS).toEqual({ x: 564, y: 76, width: 544, height: 190 });
    expect(CASH_STATUS_DETAILS_BOUNDS.x + CASH_STATUS_DETAILS_BOUNDS.width).toBe(1_108);
  });

  it('defines an explicit green token for positive cash movement', () => {
    expect(UI_THEME.color.cashPositive).toBe(0x2f8f62);
    expect(UI_THEME.text.positive).toBe('#2F8F62');
  });
});
