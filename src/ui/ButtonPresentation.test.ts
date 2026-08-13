import { describe, expect, it } from 'vitest';
import { isPointInsideRectangle } from './ButtonPresentation';

describe('button presentation', () => {
  it('retains hover presentation for a stationary pointer inside rebuilt button bounds', () => {
    const bounds = { left: 10, right: 110, top: 20, bottom: 50 };

    expect(isPointInsideRectangle({ x: 60, y: 35 }, bounds)).toBe(true);
    expect(isPointInsideRectangle({ x: 111, y: 35 }, bounds)).toBe(false);
  });
});
