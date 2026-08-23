export type ResearchDeskManagementMode = 'vacant' | 'occupied';

export interface ResearchDeskVerticalRect {
  readonly top: number;
  readonly height: number;
}

export interface ResearchDeskManagementLayout {
  readonly panelHeight: number;
  readonly titleY: number;
  readonly currentResearcher: {
    readonly headingY: number;
    readonly card: ResearchDeskVerticalRect;
  } | null;
  readonly recruitment: {
    readonly headingY: number;
    readonly rerollButton: {
      readonly centerY: number;
      readonly height: number;
    };
    readonly failureMessageY: number;
    readonly candidateCards: readonly ResearchDeskVerticalRect[];
  } | null;
}

const OCCUPIED_PANEL_HEIGHT = 640;
const VACANT_PANEL_HEIGHT = 580;

function createCandidateCards(
  candidateCount: number,
  startY: number,
  height: number,
  gap: number,
): readonly ResearchDeskVerticalRect[] {
  return Array.from({ length: candidateCount }, (_, index) => ({
    top: startY + index * (height + gap),
    height,
  }));
}

export function createResearchDeskManagementLayout(
  mode: ResearchDeskManagementMode,
  candidateCount: number,
): ResearchDeskManagementLayout {
  const normalizedCandidateCount = Math.max(0, Math.floor(candidateCount));
  if (mode === 'occupied') {
    return {
      panelHeight: OCCUPIED_PANEL_HEIGHT,
      titleY: 25,
      currentResearcher: {
        headingY: 64,
        card: { top: 84, height: 72 },
      },
      recruitment: {
        headingY: 174,
        rerollButton: { centerY: 210, height: 34 },
        failureMessageY: 210,
        candidateCards: createCandidateCards(normalizedCandidateCount, 238, 68, 6),
      },
    };
  }

  return {
    panelHeight: VACANT_PANEL_HEIGHT,
    titleY: 25,
    currentResearcher: null,
    recruitment: {
      headingY: 76,
      rerollButton: { centerY: 116, height: 34 },
      failureMessageY: 116,
      candidateCards: createCandidateCards(normalizedCandidateCount, 146, 76, 8),
    },
  };
}
