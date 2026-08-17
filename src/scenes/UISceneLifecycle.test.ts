import { describe, expect, it, vi } from 'vitest';
import { disposeUiSceneTransitionTween } from './UISceneLifecycle';

describe('UI scene lifecycle', () => {
  it('releases the tracked ending UI tween without requiring a camera', () => {
    const killTweensOf = vi.fn();
    const endingUiExitRoot = {};

    expect(() => disposeUiSceneTransitionTween(endingUiExitRoot, killTweensOf)).not.toThrow();
    expect(killTweensOf).toHaveBeenCalledWith(endingUiExitRoot);
    expect(() => disposeUiSceneTransitionTween(undefined, killTweensOf)).not.toThrow();
  });
});
