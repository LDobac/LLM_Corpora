export interface PointLike {
  readonly x: number;
  readonly y: number;
}

export interface RectangleLike {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Retains hover feedback when an event-driven UI projection is rebuilt under a stationary pointer. */
export function isPointInsideRectangle(point: PointLike, rectangle: RectangleLike): boolean {
  return point.x >= rectangle.left
    && point.x <= rectangle.right
    && point.y >= rectangle.top
    && point.y <= rectangle.bottom;
}
