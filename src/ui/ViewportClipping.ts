export interface ViewportRectangle {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface CenteredRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly scale?: number;
}

export interface LocalRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Returns the visible portion in the control's unscaled, center-origin local coordinates. */
export function getClippedLocalRectangle(
  rectangle: CenteredRectangle,
  viewport: ViewportRectangle,
): LocalRectangle | null {
  const scale = rectangle.scale ?? 1;
  if (scale <= 0 || rectangle.width <= 0 || rectangle.height <= 0) return null;

  const halfWidth = rectangle.width * scale / 2;
  const halfHeight = rectangle.height * scale / 2;
  const left = Math.max(rectangle.x - halfWidth, viewport.left);
  const right = Math.min(rectangle.x + halfWidth, viewport.right);
  const top = Math.max(rectangle.y - halfHeight, viewport.top);
  const bottom = Math.min(rectangle.y + halfHeight, viewport.bottom);
  if (left >= right || top >= bottom) return null;

  return {
    x: ((left + right) / 2 - rectangle.x) / scale,
    y: ((top + bottom) / 2 - rectangle.y) / scale,
    width: (right - left) / scale,
    height: (bottom - top) / scale,
  };
}
