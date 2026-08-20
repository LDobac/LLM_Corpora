import { describe, expect, it } from 'vitest';
import { getClippedLocalRectangle } from './ViewportClipping';

describe('viewport clipping', () => {
  const viewport = { left: 20, right: 180, top: 100, bottom: 220 } as const;

  it('keeps only the visible local hit area of a partially intersecting control', () => {
    expect(getClippedLocalRectangle({ x: 100, y: 90, width: 80, height: 40 }, viewport)).toEqual({
      x: 0,
      y: 15,
      width: 80,
      height: 10,
    });
  });

  it('maps the visible hit area back through a scaled control', () => {
    expect(getClippedLocalRectangle({ x: 10, y: 160, width: 80, height: 80, scale: 0.5 }, viewport)).toEqual({
      x: 30,
      y: 0,
      width: 20,
      height: 80,
    });
  });

  it('returns null when the control only touches or misses the viewport', () => {
    expect(getClippedLocalRectangle({ x: 100, y: 80, width: 80, height: 40 }, viewport)).toBeNull();
    expect(getClippedLocalRectangle({ x: 210, y: 160, width: 40, height: 40 }, viewport)).toBeNull();
  });
});
