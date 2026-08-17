import { describe, expect, it } from 'vitest';
import {
  PRIMARY_MENU_ITEMS,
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
      { id: 'research', label: '연구 트리', icon: 'flask' },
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
    expect(createStatusBarInputFromDisplayModel({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      workforce: { totalResearchPower: 7, researchers: [{ id: 'a' }, { id: 'b' }], hiringCapacity: 4 },
      server: { totalCapacityPerDay: 45 },
      economy: { nextMonthlyUpkeep: { amount: { serverElectricity: 123 } } },
    })).toEqual({
      dateTime: { year: 2026, month: 1, day: 3, hour: 9 },
      cash: 1_500,
      totalResearchPower: 7,
      serverCapacityPerDay: 45,
      monthlyElectricity: 123,
      researcherCount: 2,
      hiringCapacity: 4,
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
    });

    expect(presentation.date).toBe('2026.01.03');
    expect(presentation.time).toBe('09:00');
    expect(presentation.metrics.map((metric) => [metric.label, metric.value])).toEqual([
      ['서버 용량', '45 /일'],
      ['월 전력비', '90 C'],
      ['자금', '1,500 C'],
    ]);
  });

  it('reserves the former researcher position for the combined research and workforce metric', () => {
    expect(STATUS_BAR_METRIC_ICON_X).toEqual({
      'server-rack': 398,
      electricity: 570,
      cash: 742,
      'research-workforce': 920,
    });
  });

  it('defines an explicit green token for positive cash movement', () => {
    expect(UI_THEME.color.cashPositive).toBe(0x2f8f62);
    expect(UI_THEME.text.positive).toBe('#2F8F62');
  });
});
