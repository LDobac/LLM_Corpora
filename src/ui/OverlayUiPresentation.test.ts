import { describe, expect, it } from 'vitest';
import {
  BOTTOM_MENU_ITEMS,
  BOTTOM_DOCK_SURFACE_VISIBLE,
  LEFT_MENU_ITEMS,
  CASH_STATUS_DETAILS_BOUNDS,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  STATUS_BAR_CUSTOMER_BASE_BOUNDS,
  STATUS_BAR_CASH_BASE_BOUNDS,
  STATUS_BAR_METRIC_LAYOUT,
  STATUS_BAR_METRIC_ICON_X,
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
  getPrimaryMenuForManagementTab,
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
    expect(layout.leftRail).toMatchObject({ x: 10, y: 218, width: 66, height: 284 });
    expect(layout.bottomDock.width).toBeLessThanOrEqual(760);
    expect(layout.bottomDock.bottom).toBe(708);
    expect(layout.workspace.top).toBeGreaterThan(layout.statusBar.bottom);
    expect(layout.workspace.bottom).toBeLessThan(layout.bottomDock.top);
    expect(layout.workspace.left).toBeGreaterThan(layout.leftRail.right);
    expect(layout.workspace.right).toBe(1270);
  });

  it('vertically centers the left system rail', () => {
    const logicalHeight = 720;
    const layout = getOverlayChromeLayout(1280, logicalHeight);

    expect(layout.leftRail.y + layout.leftRail.height / 2).toBe(logicalHeight / 2);
  });

  it('places research, staff, model, and finance in the labeled left rail', () => {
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

  it('does not render a rounded layout surface behind the bottom icon buttons', () => {
    expect(BOTTOM_DOCK_SURFACE_VISIBLE).toBe(false);
  });

  it('centers every bottom-tab label directly below its icon', () => {
    const content = getDockButtonContentLayout(112, 54);

    expect(content.icon.x).toBe(0);
    expect(content.label.x).toBe(content.icon.x);
    expect(content.label.origin).toEqual({ x: 0.5, y: 0.5 });
    expect(content.label.y).toBeGreaterThan(content.icon.y);
    expect(content.label.y - content.icon.y).toBeGreaterThanOrEqual(20);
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
    const customerHistory = [{
      date: { year: 2026, month: 1, day: 2, weekday: 'friday' as const },
      customerCount: 10,
      trust: 50,
      demandRequestsPerDay: 10,
      processedRequestsPerDay: 10,
      unprocessedRequestsPerDay: 0,
      revenuePerDay: 30,
    }];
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
      server: { totalCapacityPerDay: 45 },
      model: {
        editing: { performance: { quality: 99, hallucinationRate: 99, generationSpeed: 99, contextWindow: 99, serverLoad: 99 } },
        maximumPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverLoad: 8 },
        service: { performance: servicePerformance },
      },
      customers,
      customerHistory,
    })).toEqual({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      serverCapacityPerDay: 45,
      researcherCount: 2,
      hiringCapacity: 4,
      serviceModelPerformance: servicePerformance,
      maximumModelPerformance: { quality: 20, hallucinationRate: 10, generationSpeed: 12, contextWindow: 16, serverLoad: 8 },
      customers,
      customerHistory,
    });
  });

  it('uses only domain-backed values in the status bar', () => {
    const presentation = createStatusBarPresentation({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      serverCapacityPerDay: 45,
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
      customerHistory: [],
    });

    expect(presentation.date).toBe('2026.01.03');
    expect(presentation.time).toBe('09:00');
    expect(presentation.metrics.map((metric) => [metric.label, metric.value])).toEqual([
      ['서버 용량', '45 /일'],
      ['자금', '1,500 C'],
    ]);
    expect(presentation.model).toMatchObject({
      label: '모델 · 부 1',
      primaryLine: '품 2 · 환 -1',
      secondaryLine: '속 1 · 문 1',
    });
  });

  it('packs model, customer, operations, and research metrics before the time controls without overlap', () => {
    expect(STATUS_BAR_METRIC_ICON_X).toEqual({
      model: 202,
      customer: 414,
      'server-rack': 626,
      cash: 838,
      'research-workforce': 1050,
    });
    expect(STATUS_BAR_METRIC_LAYOUT).toEqual({
      model: { x: 190, width: 212 },
      customer: { x: 402, width: 212 },
      'server-rack': { x: 614, width: 212 },
      cash: { x: 826, width: 212 },
      'research-workforce': { x: 1038, width: 212 },
    });
    const slots = Object.values(STATUS_BAR_METRIC_LAYOUT);
    slots.slice(0, -1).forEach((slot, index) => {
      expect(slot.x + slot.width).toBeLessThanOrEqual(slots[index + 1]!.x);
    });
    expect(STATUS_BAR_METRIC_LAYOUT['research-workforce'].x + STATUS_BAR_METRIC_LAYOUT['research-workforce'].width).toBe(1_250);
  });

  it('anchors the customer hover details directly below the customer metric', () => {
    expect(STATUS_BAR_CUSTOMER_BASE_BOUNDS).toEqual({ x: 402, y: 10, width: 212, height: 60 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS).toEqual({ x: 402, y: 76, width: 544, height: 146 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.x);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y).toBe(STATUS_BAR_CUSTOMER_BASE_BOUNDS.y + STATUS_BAR_CUSTOMER_BASE_BOUNDS.height + 6);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x + CUSTOMER_STATUS_DETAILS_BOUNDS.width).toBeLessThanOrEqual(1_280);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y + CUSTOMER_STATUS_DETAILS_BOUNDS.height).toBeLessThanOrEqual(720);
  });

  it('anchors the cash hover details below its justified metric without covering time controls', () => {
    expect(STATUS_BAR_CASH_BASE_BOUNDS).toEqual({ x: 826, y: 10, width: 212, height: 60 });
    expect(CASH_STATUS_DETAILS_BOUNDS).toEqual({ x: 564, y: 76, width: 544, height: 190 });
    expect(CASH_STATUS_DETAILS_BOUNDS.x + CASH_STATUS_DETAILS_BOUNDS.width).toBe(1_108);
  });

  it('defines an explicit green token for positive cash movement', () => {
    expect(UI_THEME.color.cashPositive).toBe(0x2f8f62);
    expect(UI_THEME.text.positive).toBe('#2F8F62');
  });
});
