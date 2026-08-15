export interface WorldDepthPoint {
  readonly x: number;
  readonly y: number;
}

export interface WorldDepthKey {
  readonly quantizedY: number;
  readonly quantizedX: number;
  readonly stableInstanceId: string;
}

export function projectPixelDepthAnchor(position: WorldDepthPoint, originPixels1x: readonly [number, number], depthAnchorPixels1x: readonly [number, number]): WorldDepthPoint {
  return {
    x: position.x + depthAnchorPixels1x[0] - originPixels1x[0],
    y: position.y + depthAnchorPixels1x[1] - originPixels1x[1],
  };
}

export function createWorldDepthKey(anchor: WorldDepthPoint, stableInstanceId: string): WorldDepthKey {
  return {
    quantizedY: Math.round(anchor.y * 1024),
    quantizedX: Math.round(anchor.x * 1024),
    stableInstanceId,
  };
}

export function compareWorldDepth(left: WorldDepthKey, right: WorldDepthKey): number {
  return left.quantizedY - right.quantizedY
    || left.quantizedX - right.quantizedX
    || compareUtf8(left.stableInstanceId, right.stableInstanceId);
}

function compareUtf8(left: string, right: string): number {
  const encoder = new TextEncoder();
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const length = Math.min(leftBytes.length, rightBytes.length);
  for (let index = 0; index < length; index += 1) {
    if (leftBytes[index] !== rightBytes[index]) return leftBytes[index]! - rightBytes[index]!;
  }
  return leftBytes.length - rightBytes.length;
}
