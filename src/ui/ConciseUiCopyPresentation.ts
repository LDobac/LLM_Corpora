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

export function getActionConfirmationHeader(contractRisk: boolean):
  | { readonly title: '행동 확인' }
  | { readonly title: '위험한 변경 확인'; readonly warning: '계약 조건을 깨면 활성 기업 계약이 즉시 실패합니다.' } {
  return contractRisk
    ? {
        title: '위험한 변경 확인',
        warning: '계약 조건을 깨면 활성 기업 계약이 즉시 실패합니다.',
      }
    : { title: '행동 확인' };
}
