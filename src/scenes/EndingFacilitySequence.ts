import {
  createEndingPersonSequencePresentation,
  type EndingPersonSequencePresentation,
  type EndingTargetSource,
} from './EndingPresentation';

interface EndingFacilitySequencePorts {
  readonly getCurrentFacilityId: () => string | null;
  readonly getCurrentTargets: () => readonly EndingTargetSource[];
  readonly playPeople: (presentation: EndingPersonSequencePresentation) => boolean;
  readonly wait: (durationMs: number, complete: () => void) => void;
  readonly transitionDurationMs: number;
  readonly transitionTo: (facilityId: string, removedPersonIds: ReadonlySet<string>, complete: () => void) => void;
  readonly complete: () => void;
}

/** Coordinates visual-only person removal across already ordered facility visits. */
export class EndingFacilitySequenceController {
  private active = false;
  private runToken = 0;
  private readonly removedPersonIds = new Set<string>();

  constructor(private readonly ports: EndingFacilitySequencePorts) {}

  start(facilityIds: readonly string[], initialDelayMs: number, finalHoldMs: number): boolean {
    if (this.active || facilityIds.length === 0) return false;
    if (!Number.isFinite(initialDelayMs) || initialDelayMs < 0) {
      throw new Error('Ending facility initial delay must be a non-negative finite number.');
    }
    if (!Number.isFinite(finalHoldMs) || finalHoldMs < 0) {
      throw new Error('Ending facility final hold must be a non-negative finite number.');
    }
    if (!Number.isFinite(this.ports.transitionDurationMs) || this.ports.transitionDurationMs < 0) {
      throw new Error('Ending facility transition duration must be a non-negative finite number.');
    }
    this.active = true;
    this.removedPersonIds.clear();
    const token = ++this.runToken;
    const firstFacilityId = facilityIds[0]!;
    if (this.ports.getCurrentFacilityId() === firstFacilityId) {
      this.visit(facilityIds, 0, initialDelayMs, finalHoldMs, token);
    } else {
      const remainingInitialDelayMs = Math.max(0, initialDelayMs - this.ports.transitionDurationMs);
      this.ports.transitionTo(firstFacilityId, new Set(), () => {
        if (!this.isCurrent(token)) return;
        this.visit(facilityIds, 0, remainingInitialDelayMs, finalHoldMs, token);
      });
    }
    return true;
  }

  cancel(): void {
    this.active = false;
    this.runToken += 1;
    this.removedPersonIds.clear();
  }

  private visit(
    facilityIds: readonly string[],
    index: number,
    delayMs: number,
    finalHoldMs: number,
    token: number,
  ): void {
    if (!this.isCurrent(token)) return;
    const presentation = createEndingPersonSequencePresentation(
      this.ports.getCurrentTargets(),
      delayMs,
      this.removedPersonIds,
    );
    if (!this.ports.playPeople(presentation)) throw new Error('Ending facility person sequence could not start.');
    for (const target of presentation.targets) this.removedPersonIds.add(target.personId);
    this.ports.wait(presentation.completionAtMs, () => {
      if (!this.isCurrent(token)) return;
      const nextFacilityId = facilityIds[index + 1];
      if (nextFacilityId === undefined) {
        this.ports.wait(finalHoldMs, () => {
          if (!this.isCurrent(token)) return;
          this.active = false;
          this.ports.complete();
        });
        return;
      }
      this.ports.transitionTo(nextFacilityId, new Set(this.removedPersonIds), () => {
        this.visit(facilityIds, index + 1, 0, finalHoldMs, token);
      });
    });
  }

  private isCurrent(token: number): boolean {
    return this.active && this.runToken === token;
  }
}
