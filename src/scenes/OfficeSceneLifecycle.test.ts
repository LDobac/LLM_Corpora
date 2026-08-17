import { describe, expect, it, vi } from 'vitest';
import { disposeOfficeSceneRun, shouldRebuildOfficeProjection } from './OfficeSceneLifecycle';

describe('office scene lifecycle', () => {
  it('rebuilds the world only when a world projection reference changes', () => {
    const facilities = [{}];
    const researchers = [{}];
    const installedServers = [{}];
    const current = { facilities, researchers, installedServers };

    expect(shouldRebuildOfficeProjection(undefined, current)).toBe(true);
    expect(shouldRebuildOfficeProjection(current, { facilities, researchers, installedServers })).toBe(false);
    expect(shouldRebuildOfficeProjection(current, { facilities: [{}], researchers, installedServers })).toBe(true);
    expect(shouldRebuildOfficeProjection(current, { facilities, researchers: [{}], installedServers })).toBe(true);
    expect(shouldRebuildOfficeProjection(current, { facilities, researchers, installedServers: [{}] })).toBe(true);
  });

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
