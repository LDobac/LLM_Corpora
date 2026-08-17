import { describe, expect, it } from 'vitest';
import { getDockButtonContentLayout } from './OverlayUiPresentation';
import { createBuildingIconGeometry } from './UiIconGeometry';

interface Bounds {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function getStrokeBounds(geometry: ReturnType<typeof createBuildingIconGeometry>): Bounds {
  const xValues = geometry.rectangles.flatMap((rectangle) => [rectangle.x, rectangle.x + rectangle.width]);
  const yValues = geometry.rectangles.flatMap((rectangle) => [rectangle.y, rectangle.y + rectangle.height]);
  geometry.lines.forEach((line) => {
    xValues.push(line.x1, line.x2);
    yValues.push(line.y1, line.y2);
  });
  const strokeRadius = geometry.lineWidth / 2;

  return {
    left: Math.min(...xValues) - strokeRadius,
    right: Math.max(...xValues) + strokeRadius,
    top: Math.min(...yValues) - strokeRadius,
    bottom: Math.max(...yValues) + strokeRadius,
  };
}

describe('UI icon geometry', () => {
  it.each([20, 24])('keeps the %ipx facility icon centered inside its declared square', (size) => {
    const bounds = getStrokeBounds(createBuildingIconGeometry(size));
    const half = size / 2;

    expect(bounds.left).toBeGreaterThanOrEqual(-half);
    expect(bounds.right).toBeLessThanOrEqual(half);
    expect(bounds.top).toBeGreaterThanOrEqual(-half);
    expect(bounds.bottom).toBeLessThanOrEqual(half);
    expect(Math.abs((bounds.left + bounds.right) / 2)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((bounds.top + bounds.bottom) / 2)).toBeLessThanOrEqual(0.5);
  });

  it('keeps the facility dock icon above the label content area', () => {
    const content = getDockButtonContentLayout((720 - 16) / 6 - 6, 62 - 12);
    const bounds = getStrokeBounds(createBuildingIconGeometry(content.icon.size));
    const iconBottom = content.icon.y + bounds.bottom;
    const labelTop = content.label.y - content.label.height / 2;

    expect(iconBottom).toBeLessThan(labelTop);
  });

  it('keeps the facility header icon clear of its 46px tile border', () => {
    const tileHalf = 46 / 2;
    const bounds = getStrokeBounds(createBuildingIconGeometry(24));
    const margins = {
      left: bounds.left + tileHalf,
      right: tileHalf - bounds.right,
      top: bounds.top + tileHalf,
      bottom: tileHalf - bounds.bottom,
    };

    Object.values(margins).forEach((margin) => expect(margin).toBeGreaterThanOrEqual(8));
  });
});
