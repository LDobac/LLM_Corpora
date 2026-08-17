import { describe, expect, it } from 'vitest';
import {
  PRIMARY_MENU_ITEMS,
  CUSTOMER_STATUS_DETAILS_BOUNDS,
  STATUS_BAR_CUSTOMER_BASE_BOUNDS,
  STATUS_BAR_METRIC_LAYOUT,
  STATUS_BAR_METRIC_ICON_X,
  createPrimaryMenuSelection,
  createStatusBarInputFromDisplayModel,
  createStatusBarPresentation,
  getDockButtonPresentation,
  getDockButtonContentLayout,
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

  it('keeps the top status bar, office workspace, and bottom dock separated inside a 16:9 frame', () => {
    const layout = getOverlayChromeLayout(1280, 720);

    expect(layout.statusBar).toMatchObject({ x: 10, y: 10, width: 1260, height: 60 });
    expect(layout.bottomDock.width).toBeLessThanOrEqual(760);
    expect(layout.bottomDock.bottom).toBe(708);
    expect(layout.workspace.top).toBeGreaterThan(layout.statusBar.bottom);
    expect(layout.workspace.bottom).toBeLessThan(layout.bottomDock.top);
    expect(layout.workspace.left).toBeGreaterThan(0);
    expect(layout.workspace.right).toBeLessThan(1280);
  });

  it('defines exactly six bottom tabs with a visible icon and label', () => {
    expect(PRIMARY_MENU_ITEMS).toEqual([
      { id: 'research', label: '연구', icon: 'flask' },
      { id: 'staff', label: '연구원', icon: 'staff-group' },
      { id: 'servers', label: '서버', icon: 'server-rack' },
      { id: 'model', label: '모델', icon: 'connected-nodes' },
      { id: 'finance', label: '재정', icon: 'bar-chart' },
      { id: 'facility', label: '시설', icon: 'building' },
    ]);
  });

  it('centers every bottom-tab label directly below its icon', () => {
    const content = getDockButtonContentLayout(112, 54);

    expect(content.icon.x).toBe(0);
    expect(content.label.x).toBe(content.icon.x);
    expect(content.label.origin).toEqual({ x: 0.5, y: 0.5 });
    expect(content.label.y).toBeGreaterThan(content.icon.y);
    expect(content.label.y - content.icon.y).toBeGreaterThanOrEqual(20);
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

  it('projects authoritative monthly electricity from the economy display model', () => {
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
      economy: { nextMonthlyUpkeep: { amount: { serverElectricity: 123 } } },
      model: {
        editing: { performance: { quality: 99, hallucinationRate: 99, generationSpeed: 99, contextWindow: 99, serverLoad: 99 } },
        service: { performance: servicePerformance },
      },
      customers,
      customerHistory,
    })).toEqual({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      serverCapacityPerDay: 45,
      monthlyElectricity: 123,
      researcherCount: 2,
      hiringCapacity: 4,
      serviceModelPerformance: servicePerformance,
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
      monthlyElectricity: 90,
      researcherCount: 3,
      hiringCapacity: 8,
      serviceModelPerformance: { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1, serverLoad: 1 },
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
      ['월 전력비', '90 C'],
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
      model: 194,
      customer: 290,
      'server-rack': 398,
      electricity: 570,
      cash: 742,
      'research-workforce': 920,
    });
    expect(STATUS_BAR_METRIC_LAYOUT).toEqual({
      model: { x: 182, width: 92 },
      customer: { x: 278, width: 106 },
      'server-rack': { x: 388, width: 162 },
      electricity: { x: 560, width: 162 },
      cash: { x: 732, width: 162 },
      'research-workforce': { x: 904, width: 132 },
    });
    const slots = Object.values(STATUS_BAR_METRIC_LAYOUT);
    slots.slice(0, -1).forEach((slot, index) => {
      expect(slot.x + slot.width).toBeLessThanOrEqual(slots[index + 1]!.x);
    });
    expect(STATUS_BAR_METRIC_LAYOUT['research-workforce'].x + STATUS_BAR_METRIC_LAYOUT['research-workforce'].width).toBeLessThan(1_039);
  });

  it('keeps the customer hover details between the calendar and researcher popovers', () => {
    expect(STATUS_BAR_CUSTOMER_BASE_BOUNDS).toEqual({ x: 278, y: 10, width: 106, height: 60 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS).toEqual({ x: 344, y: 76, width: 544, height: 146 });
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x).toBeGreaterThanOrEqual(340);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x + CUSTOMER_STATUS_DETAILS_BOUNDS.width).toBeLessThanOrEqual(896);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.x + CUSTOMER_STATUS_DETAILS_BOUNDS.width).toBeLessThanOrEqual(1_280);
    expect(CUSTOMER_STATUS_DETAILS_BOUNDS.y + CUSTOMER_STATUS_DETAILS_BOUNDS.height).toBeLessThanOrEqual(720);
  });

  it('defines an explicit green token for positive cash movement', () => {
    expect(UI_THEME.color.cashPositive).toBe(0x2f8f62);
    expect(UI_THEME.text.positive).toBe('#2F8F62');
  });
});
