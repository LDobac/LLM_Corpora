import { GAME_TEXT } from '../game/content/GameText';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

export const RESEARCH_COMPLETION_NOTIFICATION_TIMING = {
  standardDurationMs: 1_500,
  singularityDurationMs: 5_000,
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
  if (previousActiveResearch === null) return null;
  const completed = currentTree.find((research) => (
    research.id === previousActiveResearch.researchId
    && research.status === 'completed'
  ));
  return completed === undefined
    ? null
    : createResearchCompletionNotificationPresentation(completed.id, completed.label);
}

export function getResearchCompletionNotificationLayout(
  viewportWidth: number,
  kind: ResearchCompletionNotificationKind,
): ResearchCompletionNotificationLayout {
  return {
    centerX: viewportWidth / 2,
    top: 82,
    width: kind === 'singularity' ? 520 : 440,
    height: kind === 'singularity' ? 96 : 84,
    depth: UI_LAYER_DEPTH.researchCompletionNotification,
  };
}
