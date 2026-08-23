export type BridgeBayVisualPhase = 'empty' | 'work';

export interface BridgeBayVisualState {
  readonly phase: BridgeBayVisualPhase;
  readonly actorResearcherId: string | null;
}

export interface BridgeBaySeatAssignmentProjection {
  readonly seatItemId: string;
  readonly assignedResearcherId: string | null;
}

export function createBridgeBaySeatAssignmentProjections(
  placedItems: readonly {
    readonly itemId: string;
    readonly visualKey: string;
    readonly workforceEffect?: { readonly type: 'research-seat' | 'research-bonus' };
  }[],
  researchers: readonly { readonly id: string; readonly assignment: { readonly seatItemId: string } | null }[],
): readonly BridgeBaySeatAssignmentProjection[] {
  const researcherBySeatId = new Map<string, string>();
  for (const researcher of researchers) {
    if (researcher.assignment === null) continue;
    if (researcherBySeatId.has(researcher.assignment.seatItemId)) {
      throw new Error('A Bridge Bay seat cannot project more than one researcher.');
    }
    researcherBySeatId.set(researcher.assignment.seatItemId, researcher.id);
  }
  return placedItems
    .filter((item) => item.workforceEffect?.type === 'research-seat')
    .map((item) => ({
      seatItemId: item.itemId,
      assignedResearcherId: researcherBySeatId.get(item.itemId) ?? null,
    }));
}

export class BridgeBayVisualStateController {
  private readonly states = new Map<string, BridgeBayVisualState>();

  rebuild(seats: readonly BridgeBaySeatAssignmentProjection[]): void {
    this.states.clear();
    for (const seat of seats) {
      this.states.set(seat.seatItemId, seat.assignedResearcherId === null
        ? { phase: 'empty', actorResearcherId: null }
        : { phase: 'work', actorResearcherId: seat.assignedResearcherId });
    }
  }

  reconcile(seats: readonly BridgeBaySeatAssignmentProjection[]): void {
    this.states.clear();
    for (const seat of seats) {
      this.states.set(seat.seatItemId, seat.assignedResearcherId === null
        ? { phase: 'empty', actorResearcherId: null }
        : { phase: 'work', actorResearcherId: seat.assignedResearcherId });
    }
  }

  get(seatItemId: string): BridgeBayVisualState | undefined {
    return this.states.get(seatItemId);
  }

  dispose(): void {
    this.states.clear();
  }
}
