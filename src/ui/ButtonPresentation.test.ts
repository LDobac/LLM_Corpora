import { describe, expect, it } from 'vitest';
import { getButtonPresentation, getButtonSurfaceAlpha, isPointInsideRectangle } from './ButtonPresentation';

describe('button presentation', () => {
  it('retains hover presentation for a stationary pointer inside rebuilt button bounds', () => {
    const bounds = { left: 10, right: 110, top: 20, bottom: 50 };

    expect(isPointInsideRectangle({ x: 60, y: 35 }, bounds)).toBe(true);
    expect(isPointInsideRectangle({ x: 111, y: 35 }, bounds)).toBe(false);
  });

  it('uses a light neutral treatment for controls placed on the common in-game chrome', () => {
    expect(getButtonPresentation('normal', 'light', false)).toEqual({
      fill: 0xf5f8fb,
      border: 0xaab8c7,
      label: '#3F4E61',
    });
    expect(getButtonPresentation('normal', 'light', true)).toEqual({
      fill: 0xeaf0f6,
      border: 0x2b6fa8,
      label: '#172435',
    });
  });

  it('keeps the dark neutral treatment available for intentional dark scenes', () => {
    expect(getButtonPresentation('normal', 'dark', false)).toEqual({
      fill: 0x17283a,
      border: 0x34485e,
      label: '#DBE6F1',
    });
  });

  it('keeps an icon-only control clickable without drawing a background or border', () => {
    expect(getButtonSurfaceAlpha(false, true, false)).toEqual({ fill: 0, border: 0 });
    expect(getButtonSurfaceAlpha(false, true, true)).toEqual({ fill: 0, border: 0 });
  });
});
