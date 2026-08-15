import type { CommandResult } from '../game/domain/GameController';

export interface EndingPersistenceRuntime {
  persistEndState(): Promise<void>;
  completeEndingAndPersist(): Promise<CommandResult>;
}

export type EndingFlowRunToken = number;

/** Guards asynchronous ending callbacks against Phaser reusing the same Scene instance for a later run. */
export class EndingFlowRunIdentity {
  private generation = 0;

  beginRun(): EndingFlowRunToken {
    this.generation += 1;
    return this.generation;
  }

  invalidate(token: EndingFlowRunToken): void {
    if (this.generation === token) this.generation += 1;
  }

  isCurrent(token: EndingFlowRunToken): boolean {
    return this.generation === token;
  }

  runIfCurrent(token: EndingFlowRunToken, action: () => void): boolean {
    if (!this.isCurrent(token)) return false;
    action();
    return true;
  }
}

/** The visual ending may begin only after its replayable ending snapshot is durable. */
export async function persistEndingBeforePresentation(
  runtime: EndingPersistenceRuntime,
  onReady: () => void,
): Promise<void> {
  await runtime.persistEndState();
  onReady();
}

/** The title transition may run only after the completed snapshot is durable. */
export async function completeEndingBeforeTitle(
  runtime: EndingPersistenceRuntime,
  onTitle: () => void,
): Promise<CommandResult> {
  const result = await runtime.completeEndingAndPersist();
  if (result.accepted) onTitle();
  return result;
}

/** Retries the already-completed snapshot without dispatching completion a second time. */
export async function retryCompletedEndingBeforeTitle(
  runtime: EndingPersistenceRuntime,
  onTitle: () => void,
): Promise<void> {
  await runtime.persistEndState();
  onTitle();
}
