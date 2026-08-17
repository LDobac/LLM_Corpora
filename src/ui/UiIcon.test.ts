import { describe, expect, it } from 'vitest';
import { getDockButtonContentLayout } from './OverlayUiPresentation';
import {
  createBarChartIconGeometry,
  createBuildingIconGeometry,
  type UiIconGeometry,
} from './UiIconGeometry';

interface Bounds {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const WORKSPACE_ICON_CASES = [
  { label: 'facility', createGeometry: createBuildingIconGeometry },
  { label: 'finance', createGeometry: createBarChartIconGeometry },
] as const;

function getStrokeBounds(geometry: UiIconGeometry): Bounds {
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
  it('aligns every finance bar to the chart baseline', () => {
    const geometry = createBarChartIconGeometry(20);
    const baseline = geometry.lines.find((line) => line.y1 === line.y2)?.y1;

    expect(baseline).toBeDefined();
    geometry.rectangles.forEach((bar) => expect(bar.y + bar.height).toBeCloseTo(baseline!));
  });

  it.each(WORKSPACE_ICON_CASES.flatMap((icon) => [20, 24].map((size) => ({ ...icon, size }))))(
    'keeps the $size px $label icon centered inside its declared square',
    ({ createGeometry, size }) => {
      const bounds = getStrokeBounds(createGeometry(size));
      const half = size / 2;

      expect(bounds.left).toBeGreaterThanOrEqual(-half);
      expect(bounds.right).toBeLessThanOrEqual(half);
      expect(bounds.top).toBeGreaterThanOrEqual(-half);
      expect(bounds.bottom).toBeLessThanOrEqual(half);
      expect(Math.abs((bounds.left + bounds.right) / 2)).toBeLessThanOrEqual(0.5);
      expect(Math.abs((bounds.top + bounds.bottom) / 2)).toBeLessThanOrEqual(0.5);
    },
  );

  it.each(WORKSPACE_ICON_CASES)('keeps the $label dock icon above the label content area', ({ createGeometry }) => {
    const content = getDockButtonContentLayout((720 - 16) / 6 - 6, 62 - 12);
    const bounds = getStrokeBounds(createGeometry(content.icon.size));
    const iconBottom = content.icon.y + bounds.bottom;
    const labelTop = content.label.y - content.label.height / 2;

    expect(iconBottom).toBeLessThan(labelTop);
  });

  it.each(WORKSPACE_ICON_CASES)('keeps the $label header icon clear of its 46px tile border', ({ createGeometry }) => {
    const tileHalf = 46 / 2;
    const bounds = getStrokeBounds(createGeometry(24));
    const margins = {
      left: bounds.left + tileHalf,
      right: tileHalf - bounds.right,
      top: bounds.top + tileHalf,
      bottom: tileHalf - bounds.bottom,
    };

    Object.values(margins).forEach((margin) => expect(margin).toBeGreaterThanOrEqual(8));
  });
});
