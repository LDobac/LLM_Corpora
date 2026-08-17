export type PauseMenuState = 'closed' | 'open' | 'main-menu-confirmation';

export type EscapeAction =
  | 'cancel-domain-confirmation'
  | 'close-workspace'
  | 'open-pause-menu'
  | 'close-pause-menu'
  | 'close-main-menu-confirmation';

export const MAIN_MENU_EXIT_WARNING = '저장되지 않은 진행 상황은 사라지며 마지막 자동 저장 시점으로 돌아갑니다.';

export const PAUSE_MENU_LAYOUT = {
  menu: { width: 470, height: 340 },
  confirmation: { width: 540, height: 300 },
  button: { width: 360, height: 44, gap: 56 },
} as const;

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
