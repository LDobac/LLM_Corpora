import { GAME_TEXT } from '../game/content/GameText';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

export const RESEARCH_COMPLETION_NOTIFICATION_TIMING = {
  standardDurationMs: 1_000,
  singularityDurationMs: 2_000,
} as const;

export const RESEARCH_COMPLETION_NOTIFICATION_MOTION = {
  enterDurationMs: 160,
  exitDurationMs: 140,
  enterOffsetY: -10,
  enterScale: 0.96,
  exitOffsetY: -8,
  exitScale: 0.97,
} as const;

export type ResearchCompletionNotificationKind = 'standard' | 'singularity';

export interface ActiveResearchNotificationSource {
  readonly researchId: string;
  readonly researchLabel: string;
}

export interface ResearchCompletionNotificationPresentation {
  readonly researchId: string;
  readonly researchLabel: string;
  readonly kind: ResearchCompletionNotificationKind;
  readonly title: string;
  readonly message: string;
  readonly durationMs: number;
  readonly dismissible: boolean;
}

export interface ResearchCompletionNotificationLayout {
  readonly centerX: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

export function createResearchCompletionNotificationPresentation(
  researchId: string,
  researchLabel: string,
  kind: ResearchCompletionNotificationKind = 'standard',
): ResearchCompletionNotificationPresentation {
  const singularity = kind === 'singularity';
  return {
    researchId,
    researchLabel,
    kind,
    title: singularity
      ? GAME_TEXT.research.singularityCompletionNotificationTitle
      : GAME_TEXT.research.completionNotificationTitle,
    message: singularity
      ? GAME_TEXT.research.singularityCompletionNotificationMessage
      : GAME_TEXT.research.completionNotificationMessage(researchLabel),
    durationMs: singularity
      ? RESEARCH_COMPLETION_NOTIFICATION_TIMING.singularityDurationMs
      : RESEARCH_COMPLETION_NOTIFICATION_TIMING.standardDurationMs,
    dismissible: !singularity,
  };
}

export function createSingularityResearchCompletionNotificationPresentation(
  research: ActiveResearchNotificationSource,
): ResearchCompletionNotificationPresentation {
  return createResearchCompletionNotificationPresentation(
    research.researchId,
    research.researchLabel,
    'singularity',
  );
}

export function resolveCompletedResearchNotification(
  previousActiveResearch: ActiveResearchNotificationSource | null,
  currentTree: readonly ResearchTreeDisplayItem[],
): ResearchCompletionNotificationPresentation | null {
  const completed = resolveCompletedResearchTransitionTarget(previousActiveResearch, currentTree);
  return completed === null
    ? null
    : createResearchCompletionNotificationPresentation(completed.id, completed.label);
}

export function resolveCompletedResearchTransitionTarget(
  previousActiveResearch: ActiveResearchNotificationSource | null,
  currentTree: readonly ResearchTreeDisplayItem[],
): ResearchTreeDisplayItem | null {
  if (previousActiveResearch === null) return null;
  const research = currentTree.find((item) => item.id === previousActiveResearch.researchId);
  if (research === undefined) {
    throw new Error(`Missing completed-research lookup target '${previousActiveResearch.researchId}'.`);
  }
  return research.status === 'completed' ? research : null;
}

export function getResearchCompletionNotificationLayout(
  viewportWidth: number,
  kind: ResearchCompletionNotificationKind,
): ResearchCompletionNotificationLayout {
  return {
    centerX: viewportWidth / 2,
    top: 82,
    width: kind === 'singularity' ? 360 : 320,
    height: kind === 'singularity' ? 64 : 60,
    depth: UI_LAYER_DEPTH.researchCompletionNotification,
  };
}

export function getResearchCompletionNotificationExitDelay(durationMs: number): number {
  return Math.max(0, durationMs - RESEARCH_COMPLETION_NOTIFICATION_MOTION.exitDurationMs);
}
