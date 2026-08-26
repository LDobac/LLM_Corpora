import { isTutorialPassiveWaitStep, type TutorialState, type TutorialStep } from '../game/domain/Tutorial';
import { GAME_TEXT } from '../game/content/GameText';
import type { ManagementTab } from './OverlayUiPresentation';
import type { PromotionTutorialTargetKey } from './PromotionTutorialPresentation';
import type { FinanceTabTutorialTargetKey } from './FinanceTabTutorialPresentation';

export type TutorialTargetKey = PromotionTutorialTargetKey
  | FinanceTabTutorialTargetKey
  | `menu:${'research' | 'model' | 'facility'}`
  | 'time-controls'
  | 'research:progress'
  | 'research:start'
  | 'status:customers'
  | 'status:server-usage'
  | 'status:cash'
  | 'confirmation:confirm'
  | `model:slot:${string}`
  | `model:block:${string}`
  | 'model:apply'
  | `server:purchase:${string}`
  | `server:install:${string}`
  | `facility:purchase:${string}`
  | 'world:placement'
  | 'world:research-seat'
  | 'world:server-rack'
  | 'workforce:hire';

export interface TutorialRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface TutorialOverlayPresentation {
  readonly step: TutorialStep;
  readonly title: string;
  readonly instruction: string;
  readonly targetKey: TutorialTargetKey | null;
  readonly interactionTargetKeys: readonly TutorialTargetKey[];
  readonly focusTargetKeys: readonly TutorialTargetKey[];
  readonly showNext: boolean;
  readonly nextCommandType: TutorialNextCommandType | null;
  readonly finish: boolean;
}

export type TutorialNextCommandType =
  | 'tutorial/acknowledge-server-shortage'
  | 'tutorial/acknowledge-researcher-need';

export const TUTORIAL_SPOTLIGHT_PULSE = Object.freeze({
  cycleMilliseconds: 1_600,
  minScale: 1,
  maxScale: 1.055,
  minAlpha: 0.68,
  maxAlpha: 1,
});

export const TUTORIAL_SPOTLIGHT_PADDING = 7;

interface TutorialOverlayInput {
  readonly state: TutorialState;
  readonly workspaceOpen: boolean;
  readonly tab: ManagementTab;
  readonly pendingConfirmationType: string | null;
  readonly selectedModelMainSlotId: string | null;
  readonly nextModelPlacement: { readonly slotId: string; readonly blockId: string } | null;
  readonly serverDefinitionId?: string;
  readonly researchSeatDefinitionId?: string;
  readonly researcherSeatPopupOpen?: boolean;
  readonly serverRackPopupOpen?: boolean;
  readonly content?: {
    readonly basicResearchLabel: string;
    readonly serverLabel: string;
    readonly researchSeatLabel: string;
    readonly researcherRank: number;
  };
}

export function createTutorialOverlayPresentation(input: TutorialOverlayInput): TutorialOverlayPresentation | null {
  if (input.state.status !== 'active') return null;
  const step = input.state.step;
  if (isTutorialPassiveWaitStep(step)) return null;
  const targetKey = getTargetKey(input, step);
  const copy = getTutorialStepCopy(step, input.content);
  const nextCommandType = getNextCommandType(step);
  return {
    step,
    ...copy,
    targetKey,
    interactionTargetKeys: getInteractionTargetKeys(input, step, targetKey),
    focusTargetKeys: getFocusTargetKeys(step),
    showNext: nextCommandType !== null,
    nextCommandType,
    finish: step === 'finish-office-explanation',
  };
}

function getTutorialStepCopy(
  step: TutorialStep,
  content: TutorialOverlayInput['content'],
): { readonly title: string; readonly instruction: string } {
  if (step === 'start-basic-research') {
    const copy = GAME_TEXT.tutorial.steps['start-basic-research'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).basicResearchLabel) };
  }
  if (step === 'wait-basic-research') {
    const copy = GAME_TEXT.tutorial.steps['wait-basic-research'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).basicResearchLabel) };
  }
  if (step === 'purchase-server') {
    const copy = GAME_TEXT.tutorial.steps['purchase-server'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).serverLabel) };
  }
  if (step === 'install-server') {
    const copy = GAME_TEXT.tutorial.steps['install-server'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).serverLabel) };
  }
  if (step === 'explain-researcher-need') {
    const copy = GAME_TEXT.tutorial.steps['explain-researcher-need'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).researchSeatLabel) };
  }
  if (step === 'resume-research-team-funds') {
    const copy = GAME_TEXT.tutorial.steps['resume-research-team-funds'];
    const tutorialContent = requireTutorialContent(content);
    return {
      ...copy,
      instruction: copy.instruction(tutorialContent.researchSeatLabel, tutorialContent.researcherRank),
    };
  }
  if (step === 'wait-research-team-funds') {
    const copy = GAME_TEXT.tutorial.steps['wait-research-team-funds'];
    const tutorialContent = requireTutorialContent(content);
    return {
      ...copy,
      instruction: copy.instruction(tutorialContent.researchSeatLabel, tutorialContent.researcherRank),
    };
  }
  if (step === 'start-research-seat-placement') {
    const copy = GAME_TEXT.tutorial.steps['start-research-seat-placement'];
    const researchSeatLabel = requireTutorialContent(content).researchSeatLabel;
    return {
      title: copy.title(researchSeatLabel),
      instruction: copy.instruction(researchSeatLabel),
    };
  }
  if (step === 'place-research-seat') {
    const copy = GAME_TEXT.tutorial.steps['place-research-seat'];
    const researchSeatLabel = requireTutorialContent(content).researchSeatLabel;
    return {
      title: copy.title(researchSeatLabel),
      instruction: copy.instruction,
    };
  }
  if (step === 'hire-researcher') {
    const copy = GAME_TEXT.tutorial.steps['hire-researcher'];
    return { ...copy, instruction: copy.instruction(requireTutorialContent(content).researcherRank) };
  }
  const copy = GAME_TEXT.tutorial.steps[step];
  if (typeof copy.title !== 'string' || typeof copy.instruction !== 'string') {
    throw new Error(`Missing tutorial content formatter for step '${step}'.`);
  }
  return copy;
}

function requireTutorialContent(
  content: TutorialOverlayInput['content'],
): NonNullable<TutorialOverlayInput['content']> {
  if (content === undefined) throw new Error('Missing tutorial content presentation.');
  return content;
}

function getInteractionTargetKeys(
  input: TutorialOverlayInput,
  step: TutorialStep,
  targetKey: TutorialTargetKey | null,
): readonly TutorialTargetKey[] {
  if (
    step === 'place-starter-model'
    && input.workspaceOpen
    && input.tab === 'model'
    && input.nextModelPlacement !== null
    && input.selectedModelMainSlotId === input.nextModelPlacement.slotId
  ) {
    return [
      `model:block:${input.nextModelPlacement.blockId}`,
      `model:slot:${input.nextModelPlacement.slotId}`,
    ];
  }
  return targetKey === null ? [] : [targetKey];
}

function getFocusTargetKeys(step: TutorialStep): readonly TutorialTargetKey[] {
  if (step === 'resume-basic-research') {
    return ['research:progress'];
  }
  if (step === 'resume-customer-growth') {
    return ['status:customers', 'status:cash'];
  }
  if (step === 'explain-server-shortage') {
    return ['status:server-usage'];
  }
  if (step === 'resume-next-research-funds' || step === 'resume-research-team-funds') {
    return ['status:cash'];
  }
  if (step === 'explain-researcher-need') return ['research:progress'];
  return [];
}

function getTargetKey(input: TutorialOverlayInput, step: TutorialStep): TutorialTargetKey | null {
  if (step === 'start-basic-research' || step === 'start-next-research') {
    if (input.pendingConfirmationType === 'research/start') return 'confirmation:confirm';
    return input.workspaceOpen && input.tab === 'research' ? 'research:start' : 'menu:research';
  }
  if (
    step === 'resume-basic-research'
    || step === 'resume-customer-growth'
    || step === 'resume-next-research-funds'
    || step === 'resume-research-team-funds'
  ) return 'time-controls';
  if (step === 'place-starter-model') {
    if (!input.workspaceOpen || input.tab !== 'model') return 'menu:model';
    if (input.nextModelPlacement === null) return null;
    return input.selectedModelMainSlotId === input.nextModelPlacement.slotId
      ? `model:block:${input.nextModelPlacement.blockId}`
      : `model:slot:${input.nextModelPlacement.slotId}`;
  }
  if (step === 'apply-starter-model') return input.workspaceOpen && input.tab === 'model' ? 'model:apply' : 'menu:model';
  if (step === 'purchase-server') return input.serverRackPopupOpen ? `server:purchase:${requireTutorialContentId(input.serverDefinitionId, 'serverDefinitionId')}` : 'world:server-rack';
  if (step === 'install-server') return input.serverRackPopupOpen ? `server:install:${requireTutorialContentId(input.serverDefinitionId, 'serverDefinitionId')}` : 'world:server-rack';
  if (step === 'start-research-seat-placement') return input.workspaceOpen && input.tab === 'facility' ? `facility:purchase:${requireTutorialContentId(input.researchSeatDefinitionId, 'researchSeatDefinitionId')}` : 'menu:facility';
  if (step === 'place-research-seat') return 'world:placement';
  if (step === 'hire-researcher') return input.researcherSeatPopupOpen ? 'workforce:hire' : 'world:research-seat';
  if (step === 'open-office-overview') return 'menu:facility';
  return null;
}

function getNextCommandType(step: TutorialStep): TutorialNextCommandType | null {
  if (step === 'explain-server-shortage') return 'tutorial/acknowledge-server-shortage';
  if (step === 'explain-researcher-need') return 'tutorial/acknowledge-researcher-need';
  return null;
}

function requireTutorialContentId(value: string | undefined, field: string): string {
  if (value === undefined || value.trim() === '') throw new Error(`Missing tutorial content id '${field}'.`);
  return value;
}

export function createTutorialBlockers(
  viewport: { readonly width: number; readonly height: number },
  target: TutorialRectangle | readonly TutorialRectangle[] | null,
  padding: number,
): readonly TutorialRectangle[] {
  const targets = target === null ? [] : Array.isArray(target) ? target : [target];
  let blockers: readonly TutorialRectangle[] = [{ x: 0, y: 0, width: viewport.width, height: viewport.height }];
  for (const rectangle of targets) {
    const hole = {
      x: Math.max(0, rectangle.x - padding),
      y: Math.max(0, rectangle.y - padding),
      width: Math.max(0, Math.min(viewport.width, rectangle.x + rectangle.width + padding) - Math.max(0, rectangle.x - padding)),
      height: Math.max(0, Math.min(viewport.height, rectangle.y + rectangle.height + padding) - Math.max(0, rectangle.y - padding)),
    };
    blockers = blockers.flatMap((blocker) => subtractRectangle(blocker, hole));
  }
  return blockers;
}

export function createTutorialCustomerGrowthTarget(
  base: TutorialRectangle,
  serverUsageBar: { readonly centerY: number; readonly height: number },
): TutorialRectangle {
  const serverBarTop = serverUsageBar.centerY - serverUsageBar.height / 2;
  const visibleBottom = Math.max(
    base.y,
    Math.min(base.y + base.height, serverBarTop - TUTORIAL_SPOTLIGHT_PADDING),
  );
  return { ...base, height: visibleBottom - base.y };
}

function subtractRectangle(source: TutorialRectangle, hole: TutorialRectangle): readonly TutorialRectangle[] {
  const left = Math.max(source.x, hole.x);
  const top = Math.max(source.y, hole.y);
  const right = Math.min(source.x + source.width, hole.x + hole.width);
  const bottom = Math.min(source.y + source.height, hole.y + hole.height);
  if (left >= right || top >= bottom) return [source];
  return [
    { x: source.x, y: source.y, width: source.width, height: top - source.y },
    { x: source.x, y: top, width: left - source.x, height: bottom - top },
    { x: right, y: top, width: source.x + source.width - right, height: bottom - top },
    { x: source.x, y: bottom, width: source.width, height: source.y + source.height - bottom },
  ].filter((rectangle) => rectangle.width > 0 && rectangle.height > 0);
}

export function getTutorialSpotlightPulse(elapsedMilliseconds: number): { readonly scale: number; readonly alpha: number } {
  const elapsed = Number.isFinite(elapsedMilliseconds) ? Math.max(0, elapsedMilliseconds) : 0;
  const normalized = (elapsed % TUTORIAL_SPOTLIGHT_PULSE.cycleMilliseconds) / TUTORIAL_SPOTLIGHT_PULSE.cycleMilliseconds;
  const breath = (1 - Math.cos(normalized * Math.PI * 2)) / 2;
  return {
    scale: TUTORIAL_SPOTLIGHT_PULSE.minScale
      + (TUTORIAL_SPOTLIGHT_PULSE.maxScale - TUTORIAL_SPOTLIGHT_PULSE.minScale) * breath,
    alpha: TUTORIAL_SPOTLIGHT_PULSE.minAlpha
      + (TUTORIAL_SPOTLIGHT_PULSE.maxAlpha - TUTORIAL_SPOTLIGHT_PULSE.minAlpha) * breath,
  };
}
