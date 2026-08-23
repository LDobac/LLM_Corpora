import { MAIN_MENU_EXIT_WARNING } from './PauseMenuPresentation';

export const PAUSE_MENU_HEADER = { title: '설정 · 일시 정지' } as const;

export const TERMINAL_STATE_HEADER = { title: '파산' } as const;

export function getCalendarOverlayHeader(title: string): { readonly title: string } {
  return { title };
}

export const MAIN_MENU_EXIT_CONFIRMATION = {
  title: '메인 메뉴로 이동할까요?',
  warning: MAIN_MENU_EXIT_WARNING,
} as const;

export function getActionConfirmationHeader(actionTitle?: string): { readonly title: string } {
  return { title: actionTitle ?? '행동 확인' };
}
