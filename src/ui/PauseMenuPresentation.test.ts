import { describe, expect, it } from 'vitest';
import {
  MAIN_MENU_EXIT_WARNING,
  createPauseMenuSession,
  getEscapeAction,
  returnToMainMenuWithoutSaving,
  shouldHandleEscapeShortcut,
} from './PauseMenuPresentation';

describe('pause menu presentation', () => {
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
