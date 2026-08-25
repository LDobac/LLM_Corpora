import { describe, expect, it } from 'vitest';
import {
  MAIN_MENU_EXIT_CONFIRMATION,
  PAUSE_MENU_HEADER,
  TERMINAL_STATE_HEADER,
  createActionConfirmationChromePresentation,
  getActionConfirmationHeader,
  getCalendarOverlayHeader,
} from './ConciseUiCopyPresentation';

describe('concise UI copy presentation', () => {
  it('uses only a title for self-explanatory pause and terminal states', () => {
    expect(PAUSE_MENU_HEADER).toEqual({ title: '설정 · 일시 정지' });
    expect(TERMINAL_STATE_HEADER).toEqual({ title: '파산' });
  });

  it('uses only the current month title for the self-explanatory calendar', () => {
    expect(getCalendarOverlayHeader('2026년 1월')).toEqual({ title: '2026년 1월' });
  });

  it('uses a concise generic header for action confirmation', () => {
    expect(getActionConfirmationHeader()).toEqual({ title: '행동 확인' });
  });

  it('uses the selected research title for a research confirmation', () => {
    expect(getActionConfirmationHeader('기초 언어 모델 연구')).toEqual({
      title: '기초 언어 모델 연구',
    });
  });

  it('uses sale-specific chrome for a furniture sale confirmation', () => {
    expect(createActionConfirmationChromePresentation({ kind: 'furniture-sale' })).toEqual({
      title: '판매하시겠습니까?',
      icon: 'cash',
      iconTone: 'danger',
      confirmLabel: '판매',
      confirmTone: 'danger',
    });
  });

  it('keeps one complete exit warning without a second redundant explanation', () => {
    expect(MAIN_MENU_EXIT_CONFIRMATION).toEqual({
      title: '메인 메뉴로 이동할까요?',
      warning: '저장되지 않은 진행 상황은 사라지며 마지막 자동 저장 시점으로 돌아갑니다.',
    });
  });
});
