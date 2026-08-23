import type { PrimaryMenuId, UiIconId } from './OverlayUiPresentation';

export type ResearchWorkforceMetricWorkspace = Extract<PrimaryMenuId, 'research'>;

export interface ActiveResearchMetricInput {
  readonly researchLabel: string;
  readonly progress: number;
  readonly requiredResearchPoints: number;
}

export interface ResearchWorkforceMetricInput {
  readonly totalResearchPower: number;
  readonly activeResearch: ActiveResearchMetricInput | null;
}

interface ResearchWorkforceMetricActionPresentation {
  readonly id: 'research-power';
  readonly topLine: string;
  readonly bottomLine: string;
  readonly icon: Extract<UiIconId, 'research-power'>;
  readonly workspace: ResearchWorkforceMetricWorkspace;
  readonly accessibleLabel: string;
}

export interface ResearchWorkforceMetricPresentation {
  /** Retains the legacy slot id while presenting research status only. */
  readonly slot: 'researcher';
  readonly base: ResearchWorkforceMetricActionPresentation;
  readonly progress: {
    readonly ratio: number;
    readonly percentLabel: string;
  } | null;
}

export function createResearchWorkforceMetricPresentation(
  input: ResearchWorkforceMetricInput,
): ResearchWorkforceMetricPresentation {
  const researchPower = formatResearchPower(input.totalResearchPower);
  if (input.activeResearch === null) {
    return {
      slot: 'researcher',
      base: {
        id: 'research-power',
        topLine: '연구력',
        bottomLine: researchPower,
        icon: 'research-power',
        workspace: 'research',
        accessibleLabel: `연구력 ${researchPower}, 연구 열기`,
      },
      progress: null,
    };
  }

  const progressRatio = getProgressRatio(
    input.activeResearch.progress,
    input.activeResearch.requiredResearchPoints,
  );
  const percentLabel = `${Math.floor(progressRatio * 100)}%`;
  return {
    slot: 'researcher',
    base: {
      id: 'research-power',
      topLine: `연구력 ${researchPower}`,
      bottomLine: input.activeResearch.researchLabel,
      icon: 'research-power',
      workspace: 'research',
      accessibleLabel: `연구력 ${researchPower}, ${input.activeResearch.researchLabel} ${percentLabel}, 연구 열기`,
    },
    progress: {
      ratio: progressRatio,
      percentLabel,
    },
  };
}

function getProgressRatio(progress: number, requiredResearchPoints: number): number {
  if (!Number.isFinite(progress) || !Number.isFinite(requiredResearchPoints) || requiredResearchPoints <= 0) return 0;
  return Math.max(0, Math.min(1, progress / requiredResearchPoints));
}

function formatResearchPower(totalResearchPower: number): string {
  return (Number.isFinite(totalResearchPower) ? Math.max(0, totalResearchPower) : 0).toLocaleString();
}
