import { GAME_TEXT } from '../game/content/GameText';
import type {
  FinanceTabTutorialsState,
  LoanTutorialStep,
} from '../game/domain/FinanceTabTutorial';
import type { ManagementTab } from './OverlayUiPresentation';
import { TUTORIAL_TUTOR_PANEL } from './TutorialTutorPresentation';

export type FinanceTabTutorialTargetKey = 'loans:products';
export type FinanceTabTutorialDisplayState = Pick<FinanceTabTutorialsState, 'loans'>;

export const FINANCE_TAB_TUTORIAL_PANEL_LAYOUT = Object.freeze({
  preferredWidth: 640,
  minimumSideWidth: 480,
  screenInset: 20,
  targetGap: 20,
  minimumHeight: TUTORIAL_TUTOR_PANEL.minimumHeight,
  horizontalInset: TUTORIAL_TUTOR_PANEL.horizontalInset,
  titleTopInset: TUTORIAL_TUTOR_PANEL.titleTopInset,
  instructionTopInset: TUTORIAL_TUTOR_PANEL.instructionTopInset,
  instructionActionGap: TUTORIAL_TUTOR_PANEL.instructionActionGap,
  actionWidth: 154,
  actionHeight: TUTORIAL_TUTOR_PANEL.actionHeight,
  actionGap: 15,
  actionRightInset: 14,
  bottomInset: TUTORIAL_TUTOR_PANEL.bottomInset,
});

interface FinanceTabTutorialPanelLayoutInput {
  readonly viewport: { readonly width: number; readonly height: number };
  readonly target: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } | null;
  readonly instructionHeight: number;
}

export interface FinanceTabTutorialPresentation {
  readonly tutorial: 'loans';
  readonly step: LoanTutorialStep;
  readonly title: string;
  readonly instruction: string;
  readonly targetKey: FinanceTabTutorialTargetKey;
  readonly action: 'next' | 'finish';
}

export type FinanceTabTutorialCommand = {
  readonly type: 'finance-tab-tutorial/start';
  readonly tutorial: 'loans';
};

export function getFinanceTabTutorialPanelLayout(input: FinanceTabTutorialPanelLayoutInput) {
  const config = FINANCE_TAB_TUTORIAL_PANEL_LAYOUT;
  const horizontal = getFinanceTabTutorialPanelHorizontalLayout(input.viewport, input.target);
  const instructionHeight = Math.max(0, input.instructionHeight);
  const panelHeight = Math.max(
    config.minimumHeight,
    config.instructionTopInset
      + instructionHeight
      + config.instructionActionGap
      + config.actionHeight
      + config.bottomInset,
  );
  const panelTop = getFinanceTabTutorialPanelTop(
    input.viewport,
    input.target,
    horizontal.placedBesideTarget,
    panelHeight,
  );
  const panelRight = horizontal.left + horizontal.width;
  const panelBottom = panelTop + panelHeight;
  const instructionTop = panelTop + config.instructionTopInset;
  const actionTop = instructionTop + instructionHeight + config.instructionActionGap;
  const secondaryActionCenterX = panelRight - config.actionRightInset - config.actionWidth / 2;
  const primaryActionCenterX = secondaryActionCenterX - config.actionWidth - config.actionGap;

  return {
    panel: {
      left: horizontal.left,
      right: panelRight,
      top: panelTop,
      bottom: panelBottom,
      centerX: horizontal.left + horizontal.width / 2,
      centerY: panelTop + panelHeight / 2,
      width: horizontal.width,
      height: panelHeight,
    },
    title: {
      left: horizontal.left + config.horizontalInset,
      top: panelTop + config.titleTopInset,
    },
    instruction: {
      left: horizontal.left + config.horizontalInset,
      top: instructionTop,
      width: horizontal.width - config.horizontalInset * 2,
    },
    actions: {
      top: actionTop,
      bottom: actionTop + config.actionHeight,
      centerY: actionTop + config.actionHeight / 2,
      primaryCenterX: primaryActionCenterX,
      secondaryCenterX: secondaryActionCenterX,
      width: config.actionWidth,
      height: config.actionHeight,
    },
  } as const;
}

function getFinanceTabTutorialPanelHorizontalLayout(
  viewport: FinanceTabTutorialPanelLayoutInput['viewport'],
  target: FinanceTabTutorialPanelLayoutInput['target'],
) {
  const config = FINANCE_TAB_TUTORIAL_PANEL_LAYOUT;
  const centeredWidth = Math.max(1, Math.min(config.preferredWidth, viewport.width - config.screenInset * 2));
  if (target === null) {
    return {
      left: (viewport.width - centeredWidth) / 2,
      width: centeredWidth,
      placedBesideTarget: false,
    } as const;
  }

  const targetRight = target.x + target.width;
  const rightAvailable = viewport.width - config.screenInset - targetRight - config.targetGap;
  const leftAvailable = target.x - config.targetGap - config.screenInset;
  if (Math.max(leftAvailable, rightAvailable) < config.minimumSideWidth) {
    return {
      left: (viewport.width - centeredWidth) / 2,
      width: centeredWidth,
      placedBesideTarget: false,
    } as const;
  }
  if (rightAvailable >= leftAvailable) {
    return {
      left: targetRight + config.targetGap,
      width: Math.min(config.preferredWidth, rightAvailable),
      placedBesideTarget: true,
    } as const;
  }
  const width = Math.min(config.preferredWidth, leftAvailable);
  return {
    left: target.x - config.targetGap - width,
    width,
    placedBesideTarget: true,
  } as const;
}

function getFinanceTabTutorialPanelTop(
  viewport: FinanceTabTutorialPanelLayoutInput['viewport'],
  target: FinanceTabTutorialPanelLayoutInput['target'],
  placedBesideTarget: boolean,
  panelHeight: number,
): number {
  const config = FINANCE_TAB_TUTORIAL_PANEL_LAYOUT;
  const maximumTop = Math.max(config.screenInset, viewport.height - config.screenInset - panelHeight);
  if (target === null) return maximumTop;
  if (placedBesideTarget) {
    const targetCenterY = target.y + target.height / 2;
    return clamp(targetCenterY - panelHeight / 2, config.screenInset, maximumTop);
  }

  const targetBottom = target.y + target.height;
  const topAvailable = target.y - config.targetGap - config.screenInset;
  const bottomAvailable = viewport.height - config.screenInset - targetBottom - config.targetGap;
  if (topAvailable >= panelHeight || topAvailable >= bottomAvailable) {
    return clamp(target.y - config.targetGap - panelHeight, config.screenInset, maximumTop);
  }
  return clamp(targetBottom + config.targetGap, config.screenInset, maximumTop);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function createFinanceTabTutorialPresentation(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
  loanProductLabels?: readonly string[],
): FinanceTabTutorialPresentation | null {
  if (tab === 'loans' && state.loans.status === 'active') {
    const step = state.loans.step;
    const copy = GAME_TEXT.financeTabTutorial.loans.steps[step];
    const instruction = typeof copy.instruction === 'function'
      ? copy.instruction(requireLoanProductLabels(loanProductLabels))
      : copy.instruction;
    return {
      tutorial: 'loans',
      step,
      ...copy,
      instruction,
      targetKey: 'loans:products',
      action: step === 'repayment-and-maturity' ? 'finish' : 'next',
    };
  }
  return null;
}

function requireLoanProductLabels(labels: readonly string[] | undefined): readonly string[] {
  if (labels === undefined) throw new Error('Missing loan product labels for finance tutorial.');
  return labels;
}

export function getFinanceTabTutorialCommandForTabEntry(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
): FinanceTabTutorialCommand | null {
  if (tab === 'loans' && state.loans.status === 'pending') {
    return { type: 'finance-tab-tutorial/start', tutorial: 'loans' };
  }
  return null;
}

export function isFinanceTabTutorialActive(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
): boolean {
  return tab === 'loans' && state.loans.status === 'active';
}
