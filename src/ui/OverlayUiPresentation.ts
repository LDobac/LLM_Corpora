import { UI_THEME } from './UiTheme';
import type { GeneralCustomerDisplay } from '../game/domain/CustomerOperations';
import type { ModelBlockStats } from '../game/domain/ModelGraph';
import { createModelStatusPresentation } from './ModelStatusPresentation';
import { BOTTOM_WORKSPACE_HEADER_HEIGHT, DEFAULT_SYSTEM_WORKSPACE_HEADER_HEIGHT } from './SystemWorkspaceLayout';
import type { FacilitySelectorIconId } from '../game/domain/Facilities';

export type ManagementTab = 'overview' | 'facility' | 'servers' | 'staff' | 'research' | 'model' | 'campaign' | 'contracts' | 'loans';
export type PrimaryMenuId = 'research' | 'staff' | 'servers' | 'model' | 'finance' | 'facility';
export type DockIconId = 'flask' | 'staff-group' | 'server-rack' | 'connected-nodes' | 'bar-chart' | 'building';
export type UiIconId = DockIconId | FacilitySelectorIconId | 'calendar' | 'research-power' | 'electricity' | 'cash' | 'researcher' | 'pause' | 'play' | 'settings';

export interface PrimaryMenuItem {
  readonly id: PrimaryMenuId;
  readonly label: string;
  readonly icon: DockIconId;
}

export type DockButtonVariant = 'labeled-rounded' | 'icon-only-circle';

export const LEFT_MENU_ITEMS: readonly PrimaryMenuItem[] = [
  { id: 'research', label: '연구', icon: 'flask' },
  { id: 'staff', label: '연구원', icon: 'staff-group' },
  { id: 'model', label: '모델', icon: 'connected-nodes' },
  { id: 'finance', label: '재정', icon: 'bar-chart' },
] as const;

export const BOTTOM_MENU_ITEMS: readonly PrimaryMenuItem[] = [
  { id: 'servers', label: '서버', icon: 'server-rack' },
  { id: 'facility', label: '시설', icon: 'building' },
] as const;

export const BOTTOM_DOCK_BUTTON_LAYOUT = {
  diameter: 50,
  gap: 14,
  surfaceHorizontalPadding: 10,
} as const;

export const BOTTOM_WORKSPACE_LAYOUT = {
  height: 356,
  viewportTopInset: 136,
  contentTopInset: 16,
  dockClearance: 12,
} as const;

export const PRIMARY_MENU_ITEMS: readonly PrimaryMenuItem[] = [
  ...LEFT_MENU_ITEMS,
  ...BOTTOM_MENU_ITEMS,
] as const;

/** The office remains visually unchanged outside the floating Workspace. */
export const WORKSPACE_BACKDROP_ALPHA = 0;

export const LEFT_RAIL_BUTTON_LAYOUT = {
  topPadding: 8,
  horizontalInset: 2,
  buttonHeight: 61,
  step: 69,
} as const;

export const LEFT_RAIL_WIDTH = 50;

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
  const leftRailHeight = LEFT_RAIL_BUTTON_LAYOUT.topPadding * 2
    + LEFT_RAIL_BUTTON_LAYOUT.buttonHeight
    + LEFT_RAIL_BUTTON_LAYOUT.step * (LEFT_MENU_ITEMS.length - 1);
  const leftRail = rectangle(frameInset, (height - leftRailHeight) / 2, LEFT_RAIL_WIDTH, leftRailHeight);
  const dockWidth = Math.min(720, width - 40);
  const dockHeight = 62;
  const dockBottom = height - 12;
  const bottomDock = rectangle((width - dockWidth) / 2, dockBottom - dockHeight, dockWidth, dockHeight);
  const workspaceLeft = leftRail.right + 12;
  const workspaceRight = width - frameInset;
  const workspace = rectangle(workspaceLeft, statusBar.bottom + 12, workspaceRight - workspaceLeft, bottomDock.top - statusBar.bottom - 24);
  return { statusBar, leftRail, bottomDock, workspace } as const;
}

export type OverlayChromeLayout = ReturnType<typeof getOverlayChromeLayout>;

export function isBottomDockMenu(menu: PrimaryMenuId): menu is 'servers' | 'facility' {
  return menu === 'servers' || menu === 'facility';
}

export function getWorkspaceLayoutForMenu(chrome: OverlayChromeLayout, menu: PrimaryMenuId) {
  const workspace = isBottomDockMenu(menu)
    ? rectangle(
      chrome.workspace.x,
      chrome.bottomDock.bottom - BOTTOM_WORKSPACE_LAYOUT.height,
      chrome.workspace.width,
      BOTTOM_WORKSPACE_LAYOUT.height,
    )
    : chrome.workspace;
  const viewportTopInset = isBottomDockMenu(menu)
    ? BOTTOM_WORKSPACE_HEADER_HEIGHT
    : menu === 'model'
      ? DEFAULT_SYSTEM_WORKSPACE_HEADER_HEIGHT
      : BOTTOM_WORKSPACE_LAYOUT.viewportTopInset;
  const viewportTop = workspace.top + viewportTopInset;
  const viewportBottom = isBottomDockMenu(menu)
    ? chrome.bottomDock.top - BOTTOM_WORKSPACE_LAYOUT.dockClearance
    : workspace.bottom - BOTTOM_WORKSPACE_LAYOUT.dockClearance;
  return {
    workspace,
    viewport: {
      top: viewportTop,
      bottom: viewportBottom,
      height: viewportBottom - viewportTop,
      contentStart: viewportTop + BOTTOM_WORKSPACE_LAYOUT.contentTopInset,
    },
  } as const;
}

export function getBottomDockSurfaceLayout(
  chrome: OverlayChromeLayout,
  workspaceOpen: boolean,
  activeMenu: PrimaryMenuId,
): RectangleLayout | null {
  if (!workspaceOpen || !isBottomDockMenu(activeMenu)) return null;
  const itemCount = BOTTOM_MENU_ITEMS.length;
  const groupWidth = itemCount * BOTTOM_DOCK_BUTTON_LAYOUT.diameter
    + (itemCount - 1) * BOTTOM_DOCK_BUTTON_LAYOUT.gap;
  const width = groupWidth + BOTTOM_DOCK_BUTTON_LAYOUT.surfaceHorizontalPadding * 2;
  return rectangle(
    chrome.bottomDock.x + (chrome.bottomDock.width - width) / 2,
    chrome.bottomDock.y,
    width,
    chrome.bottomDock.height,
  );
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

export function getDockButtonBackgroundGeometry(width: number, height: number, variant: DockButtonVariant) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Dock button dimensions must be positive.');
  }
  if (variant === 'icon-only-circle') {
    if (width !== height) throw new Error('Circular dock buttons require equal width and height.');
    return { kind: 'circle', radius: width / 2 } as const;
  }
  return {
    kind: 'rounded-rectangle',
    x: -width / 2,
    y: -height / 2,
    width,
    height,
    radius: UI_THEME.radius.control,
  } as const;
}

const DOCK_BUTTON_CONTENT = {
  iconSize: 20,
  iconCenterYRatio: -0.2,
  labelCenterYRatio: 0.24,
  labelSlotHeight: 18,
  horizontalPadding: 2,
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

export function getIconOnlyDockButtonContentLayout(diameter: number) {
  if (!Number.isFinite(diameter) || diameter <= 0) throw new Error('Dock button diameter must be positive.');
  return {
    icon: {
      x: 0,
      y: 0,
      size: Math.min(24, diameter * 0.48),
    },
  } as const;
}

export interface StatusBarInput {
  readonly dateTime: { readonly year: number; readonly month: number; readonly day: number; readonly hour: number };
  readonly cash: number;
  readonly totalResearchPower: number;
  readonly availableServerCapacityPerDay: number;
  readonly customerServerDemandPerDay: number;
  readonly researcherCount: number;
  readonly hiringCapacity: number;
  readonly serviceModelPerformance: ModelBlockStats | null;
  readonly maximumModelPerformance: ModelBlockStats;
  readonly customers: GeneralCustomerDisplay;
}

export interface StatusMetricPresentation {
  readonly id: 'cash';
  readonly label: string;
  readonly value: string;
}

const STATUS_BAR_METRICS_START_X = 190;
const STATUS_BAR_METRICS_TOTAL_WIDTH = 1_020;
const STATUS_BAR_METRIC_COUNT = 4;
const STATUS_BAR_METRIC_WIDTH = 204;
const STATUS_BAR_METRIC_GAP = (
  STATUS_BAR_METRICS_TOTAL_WIDTH - STATUS_BAR_METRIC_WIDTH * STATUS_BAR_METRIC_COUNT
) / (STATUS_BAR_METRIC_COUNT - 1);

function statusBarMetricSlot(index: number) {
  return {
    x: STATUS_BAR_METRICS_START_X + (STATUS_BAR_METRIC_WIDTH + STATUS_BAR_METRIC_GAP) * index,
    width: STATUS_BAR_METRIC_WIDTH,
  } as const;
}

export const STATUS_BAR_METRIC_LAYOUT = {
  model: statusBarMetricSlot(0),
  customer: statusBarMetricSlot(1),
  cash: statusBarMetricSlot(2),
  'research-workforce': statusBarMetricSlot(3),
} as const;

export const STATUS_BAR_METRIC_ICON_X = {
  model: STATUS_BAR_METRIC_LAYOUT.model.x + 12,
  customer: STATUS_BAR_METRIC_LAYOUT.customer.x + 12,
  cash: STATUS_BAR_METRIC_LAYOUT.cash.x + 12,
  'research-workforce': STATUS_BAR_METRIC_LAYOUT['research-workforce'].x + 12,
} as const;

export const STATUS_BAR_SETTINGS_BUTTON_LAYOUT = {
  x: 1_242,
  y: 40,
  size: 40,
  left: 1_222,
  right: 1_262,
  top: 20,
  bottom: 60,
} as const;

export const MODEL_STATUS_BAR_GRAPH_LAYOUT = {
  left: STATUS_BAR_METRIC_LAYOUT.model.x + 32,
  width: Math.round((STATUS_BAR_METRIC_LAYOUT.model.width - 42) * 0.7),
  firstCenterY: 24,
  barHeight: 6,
  barGap: 2,
} as const;

export const STATUS_BAR_CUSTOMER_BASE_BOUNDS = {
  ...STATUS_BAR_METRIC_LAYOUT.customer,
  y: 10,
  height: 60,
} as const;

export const CUSTOMER_SERVER_USAGE_BAR_LAYOUT = {
  left: STATUS_BAR_METRIC_LAYOUT.customer.x + 30,
  width: STATUS_BAR_METRIC_LAYOUT.customer.width - 46,
  centerY: 53,
  height: 8,
} as const;

export const STATUS_BAR_CASH_BASE_BOUNDS = {
  ...STATUS_BAR_METRIC_LAYOUT.cash,
  y: 10,
  height: 60,
} as const;

export const CASH_STATUS_DETAILS_BOUNDS = {
  x: 564,
  y: 76,
  width: 544,
  height: 190,
} as const;

export const CUSTOMER_STATUS_DETAILS_BOUNDS = {
  x: STATUS_BAR_METRIC_LAYOUT.customer.x,
  y: 76,
  width: 366,
  height: 146,
} as const;

export function createStatusBarPresentation(input: StatusBarInput) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    date: `${input.dateTime.year}.${pad(input.dateTime.month)}.${pad(input.dateTime.day)}`,
    time: `${pad(input.dateTime.hour)}:00`,
    model: createModelStatusPresentation(input.serviceModelPerformance, input.maximumModelPerformance),
    metrics: [
      { id: 'cash', label: '자금', value: `${input.cash.toLocaleString()} C` },
    ] satisfies readonly StatusMetricPresentation[],
  } as const;
}

export function createStatusBarInputFromDisplayModel(view: {
  readonly dateTime: StatusBarInput['dateTime'];
  readonly cash: number;
  readonly workforce: { readonly totalResearchPower: number; readonly researchers: readonly unknown[]; readonly hiringCapacity: number };
  readonly server: {
    readonly totalCapacityPerDay: number;
    readonly reservedCapacityPerDay: number;
    readonly availableToGeneralCustomersPerDay: number;
    readonly generalCustomerDemandPerDay: number;
  };
  readonly model: {
    readonly service: { readonly performance: ModelBlockStats } | null;
    readonly maximumPerformance: ModelBlockStats;
    readonly editing?: { readonly performance: ModelBlockStats };
  };
  readonly customers: GeneralCustomerDisplay;
}): StatusBarInput {
  return {
    dateTime: view.dateTime,
    cash: view.cash,
    totalResearchPower: view.workforce.totalResearchPower,
    availableServerCapacityPerDay: view.server.availableToGeneralCustomersPerDay,
    customerServerDemandPerDay: view.server.generalCustomerDemandPerDay,
    researcherCount: view.workforce.researchers.length,
    hiringCapacity: view.workforce.hiringCapacity,
    serviceModelPerformance: view.model.service?.performance ?? null,
    maximumModelPerformance: view.model.maximumPerformance,
    customers: view.customers,
  };
}
