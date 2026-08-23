import { GAME_TEXT } from '../game/content/GameText';

export interface SeatedResearcher {
  readonly id: string;
  readonly assignment: { readonly seatItemId: string } | null;
}

export interface ResearchDeskManagementPresentation<TResearcher extends SeatedResearcher, TCandidate> {
  readonly seatItemId: string;
  readonly mode: 'vacant' | 'occupied';
  readonly occupant: TResearcher | null;
  readonly candidates: readonly TCandidate[];
}

export function createResearchDeskManagementPresentation<
  TResearcher extends SeatedResearcher,
  TCandidate,
>(
  seatItemId: string,
  researchers: readonly TResearcher[],
  recruitmentCandidates: readonly TCandidate[],
): ResearchDeskManagementPresentation<TResearcher, TCandidate> {
  const occupant = researchers.find((researcher) => researcher.assignment?.seatItemId === seatItemId) ?? null;
  return {
    seatItemId,
    mode: occupant === null ? 'vacant' : 'occupied',
    occupant,
    candidates: recruitmentCandidates,
  };
}

export function getResearcherHireFailureMessage(reason: string): string {
  const copy = GAME_TEXT.workspace.researcherHireFailure;
  if (reason === 'insufficient-cash') return copy.insufficientCash;
  if (reason === 'unknown-recruitment-candidate') return copy.candidateUnavailable;
  if (reason === 'invalid-research-seat') return copy.invalidSeat;
  if (reason === 'researcher-hiring-capacity-reached') return copy.hiringCapacityReached;
  if (reason === 'game-over' || reason === 'tutorial-input-blocked') return copy.unavailable;
  return copy.generic;
}

export function getNextAvailableResearcherId(
  startSequence: number,
  existingIds: readonly string[],
): { readonly id: string; readonly nextSequence: number } {
  const usedIds = new Set(existingIds);
  let nextSequence = Number.isSafeInteger(startSequence) && startSequence > 0 ? startSequence : 1;
  let id = `researcher-${nextSequence++}`;
  while (usedIds.has(id)) id = `researcher-${nextSequence++}`;
  return { id, nextSequence };
}
