import { GAME_TEXT } from '../game/content/GameText';

export type PauseMenuState = 'closed' | 'open' | 'main-menu-confirmation';

export type EscapeAction =
  | 'cancel-domain-confirmation'
  | 'close-workspace'
  | 'open-pause-menu'
  | 'close-pause-menu'
  | 'close-main-menu-confirmation';

export const MAIN_MENU_EXIT_WARNING = '저장되지 않은 진행 상황은 사라지며 마지막 자동 저장 시점으로 돌아갑니다.';

export interface PauseControlItem {
  readonly input: string;
  readonly action: string;
}

export interface PauseControlGroup {
  readonly id: 'keyboard' | 'mouse';
  readonly label: string;
  readonly items: readonly PauseControlItem[];
}

export const PAUSE_CONTROL_GROUPS = [
  { id: 'keyboard', ...GAME_TEXT.workspace.pause.controlGroups.keyboard },
  { id: 'mouse', ...GAME_TEXT.workspace.pause.controlGroups.mouse },
] as const satisfies readonly PauseControlGroup[];

export const PAUSE_MENU_LAYOUT = {
  menu: { width: 780, height: 660 },
  header: {
    topOffset: -300,
    bottomOffset: -228,
    iconYOffset: -286,
    iconSize: 26,
    titleYOffset: -248,
    titleFontSize: 24,
  },
  guide: {
    width: 700,
    height: 350,
    topOffset: -210,
    cornerRadius: 10,
    horizontalPadding: 20,
    bottomPadding: 16,
    titleCenterYOffset: 20,
    titleFontSize: 12,
    groupTopOffset: 40,
    groupTitleCenterYOffset: 13,
    groupTitleFontSize: 12,
    columnCount: 2,
    columnGap: 20,
    dividerTopInset: 44,
    dividerBottomInset: 16,
    row: {
      firstCenterYOffset: 50,
      height: 42,
      gap: 48,
      badgeWidth: 108,
      badgeHeight: 24,
      badgeCornerRadius: 7,
      badgeFontSize: 11,
      actionGap: 14,
      actionFontSize: 11,
      actionLineSpacing: 2,
    },
  },
  confirmation: { width: 540, height: 300 },
  button: {
    width: 420,
    height: 44,
    firstCenterYOffset: 190,
    gap: 58,
  },
} as const;

export interface PauseLayoutRectangle {
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function createCenteredRectangle(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
): PauseLayoutRectangle {
  return {
    centerX,
    centerY,
    width,
    height,
    left: centerX - width / 2,
    right: centerX + width / 2,
    top: centerY - height / 2,
    bottom: centerY + height / 2,
  };
}

function createEdgeRectangle(
  left: number,
  top: number,
  width: number,
  height: number,
): PauseLayoutRectangle {
  return createCenteredRectangle(left + width / 2, top + height / 2, width, height);
}

export function getPauseMenuLayout(centerX: number, centerY: number) {
  const menu = createCenteredRectangle(
    centerX,
    centerY,
    PAUSE_MENU_LAYOUT.menu.width,
    PAUSE_MENU_LAYOUT.menu.height,
  );
  const header = createEdgeRectangle(
    menu.left,
    centerY + PAUSE_MENU_LAYOUT.header.topOffset,
    menu.width,
    PAUSE_MENU_LAYOUT.header.bottomOffset - PAUSE_MENU_LAYOUT.header.topOffset,
  );
  const guide = createEdgeRectangle(
    centerX - PAUSE_MENU_LAYOUT.guide.width / 2,
    centerY + PAUSE_MENU_LAYOUT.guide.topOffset,
    PAUSE_MENU_LAYOUT.guide.width,
    PAUSE_MENU_LAYOUT.guide.height,
  );
  const groupWidth = (
    guide.width
    - PAUSE_MENU_LAYOUT.guide.horizontalPadding * 2
    - PAUSE_MENU_LAYOUT.guide.columnGap * (PAUSE_MENU_LAYOUT.guide.columnCount - 1)
  ) / PAUSE_MENU_LAYOUT.guide.columnCount;
  const groupTop = guide.top + PAUSE_MENU_LAYOUT.guide.groupTopOffset;
  const groupHeight = guide.bottom - PAUSE_MENU_LAYOUT.guide.bottomPadding - groupTop;
  const groups = PAUSE_CONTROL_GROUPS.map((group, groupIndex) => {
    const left = guide.left
      + PAUSE_MENU_LAYOUT.guide.horizontalPadding
      + groupIndex * (groupWidth + PAUSE_MENU_LAYOUT.guide.columnGap);
    const bounds = createEdgeRectangle(left, groupTop, groupWidth, groupHeight);
    const rows = group.items.map((item, itemIndex) => {
      const centerYForRow = bounds.top
        + PAUSE_MENU_LAYOUT.guide.row.firstCenterYOffset
        + itemIndex * PAUSE_MENU_LAYOUT.guide.row.gap;
      const row = createCenteredRectangle(
        bounds.centerX,
        centerYForRow,
        bounds.width,
        PAUSE_MENU_LAYOUT.guide.row.height,
      );
      const badge = createCenteredRectangle(
        row.left + PAUSE_MENU_LAYOUT.guide.row.badgeWidth / 2,
        row.centerY,
        PAUSE_MENU_LAYOUT.guide.row.badgeWidth,
        PAUSE_MENU_LAYOUT.guide.row.badgeHeight,
      );
      return {
        ...row,
        item,
        badge,
        actionX: badge.right + PAUSE_MENU_LAYOUT.guide.row.actionGap,
        actionWidth: row.right - badge.right - PAUSE_MENU_LAYOUT.guide.row.actionGap,
      };
    });
    return {
      ...bounds,
      group,
      titleX: bounds.left,
      titleY: bounds.top + PAUSE_MENU_LAYOUT.guide.groupTitleCenterYOffset,
      rows,
    };
  });
  const firstButton = createCenteredRectangle(
    centerX,
    centerY + PAUSE_MENU_LAYOUT.button.firstCenterYOffset,
    PAUSE_MENU_LAYOUT.button.width,
    PAUSE_MENU_LAYOUT.button.height,
  );
  const secondButton = createCenteredRectangle(
    centerX,
    firstButton.centerY + PAUSE_MENU_LAYOUT.button.gap,
    PAUSE_MENU_LAYOUT.button.width,
    PAUSE_MENU_LAYOUT.button.height,
  );

  return {
    menu,
    header,
    headerIcon: {
      centerX,
      centerY: centerY + PAUSE_MENU_LAYOUT.header.iconYOffset,
      size: PAUSE_MENU_LAYOUT.header.iconSize,
    },
    headerTitle: {
      centerX,
      centerY: centerY + PAUSE_MENU_LAYOUT.header.titleYOffset,
    },
    guide,
    guideTitle: {
      centerX,
      centerY: guide.top + PAUSE_MENU_LAYOUT.guide.titleCenterYOffset,
    },
    divider: {
      x: centerX,
      top: guide.top + PAUSE_MENU_LAYOUT.guide.dividerTopInset,
      bottom: guide.bottom - PAUSE_MENU_LAYOUT.guide.dividerBottomInset,
    },
    groups,
    buttons: [firstButton, secondButton] as const,
  } as const;
}

export function getEscapeAction(input: {
  readonly pendingConfirmation: boolean;
  readonly workspaceOpen: boolean;
  readonly pauseMenu: PauseMenuState;
}): EscapeAction {
  if (input.pendingConfirmation) return 'cancel-domain-confirmation';
  if (input.pauseMenu === 'main-menu-confirmation') return 'close-main-menu-confirmation';
  if (input.pauseMenu === 'open') return 'close-pause-menu';
  if (input.workspaceOpen) return 'close-workspace';
  return 'open-pause-menu';
}

export function createPauseMenuSession(speed: number) {
  const interruptedActiveTime = speed !== 0;
  return {
    shouldPause: interruptedActiveTime,
    resumeOnClose: interruptedActiveTime,
  } as const;
}

export function shouldHandleEscapeShortcut(event: Pick<KeyboardEvent, 'repeat'>): boolean {
  return !event.repeat;
}

export function returnToMainMenuWithoutSaving(actions: {
  readonly discardPendingAutoSave: () => void;
  readonly stopOffice: () => void;
  readonly startMainMenu: () => void;
}): void {
  actions.discardPendingAutoSave();
  actions.stopOffice();
  actions.startMainMenu();
}
