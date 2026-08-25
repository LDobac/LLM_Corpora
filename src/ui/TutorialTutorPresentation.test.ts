import { describe, expect, it } from 'vitest';
import { GAME_TEXT } from '../game/content/GameText';
import {
  createTutorialTutorPanelLayout,
  getTutorialTutorPanelHeight,
  createTutorialTutorPresentation,
  isTutorialTutorGuidanceActive,
  TUTORIAL_TUTOR_PANEL,
} from './TutorialTutorPresentation';

describe('tutorial tutor presentation', () => {
  it.each([
    ['start', 'start-basic-research'],
    ['promotion', 'customer-inflow'],
    ['finance', 'availability'],
  ] as const)('uses one explicit LLM AI tutor identity for the %s tutorial', (channel, step) => {
    expect(createTutorialTutorPresentation({
      channel,
      step,
      title: '제목',
      instruction: '안내',
    })).toEqual({
      speakerLabel: GAME_TEXT.tutorial.tutorLabel,
      streamKey: `${channel}:${step}`,
      title: '제목',
      instruction: '안내',
    });
  });

  it('gives different tutorial steps distinct stream identities', () => {
    const first = createTutorialTutorPresentation({
      channel: 'promotion',
      step: 'customer-inflow',
      title: '제목',
      instruction: '안내',
    });
    const second = createTutorialTutorPresentation({
      channel: 'promotion',
      step: 'daily-cost',
      title: '제목',
      instruction: '안내',
    });

    expect(first.streamKey).not.toBe(second.streamKey);
  });

  it('reserves a stable logo header and full-width instruction region', () => {
    const layout = createTutorialTutorPanelLayout({
      panelLeft: 100,
      panelTop: 200,
      panelWidth: 620,
      instructionRightReserve: 176,
    });

    expect(layout.logo.size).toBe(TUTORIAL_TUTOR_PANEL.logoDisplaySize);
    expect(layout.speaker.left).toBeGreaterThan(layout.logo.centerX);
    expect(layout.title.left).toBe(layout.speaker.left);
    expect(layout.instruction).toEqual({
      left: 100 + TUTORIAL_TUTOR_PANEL.horizontalInset,
      top: 200 + TUTORIAL_TUTOR_PANEL.instructionTopInset,
      width: 620 - TUTORIAL_TUTOR_PANEL.horizontalInset * 2 - 176,
    });
  });

  it('sizes the panel from the complete instruction before streaming begins', () => {
    const instructionHeight = 48;

    expect(getTutorialTutorPanelHeight(instructionHeight)).toBe(
      TUTORIAL_TUTOR_PANEL.instructionTopInset
        + instructionHeight
        + TUTORIAL_TUTOR_PANEL.instructionActionGap
        + TUTORIAL_TUTOR_PANEL.actionHeight
        + TUTORIAL_TUTOR_PANEL.bottomInset,
    );
    expect(getTutorialTutorPanelHeight(-10)).toBe(TUTORIAL_TUTOR_PANEL.minimumHeight);
  });

  it('ends the tutor session when gameplay becomes inactive even if a tutorial flag remains active', () => {
    expect(isTutorialTutorGuidanceActive({
      gameplayActive: false,
      startTutorialActive: true,
      promotionTutorialActive: true,
      financeTutorialActive: true,
    })).toBe(false);
    expect(isTutorialTutorGuidanceActive({
      gameplayActive: true,
      startTutorialActive: false,
      promotionTutorialActive: false,
      financeTutorialActive: true,
    })).toBe(true);
  });
});
