export interface AssignableResearcher {
  readonly id: string;
  readonly assignment: { readonly seatItemId: string } | null;
}

export interface ResearcherSeatAssignmentPresentation<T extends AssignableResearcher> {
  readonly seatItemId: string;
  readonly occupant: T | null;
  readonly candidates: readonly T[];
}

/** Keeps the domain order stable inside each assignment group. */
export function sortResearchersForStaffWorkspace<T extends AssignableResearcher>(
  researchers: readonly T[],
): readonly T[] {
  return [
    ...researchers.filter((researcher) => researcher.assignment === null),
    ...researchers.filter((researcher) => researcher.assignment !== null),
  ];
}

export function createResearcherSeatAssignmentPresentation<T extends AssignableResearcher>(
  seatItemId: string,
  researchers: readonly T[],
): ResearcherSeatAssignmentPresentation<T> {
  return {
    seatItemId,
    occupant: researchers.find((researcher) => researcher.assignment?.seatItemId === seatItemId) ?? null,
    candidates: researchers.filter((researcher) => researcher.assignment === null),
  };
}
