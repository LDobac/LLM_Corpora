import { UI_THEME } from './UiTheme';
import type { DailyGeneralCustomerHistoryEntry, GeneralCustomerDisplay } from '../game/domain/CustomerOperations';
import type { ModelBlockStats } from '../game/domain/ModelGraph';
import { createModelStatusPresentation } from './ModelStatusPresentation';

export type ManagementTab = 'overview' | 'facility' | 'servers' | 'staff' | 'research' | 'model' | 'campaign' | 'contracts' | 'loans';
export type PrimaryMenuId = 'research' | 'staff' | 'servers' | 'model' | 'finance' | 'facility';
export type DockIconId = 'flask' | 'staff-group' | 'server-rack' | 'connected-nodes' | 'bar-chart' | 'building';
export type UiIconId = DockIconId | 'calendar' | 'research-power' | 'electricity' | 'cash' | 'researcher' | 'pause' | 'play';

export interface PrimaryMenuItem {
  readonly id: PrimaryMenuId;
  readonly label: string;
  readonly icon: DockIconId;
}

export const PRIMARY_MENU_ITEMS: readonly PrimaryMenuItem[] = [
  { id: 'research', label: '연구', icon: 'flask' },
  { id: 'staff', label: '연구원', icon: 'staff-group' },
  { id: 'servers', label: '서버', icon: 'server-rack' },
  { id: 'model', label: '모델', icon: 'connected-nodes' },
  { id: 'finance', label: '재정', icon: 'bar-chart' },
  { id: 'facility', label: '시설', icon: 'building' },
] as const;

/** The office remains visually unchanged outside the floating Workspace. */
export const WORKSPACE_BACKDROP_ALPHA = 0;

interface RectangleLayout {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function rectangle(x: number, y: number, width: number, height: number): RectangleLayout {
  return { x, y, width, height, left: x, right: x + width, top: y, bottom: y + height };
}

export function getOverlayChromeLayout(width: number, height: number) {
  const frameInset = 10;
  const statusBar = rectangle(frameInset, frameInset, width - frameInset * 2, 60);
  const dockWidth = Math.min(720, width - 40);
  const dockHeight = 62;
  const dockBottom = height - 12;
  const bottomDock = rectangle((width - dockWidth) / 2, dockBottom - dockHeight, dockWidth, dockHeight);
  const workspace = rectangle(40, statusBar.bottom + 12, width - 80, bottomDock.top - statusBar.bottom - 24);
  return { statusBar, bottomDock, workspace } as const;
}

export function getPrimaryMenuForManagementTab(tab: ManagementTab): PrimaryMenuId {
  switch (tab) {
    case 'research':
    case 'staff':
    case 'servers':
    case 'model':
    case 'facility':
      return tab;
    default:
      return 'finance';
  }
}

export function getDefaultManagementTab(menu: PrimaryMenuId): ManagementTab {
  return menu === 'finance' ? 'overview' : menu;
}

export function getManagementTabForOfficeSelection(
  currentTab: ManagementTab,
  selection: {
    readonly researcherId?: string;
    readonly item?: { readonly kind: string; readonly workforceEffectType?: string };
  },
): ManagementTab {
  if (selection.researcherId !== undefined || selection.item?.workforceEffectType === 'research-seat') return 'staff';
  if (selection.item?.kind === 'server-rack') return 'servers';
  if (selection.item !== undefined) return 'facility';
  return currentTab;
}

export function createPrimaryMenuSelection(menu: PrimaryMenuId) {
  return { tab: getDefaultManagementTab(menu), managementScroll: 0 } as const;
}

export function getWorkspaceTransition(currentMenu: PrimaryMenuId, open: boolean, clickedMenu: PrimaryMenuId) {
  const selection = createPrimaryMenuSelection(clickedMenu);
  return { open: !(open && currentMenu === clickedMenu), ...selection } as const;
}

export function getDockButtonPresentation(active: boolean, hovered: boolean) {
  if (active) return {
    background: UI_THEME.color.primarySoft,
    backgroundAlpha: 1,
    border: UI_THEME.color.primary600,
    icon: UI_THEME.color.primary700,
    label: UI_THEME.text.primary,
    underline: UI_THEME.color.primary600,
  } as const;
  return {
    background: hovered ? UI_THEME.color.surface200 : UI_THEME.color.surface100,
    backgroundAlpha: hovered ? 1 : 0,
    border: UI_THEME.color.surface300,
    icon: UI_THEME.color.textMuted,
    label: UI_THEME.text.body,
    underline: null,
  } as const;
}

const DOCK_BUTTON_CONTENT = {
  iconSize: 20,
  iconCenterYRatio: -0.2,
  labelCenterYRatio: 0.24,
  labelSlotHeight: 18,
  horizontalPadding: 8,
} as const;

export function getDockButtonContentLayout(width: number, height: number) {
  if (width <= 0 || height <= 0) throw new Error('Dock button dimensions must be positive.');
  return {
    icon: {
      x: 0,
      y: height * DOCK_BUTTON_CONTENT.iconCenterYRatio,
      size: DOCK_BUTTON_CONTENT.iconSize,
    },
    label: {
      x: 0,
      y: height * DOCK_BUTTON_CONTENT.labelCenterYRatio,
      maxWidth: width - DOCK_BUTTON_CONTENT.horizontalPadding * 2,
      height: DOCK_BUTTON_CONTENT.labelSlotHeight,
      origin: { x: 0.5, y: 0.5 },
    },
  } as const;
}

export interface StatusBarInput {
  readonly dateTime: { readonly year: number; readonly month: number; readonly day: number; readonly hour: number };
  readonly cash: number;
  readonly totalResearchPower: number;
  readonly serverCapacityPerDay: number;
  readonly monthlyElectricity: number;
  readonly researcherCount: number;
  readonly hiringCapacity: number;
  readonly serviceModelPerformance: ModelBlockStats | null;
  readonly customers: GeneralCustomerDisplay;
  readonly customerHistory: readonly DailyGeneralCustomerHistoryEntry[];
}

export interface StatusMetricPresentation {
  readonly id: 'server-rack' | 'electricity' | 'cash';
  readonly label: string;
  readonly value: string;
}

export const STATUS_BAR_METRIC_ICON_X = {
  model: 194,
  customer: 290,
  'server-rack': 398,
  electricity: 570,
  cash: 742,
  'research-workforce': 920,
} as const;

export const STATUS_BAR_METRIC_LAYOUT = {
  model: { x: 182, width: 92 },
  customer: { x: 278, width: 106 },
  'server-rack': { x: 388, width: 162 },
  electricity: { x: 560, width: 162 },
  cash: { x: 732, width: 162 },
  'research-workforce': { x: 904, width: 132 },
} as const;

export const STATUS_BAR_CUSTOMER_BASE_BOUNDS = {
  ...STATUS_BAR_METRIC_LAYOUT.customer,
  y: 10,
  height: 60,
} as const;

export const CUSTOMER_STATUS_DETAILS_BOUNDS = {
  x: 344,
  y: 76,
  width: 544,
  height: 146,
} as const;

export function createStatusBarPresentation(input: StatusBarInput) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    date: `${input.dateTime.year}.${pad(input.dateTime.month)}.${pad(input.dateTime.day)}`,
    time: `${pad(input.dateTime.hour)}:00`,
    model: createModelStatusPresentation(input.serviceModelPerformance),
    metrics: [
      { id: 'server-rack', label: '서버 용량', value: `${input.serverCapacityPerDay.toLocaleString()} /일` },
      { id: 'electricity', label: '월 전력비', value: `${input.monthlyElectricity.toLocaleString()} C` },
      { id: 'cash', label: '자금', value: `${input.cash.toLocaleString()} C` },
    ] satisfies readonly StatusMetricPresentation[],
  } as const;
}

export function createStatusBarInputFromDisplayModel(view: {
  readonly dateTime: StatusBarInput['dateTime'];
  readonly cash: number;
  readonly workforce: { readonly totalResearchPower: number; readonly researchers: readonly unknown[]; readonly hiringCapacity: number };
  readonly server: { readonly totalCapacityPerDay: number };
  readonly economy: { readonly nextMonthlyUpkeep: { readonly amount: { readonly serverElectricity: number } } };
  readonly model: {
    readonly service: { readonly performance: ModelBlockStats } | null;
    readonly editing?: { readonly performance: ModelBlockStats };
  };
  readonly customers: GeneralCustomerDisplay;
  readonly customerHistory: readonly DailyGeneralCustomerHistoryEntry[];
}): StatusBarInput {
  return {
    dateTime: view.dateTime,
    cash: view.cash,
    totalResearchPower: view.workforce.totalResearchPower,
    serverCapacityPerDay: view.server.totalCapacityPerDay,
    monthlyElectricity: view.economy.nextMonthlyUpkeep.amount.serverElectricity,
    researcherCount: view.workforce.researchers.length,
    hiringCapacity: view.workforce.hiringCapacity,
    serviceModelPerformance: view.model.service?.performance ?? null,
    customers: view.customers,
    customerHistory: view.customerHistory,
  };
}
