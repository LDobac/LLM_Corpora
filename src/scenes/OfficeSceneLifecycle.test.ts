import { describe, expect, it, vi } from 'vitest';
import { disposeOfficeSceneRun } from './OfficeSceneLifecycle';

describe('office scene lifecycle', () => {
  it('releases run resources after Phaser has already removed the camera', () => {
    const disposeListeners = vi.fn();
    const unsubscribe = vi.fn();
    const clearEndingTargets = vi.fn();
    const input = { enabled: false };

    expect(() => disposeOfficeSceneRun({
      selectionListeners: { dispose: disposeListeners },
      unsubscribe,
      endingTargets: { clear: clearEndingTargets },
      input,
    })).not.toThrow();
    expect(disposeListeners).toHaveBeenCalledOnce();
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(clearEndingTargets).toHaveBeenCalledOnce();
    expect(input.enabled).toBe(true);
  });
});
