import { GAME_TEXT } from '../game/content/GameText';

export const TUTORIAL_TUTOR_PANEL = Object.freeze({
  horizontalInset: 22,
  logoTopInset: 12,
  logoDisplaySize: 40,
  headerCopyGap: 12,
  speakerTopInset: 11,
  titleTopInset: 27,
  instructionTopInset: 64,
  instructionActionGap: 12,
  actionHeight: 34,
  bottomInset: 13,
  minimumHeight: 142,
  instructionRightReserve: 176,
});

export type TutorialTutorChannel = 'start' | 'promotion' | 'finance';

interface TutorialTutorPresentationInput {
  readonly channel: TutorialTutorChannel;
  readonly step: string;
  readonly title: string;
  readonly instruction: string;
}

export interface TutorialTutorPresentation {
  readonly speakerLabel: string;
  readonly streamKey: string;
  readonly title: string;
  readonly instruction: string;
}

interface TutorialTutorPanelLayoutInput {
  readonly panelLeft: number;
  readonly panelTop: number;
  readonly panelWidth: number;
  readonly instructionRightReserve?: number;
}

interface TutorialTutorGuidanceInput {
  readonly gameplayActive: boolean;
  readonly startTutorialActive: boolean;
  readonly promotionTutorialActive: boolean;
  readonly financeTutorialActive: boolean;
}

export function createTutorialTutorPresentation(
  input: TutorialTutorPresentationInput,
): TutorialTutorPresentation {
  return {
    speakerLabel: GAME_TEXT.tutorial.tutorLabel,
    streamKey: `${input.channel}:${input.step}`,
    title: input.title,
    instruction: input.instruction,
  };
}

export function createTutorialTutorPanelLayout(input: TutorialTutorPanelLayoutInput) {
  const config = TUTORIAL_TUTOR_PANEL;
  const instructionRightReserve = Math.max(0, input.instructionRightReserve ?? 0);
  const logoCenterX = input.panelLeft + config.horizontalInset + config.logoDisplaySize / 2;
  const headerCopyLeft = logoCenterX + config.logoDisplaySize / 2 + config.headerCopyGap;
  return {
    logo: {
      centerX: logoCenterX,
      centerY: input.panelTop + config.logoTopInset + config.logoDisplaySize / 2,
      size: config.logoDisplaySize,
    },
    speaker: {
      left: headerCopyLeft,
      top: input.panelTop + config.speakerTopInset,
    },
    title: {
      left: headerCopyLeft,
      top: input.panelTop + config.titleTopInset,
    },
    instruction: {
      left: input.panelLeft + config.horizontalInset,
      top: input.panelTop + config.instructionTopInset,
      width: Math.max(
        1,
        input.panelWidth - config.horizontalInset * 2 - instructionRightReserve,
      ),
    },
  } as const;
}

export function getTutorialTutorPanelHeight(instructionHeight: number): number {
  const config = TUTORIAL_TUTOR_PANEL;
  const normalizedInstructionHeight = Number.isFinite(instructionHeight)
    ? Math.max(0, instructionHeight)
    : 0;
  return Math.max(
    config.minimumHeight,
    config.instructionTopInset
      + normalizedInstructionHeight
      + config.instructionActionGap
      + config.actionHeight
      + config.bottomInset,
  );
}

export function isTutorialTutorGuidanceActive(input: TutorialTutorGuidanceInput): boolean {
  return input.gameplayActive && (
    input.startTutorialActive
    || input.promotionTutorialActive
    || input.financeTutorialActive
  );
}
