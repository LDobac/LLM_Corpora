import type { RuntimeRenderQualityProfile } from '../game/RuntimeRenderQuality';

interface ScrollFactorTarget<T> {
  setScrollFactor(x: number, y?: number): T;
}

/** Keeps a static Scene layer on the camera scroll that maps logical coordinates into the backbuffer. */
export function configureLogicalViewportLayer<T extends ScrollFactorTarget<T>>(layer: T): T {
  return layer.setScrollFactor(1, 1);
}

/** Compensates layers that must ignore an independently pannable camera's logical-centering scroll. */
export function getFixedLogicalViewportOffset(
  profile: RuntimeRenderQualityProfile,
): { readonly x: number; readonly y: number } {
  return {
    x: (profile.backbufferWidth - profile.logicalWidth) / 2,
    y: (profile.backbufferHeight - profile.logicalHeight) / 2,
  };
}
