export interface ResearcherOfficeTarget {
  readonly facilityId: string;
  readonly seatItemId: string;
  readonly origin: { readonly x: number; readonly y: number };
}

interface ResearcherAssignmentSource {
  readonly id: string;
  readonly assignment: { readonly seatItemId: string } | null;
}

interface ResearcherFacilitySource {
  readonly id: string;
  readonly placedItems: readonly {
    readonly itemId: string;
    readonly origin: { readonly x: number; readonly y: number };
  }[];
}

export function resolveResearcherOfficeTarget(
  facilities: readonly ResearcherFacilitySource[],
  researchers: readonly ResearcherAssignmentSource[],
  researcherId: string,
): ResearcherOfficeTarget | null {
  const seatItemId = researchers.find((researcher) => researcher.id === researcherId)?.assignment?.seatItemId;
  if (seatItemId === undefined) return null;
  for (const facility of facilities) {
    const seat = facility.placedItems.find((item) => item.itemId === seatItemId);
    if (seat !== undefined) return { facilityId: facility.id, seatItemId, origin: seat.origin };
  }
  return null;
}

export interface ResearcherOfficeNavigationInput {
  readonly facilities: readonly ResearcherFacilitySource[];
  readonly researchers: readonly ResearcherAssignmentSource[];
  readonly researcherId: string;
  readonly activeFacilityId: string | null;
  readonly closeWorkspace: () => void;
  readonly focusOffice: (target: ResearcherOfficeTarget) => void;
  readonly selectFacility: (facilityId: string) => void;
}

export function navigateToResearcherOffice(input: ResearcherOfficeNavigationInput): boolean {
  const target = resolveResearcherOfficeTarget(input.facilities, input.researchers, input.researcherId);
  if (target === null) return false;
  input.closeWorkspace();
  input.focusOffice(target);
  if (target.facilityId !== input.activeFacilityId) input.selectFacility(target.facilityId);
  return true;
}
