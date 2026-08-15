export type BridgeBayVisualPhase =
  | 'empty'
  | 'approach'
  | 'pre_sit'
  | 'sit_out'
  | 'work'
  | 'exit_sit'
  | 'depart';

export interface BridgeBayVisualState {
  readonly phase: BridgeBayVisualPhase;
  readonly actorResearcherId: string | null;
}

export interface BridgeBaySeatAssignmentProjection {
  readonly seatItemId: string;
  readonly assignedResearcherId: string | null;
}

export function createBridgeBaySeatAssignmentProjections(
  placedItems: readonly { readonly itemId: string; readonly visualKey: string }[],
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
    .filter((item) => item.visualKey === 'research-seat')
    .map((item) => ({
      seatItemId: item.itemId,
      assignedResearcherId: researcherBySeatId.get(item.itemId) ?? null,
    }));
}

export interface BridgeBayScheduledTransition {
  cancel(): void;
}

export type BridgeBayVisualScheduler = (
  delayMilliseconds: number,
  callback: () => void,
) => BridgeBayScheduledTransition;

/**
 * The accepted package contains state frames but no playback timebase. Keep the
 * visual-only timing centralized until a later package revision supplies one.
 */
export const BRIDGE_BAY_VISUAL_PHASE_DURATION_MS = {
  approach: 400,
  pre_sit: 400,
  sit_out: 400,
  exit_sit: 400,
  depart: 400,
} as const satisfies Readonly<Record<Exclude<BridgeBayVisualPhase, 'empty' | 'work'>, number>>;

const NEXT_PHASE: Readonly<Partial<Record<BridgeBayVisualPhase, BridgeBayVisualPhase>>> = {
  approach: 'pre_sit',
  pre_sit: 'sit_out',
  sit_out: 'work',
  exit_sit: 'depart',
  depart: 'empty',
};

export class BridgeBayVisualStateController {
  private readonly states = new Map<string, BridgeBayVisualState>();
  private readonly timers = new Map<string, BridgeBayScheduledTransition>();

  constructor(
    private readonly schedule: BridgeBayVisualScheduler,
    private readonly onTimedChange: (seatItemId: string, state: BridgeBayVisualState) => void,
  ) {}

  rebuild(seats: readonly BridgeBaySeatAssignmentProjection[]): void {
    this.cancelAllTimers();
    this.states.clear();
    for (const seat of seats) {
      this.states.set(seat.seatItemId, seat.assignedResearcherId === null
        ? { phase: 'empty', actorResearcherId: null }
        : { phase: 'work', actorResearcherId: seat.assignedResearcherId });
    }
  }

  reconcile(seats: readonly BridgeBaySeatAssignmentProjection[]): void {
    const retainedSeatIds = new Set(seats.map((seat) => seat.seatItemId));
    for (const seatItemId of this.states.keys()) {
      if (retainedSeatIds.has(seatItemId)) continue;
      this.cancelTimer(seatItemId);
      this.states.delete(seatItemId);
    }

    const authoritativeSeatByResearcher = new Map(
      seats
        .filter((seat): seat is BridgeBaySeatAssignmentProjection & { readonly assignedResearcherId: string } => seat.assignedResearcherId !== null)
        .map((seat) => [seat.assignedResearcherId, seat.seatItemId]),
    );
    for (const [seatItemId, state] of this.states) {
      if (state.actorResearcherId === null) continue;
      const authoritativeSeatId = authoritativeSeatByResearcher.get(state.actorResearcherId);
      if (authoritativeSeatId !== undefined && authoritativeSeatId !== seatItemId) {
        this.setState(seatItemId, { phase: 'empty', actorResearcherId: null });
      }
    }

    for (const seat of seats) {
      const current = this.states.get(seat.seatItemId);
      if (current === undefined) {
        this.states.set(seat.seatItemId, seat.assignedResearcherId === null
          ? { phase: 'empty', actorResearcherId: null }
          : { phase: 'approach', actorResearcherId: seat.assignedResearcherId });
        this.scheduleNext(seat.seatItemId);
        continue;
      }

      if (seat.assignedResearcherId === null) {
        if (current.phase === 'empty' || current.phase === 'exit_sit' || current.phase === 'depart') continue;
        this.setState(seat.seatItemId, { phase: 'exit_sit', actorResearcherId: current.actorResearcherId });
        continue;
      }

      const preservesAssignedPhase = current.actorResearcherId === seat.assignedResearcherId
        && current.phase !== 'empty'
        && current.phase !== 'exit_sit'
        && current.phase !== 'depart';
      if (preservesAssignedPhase) continue;
      this.setState(seat.seatItemId, { phase: 'approach', actorResearcherId: seat.assignedResearcherId });
    }
  }

  get(seatItemId: string): BridgeBayVisualState | undefined {
    return this.states.get(seatItemId);
  }

  dispose(): void {
    this.cancelAllTimers();
    this.states.clear();
  }

  private setState(seatItemId: string, state: BridgeBayVisualState): void {
    this.cancelTimer(seatItemId);
    this.states.set(seatItemId, state);
    this.scheduleNext(seatItemId);
  }

  private scheduleNext(seatItemId: string): void {
    const state = this.states.get(seatItemId);
    if (state === undefined || state.phase === 'empty' || state.phase === 'work') return;
    const expectedPhase = state.phase;
    const handle = this.schedule(BRIDGE_BAY_VISUAL_PHASE_DURATION_MS[expectedPhase], () => {
      if (this.timers.get(seatItemId) !== handle) return;
      this.timers.delete(seatItemId);
      const current = this.states.get(seatItemId);
      if (current?.phase !== expectedPhase) return;
      const nextPhase = NEXT_PHASE[expectedPhase];
      if (nextPhase === undefined) return;
      const next = {
        phase: nextPhase,
        actorResearcherId: nextPhase === 'empty' ? null : current.actorResearcherId,
      } satisfies BridgeBayVisualState;
      this.states.set(seatItemId, next);
      this.onTimedChange(seatItemId, next);
      this.scheduleNext(seatItemId);
    });
    this.timers.set(seatItemId, handle);
  }

  private cancelTimer(seatItemId: string): void {
    this.timers.get(seatItemId)?.cancel();
    this.timers.delete(seatItemId);
  }

  private cancelAllTimers(): void {
    for (const timer of this.timers.values()) timer.cancel();
    this.timers.clear();
  }
}
