import { describe, expect, it } from 'vitest';
import {
  MAIN_MENU_EXIT_CONFIRMATION,
  PAUSE_MENU_HEADER,
  TERMINAL_STATE_HEADER,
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

  it('omits generic confirmation guidance but retains consequential contract risk', () => {
    expect(getActionConfirmationHeader(false)).toEqual({ title: '행동 확인' });
    expect(getActionConfirmationHeader(true)).toEqual({
      title: '위험한 변경 확인',
      warning: '계약 조건을 깨면 활성 기업 계약이 즉시 실패합니다.',
    });
  });

  it('uses the selected research title for a research confirmation', () => {
    expect(getActionConfirmationHeader(false, '기초 언어 모델 연구')).toEqual({
      title: '기초 언어 모델 연구',
    });
    expect(getActionConfirmationHeader(true, '기초 언어 모델 연구')).toEqual({
      title: '기초 언어 모델 연구',
      warning: '계약 조건을 깨면 활성 기업 계약이 즉시 실패합니다.',
    });
  });

  it('keeps one complete exit warning without a second redundant explanation', () => {
    expect(MAIN_MENU_EXIT_CONFIRMATION).toEqual({
      title: '메인 메뉴로 이동할까요?',
      warning: '저장되지 않은 진행 상황은 사라지며 마지막 자동 저장 시점으로 돌아갑니다.',
    });
  });
});
