import type { CommandResult } from '../game/domain/GameController';
import type { OfficeGameRuntime } from '../game/runtime/OfficeGameRuntime';

export const FACILITY_MOVE_TRANSITION = Object.freeze({
  fadeOutMs: 300,
  fadeInMs: 300,
  totalMs: 600,
});

interface FacilityTransitionPorts {
  readonly setInputEnabled: (enabled: boolean) => void;
  readonly fadeOut: (durationMs: number, complete: () => void) => void;
  readonly swapFacility: (facilityId: string) => void;
  readonly fadeIn: (durationMs: number, complete: () => void) => void;
}

export class FacilityTransitionController {
  private active = false;
  private runToken = 0;

  constructor(private readonly ports: FacilityTransitionPorts) {}

  isActive(): boolean { return this.active; }

  start(facilityId: string, onComplete?: () => void): boolean {
    if (this.active) return false;
    this.active = true;
    const runToken = ++this.runToken;
    this.ports.setInputEnabled(false);
    this.ports.fadeOut(FACILITY_MOVE_TRANSITION.fadeOutMs, () => {
      if (!this.isCurrentRun(runToken)) return;
      this.ports.swapFacility(facilityId);
      this.ports.fadeIn(FACILITY_MOVE_TRANSITION.fadeInMs, () => {
        if (!this.isCurrentRun(runToken)) return;
        this.active = false;
        this.ports.setInputEnabled(true);
        onComplete?.();
      });
    });
    return true;
  }

  cancel(restoreInput = true): void {
    if (!this.active) return;
    this.active = false;
    this.runToken += 1;
    if (restoreInput) this.ports.setInputEnabled(true);
  }

  private isCurrentRun(runToken: number): boolean {
    return this.active && this.runToken === runToken;
  }
}

export function contractFacilityAndSelect(
  runtime: Pick<OfficeGameRuntime, 'dispatch'>,
  facilityDefinitionId: string,
  facilityId: string,
  selectFacility: (facilityId: string) => void,
  closeWorkspace: () => void,
): CommandResult {
  const result = runtime.dispatch({ type: 'facility/contract', facilityDefinitionId, facilityId });
  if (result.accepted) {
    closeWorkspace();
    selectFacility(facilityId);
  }
  return result;
}
