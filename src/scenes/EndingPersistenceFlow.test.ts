import { describe, expect, it, vi } from 'vitest';
import {
  completeEndingBeforeTitle,
  EndingFlowRunIdentity,
  persistEndingBeforePresentation,
  retryCompletedEndingBeforeTitle,
  type EndingPersistenceRuntime,
} from './EndingPersistenceFlow';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

describe('ending persistence scene boundary', () => {
  it('does not begin the presentation until the ending state save finishes', async () => {
    const save = deferred<void>();
    const onReady = vi.fn();
    const runtime: EndingPersistenceRuntime = {
      persistEndState: () => save.promise,
      completeEndingAndPersist: async () => ({ accepted: true }),
    };

    const preparation = persistEndingBeforePresentation(runtime, onReady);
    await Promise.resolve();
    expect(onReady).not.toHaveBeenCalled();

    save.resolve();
    await preparation;
    expect(onReady).toHaveBeenCalledOnce();
  });

  it('returns to title only after completed state persistence and never on save failure', async () => {
    const completion = deferred<{ readonly accepted: true }>();
    const onTitle = vi.fn();
    const runtime: EndingPersistenceRuntime = {
      persistEndState: async () => undefined,
      completeEndingAndPersist: () => completion.promise,
    };

    const transition = completeEndingBeforeTitle(runtime, onTitle);
    await Promise.resolve();
    expect(onTitle).not.toHaveBeenCalled();

    completion.resolve({ accepted: true });
    await expect(transition).resolves.toEqual({ accepted: true });
    expect(onTitle).toHaveBeenCalledOnce();

    const failedTitle = vi.fn();
    const failedRuntime: EndingPersistenceRuntime = {
      persistEndState: async () => undefined,
      completeEndingAndPersist: async () => { throw new Error('storage unavailable'); },
    };
    await expect(completeEndingBeforeTitle(failedRuntime, failedTitle)).rejects.toThrow('storage unavailable');
    expect(failedTitle).not.toHaveBeenCalled();
  });

  it('rejects stale preparation and title callbacks from a previous scene run after a new run starts', async () => {
    const runs = new EndingFlowRunIdentity();
    const runA = runs.beginRun();
    const preparationA = deferred<void>();
    const completionA = deferred<{ readonly accepted: true }>();
    const beginA = vi.fn();
    const titleA = vi.fn();
    const runtimeA: EndingPersistenceRuntime = {
      persistEndState: () => preparationA.promise,
      completeEndingAndPersist: () => completionA.promise,
    };
    const pendingPreparationA = persistEndingBeforePresentation(runtimeA, () => runs.runIfCurrent(runA, beginA));
    const pendingCompletionA = completeEndingBeforeTitle(runtimeA, () => runs.runIfCurrent(runA, titleA));

    runs.invalidate(runA);
    const runB = runs.beginRun();
    const beginB = vi.fn();
    const titleB = vi.fn();
    const runtimeB: EndingPersistenceRuntime = {
      persistEndState: async () => undefined,
      completeEndingAndPersist: async () => ({ accepted: true }),
    };
    await persistEndingBeforePresentation(runtimeB, () => runs.runIfCurrent(runB, beginB));
    await completeEndingBeforeTitle(runtimeB, () => runs.runIfCurrent(runB, titleB));

    preparationA.resolve();
    completionA.resolve({ accepted: true });
    await Promise.all([pendingPreparationA, pendingCompletionA]);

    expect(beginA).not.toHaveBeenCalled();
    expect(titleA).not.toHaveBeenCalled();
    expect(beginB).toHaveBeenCalledOnce();
    expect(titleB).toHaveBeenCalledOnce();
  });

  it('allows retrying both the initial ending snapshot and the completed snapshot after a save failure', async () => {
    const begin = vi.fn();
    const title = vi.fn();
    let endingAttempts = 0;
    let completedAttempts = 0;
    const runtime: EndingPersistenceRuntime = {
      persistEndState: async () => {
        endingAttempts += 1;
        if (endingAttempts === 1) throw new Error('first ending save failed');
      },
      completeEndingAndPersist: async () => {
        completedAttempts += 1;
        throw new Error('completed save failed');
      },
    };

    await expect(persistEndingBeforePresentation(runtime, begin)).rejects.toThrow('first ending save failed');
    expect(begin).not.toHaveBeenCalled();
    await persistEndingBeforePresentation(runtime, begin);
    expect(begin).toHaveBeenCalledOnce();

    await expect(completeEndingBeforeTitle(runtime, title)).rejects.toThrow('completed save failed');
    expect(title).not.toHaveBeenCalled();
    await retryCompletedEndingBeforeTitle(runtime, title);
    expect(completedAttempts).toBe(1);
    expect(title).toHaveBeenCalledOnce();
  });
});
