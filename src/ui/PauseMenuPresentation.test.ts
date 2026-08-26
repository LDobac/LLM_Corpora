import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from '../game/content/GameText';
import {
  MAIN_MENU_EXIT_WARNING,
  PAUSE_CONTROL_GROUPS,
  PAUSE_MENU_LAYOUT,
  createPauseMenuSession,
  getPauseMenuLayout,
  getEscapeAction,
  returnToMainMenuWithoutSaving,
  shouldHandleEscapeShortcut,
} from './PauseMenuPresentation';

function isContained(
  inner: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number },
  outer: { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number },
): boolean {
  return inner.left >= outer.left
    && inner.right <= outer.right
    && inner.top >= outer.top
    && inner.bottom <= outer.bottom;
}

describe('pause menu presentation', () => {
  it('presents the supported keyboard and mouse controls as two structured groups', () => {
    expect(GAME_TEXT.workspace.pause.controls).toBe('게임 중 기본 조작');
    expect(GAME_TEXT.workspace.pause).not.toHaveProperty('shortcutHint');
    expect(PAUSE_CONTROL_GROUPS.map((group) => group.label)).toEqual(['키보드', '마우스']);
    expect(PAUSE_CONTROL_GROUPS[0]?.items).toEqual([
      { input: 'ESC', action: '창 닫기 / 일시 정지 메뉴 열기' },
      { input: 'SPACE', action: '시간 정지 / 재개' },
      { input: '1~4', action: '연구 / 시설 / 모델 / 재정' },
      { input: 'R', action: '배치 중 회전' },
    ]);
    expect(PAUSE_CONTROL_GROUPS[1]?.items).toEqual([
      { input: '좌클릭', action: '대상 선택 / 상호작용' },
      { input: '좌드래그', action: '월드 / 캔버스 이동' },
      { input: '휠', action: '확대·축소 / 목록 스크롤' },
      { input: '우클릭', action: '관리 가능한 가구·서버 랙 이동' },
      { input: '드래그 앤 드롭', action: '모델 블럭 배치 / 서버 설치' },
    ]);
  });

  it('keeps the pause guide and both actions separated inside a 1280 by 720 viewport', () => {
    const viewport = { left: 0, right: 1280, top: 0, bottom: 720 };
    const layout = getPauseMenuLayout(640, 360);

    expect(isContained(layout.menu, viewport)).toBe(true);
    expect(isContained(layout.header, layout.menu)).toBe(true);
    expect(isContained(layout.guide, layout.menu)).toBe(true);
    expect(layout.header.bottom).toBeLessThan(layout.guide.top);
    expect(layout.guide.bottom).toBeLessThan(layout.buttons[0]!.top);
    expect(layout.buttons[0]!.bottom).toBeLessThan(layout.buttons[1]!.top);
    expect(isContained(layout.buttons[0]!, layout.menu)).toBe(true);
    expect(isContained(layout.buttons[1]!, layout.menu)).toBe(true);
  });

  it('lays out the control guide as two non-overlapping readable columns', () => {
    const layout = getPauseMenuLayout(640, 360);
    const [keyboard, mouse] = layout.groups;

    expect(layout.groups).toHaveLength(PAUSE_MENU_LAYOUT.guide.columnCount);
    expect(keyboard!.right).toBeLessThan(mouse!.left);
    expect(layout.groups.every((group) => isContained(group, layout.guide))).toBe(true);
    expect(layout.groups.every((group) => group.rows.every((row) => isContained(row, group)))).toBe(true);
  });

  it('closes an open workspace before opening the pause settings menu', () => {
    expect(getEscapeAction({
      pendingConfirmation: false,
      workspaceOpen: true,
      pauseMenu: 'closed',
    })).toBe('close-workspace');

    expect(getEscapeAction({
      pendingConfirmation: false,
      workspaceOpen: false,
      pauseMenu: 'closed',
    })).toBe('open-pause-menu');
  });

  it('dismisses the topmost confirmation before other escape actions', () => {
    expect(getEscapeAction({
      pendingConfirmation: true,
      workspaceOpen: true,
      pauseMenu: 'closed',
    })).toBe('cancel-domain-confirmation');
    expect(getEscapeAction({
      pendingConfirmation: false,
      workspaceOpen: false,
      pauseMenu: 'main-menu-confirmation',
    })).toBe('close-main-menu-confirmation');
  });

  it('closes the pause settings menu when escape is pressed again', () => {
    expect(getEscapeAction({
      pendingConfirmation: false,
      workspaceOpen: false,
      pauseMenu: 'open',
    })).toBe('close-pause-menu');
  });

  it('resumes only when the pause settings menu interrupted active game time', () => {
    expect(createPauseMenuSession(2)).toEqual({ shouldPause: true, resumeOnClose: true });
    expect(createPauseMenuSession(30)).toEqual({ shouldPause: true, resumeOnClose: true });
    expect(createPauseMenuSession(0)).toEqual({ shouldPause: false, resumeOnClose: false });
  });

  it('warns that returning to the main menu discards unsaved progress', () => {
    expect(MAIN_MENU_EXIT_WARNING).toContain('저장되지 않은 진행 상황');
    expect(MAIN_MENU_EXIT_WARNING).toContain('마지막 자동 저장');
  });

  it('ignores repeated escape keydown events', () => {
    expect(shouldHandleEscapeShortcut({ repeat: false })).toBe(true);
    expect(shouldHandleEscapeShortcut({ repeat: true })).toBe(false);
  });

  it('returns to the main menu without requesting a save', () => {
    const actions: string[] = [];

    returnToMainMenuWithoutSaving({
      discardPendingAutoSave: () => actions.push('discard-pending-auto-save'),
      stopOffice: () => actions.push('stop-office'),
      startMainMenu: () => actions.push('start-main-menu'),
    });

    expect(actions).toEqual(['discard-pending-auto-save', 'stop-office', 'start-main-menu']);
  });
});
