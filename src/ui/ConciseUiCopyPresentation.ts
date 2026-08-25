import { MAIN_MENU_EXIT_WARNING } from './PauseMenuPresentation';
import { GAME_TEXT } from '../game/content/GameText';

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

export function createActionConfirmationChromePresentation(input: {
  readonly kind: 'default' | 'furniture-sale';
  readonly actionTitle?: string | undefined;
}): {
  readonly title: string;
  readonly icon: 'research-power' | 'cash';
  readonly iconTone: 'primary' | 'danger';
  readonly confirmLabel: string;
  readonly confirmTone: 'primary' | 'danger';
} {
  if (input.kind === 'furniture-sale') {
    return {
      title: GAME_TEXT.workspace.furnitureSaleConfirmation.title,
      icon: 'cash',
      iconTone: 'danger',
      confirmLabel: GAME_TEXT.workspace.sell,
      confirmTone: 'danger',
    };
  }
  return {
    title: getActionConfirmationHeader(input.actionTitle).title,
    icon: 'research-power',
    iconTone: 'primary',
    confirmLabel: GAME_TEXT.common.confirm,
    confirmTone: 'primary',
  };
}
