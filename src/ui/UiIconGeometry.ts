export interface UiIconRectangleGeometry {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface UiIconLineGeometry {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface UiIconGeometry {
  readonly lineWidth: number;
  readonly rectangles: readonly UiIconRectangleGeometry[];
  readonly lines: readonly UiIconLineGeometry[];
}

const BAR_CHART_ICON_RATIOS = {
  axis: { left: -0.36, right: 0.36, top: -0.325, baseline: 0.325 },
  barWidth: 0.18,
  bars: [
    { x: -0.24, top: 0.045, height: 0.28 },
    { x: -0.05, top: -0.115, height: 0.44 },
    { x: 0.14, top: -0.275, height: 0.6 },
  ],
} as const;

const BUILDING_ICON_RATIOS = {
  main: { centerX: -0.04, centerY: 0, width: 0.64, height: 0.92 },
  annex: { centerX: 0.16, centerY: 0, width: 0.4, height: 0.64 },
  detail: { left: -0.26, right: -0.14, upperY: -0.18, lowerY: 0 },
} as const;

export function getUiIconLineWidth(size: number): number {
  assertPositiveSize(size);
  return Math.max(1.4, size / 13);
}

export function createBarChartIconGeometry(size: number): UiIconGeometry {
  assertPositiveSize(size);
  const axis = BAR_CHART_ICON_RATIOS.axis;

  return {
    lineWidth: getUiIconLineWidth(size),
    rectangles: BAR_CHART_ICON_RATIOS.bars.map((bar) => ({
      x: size * bar.x,
      y: size * bar.top,
      width: size * BAR_CHART_ICON_RATIOS.barWidth,
      height: size * bar.height,
    })),
    lines: [
      { x1: size * axis.left, y1: size * axis.baseline, x2: size * axis.left, y2: size * axis.top },
      { x1: size * axis.left, y1: size * axis.baseline, x2: size * axis.right, y2: size * axis.baseline },
    ],
  };
}

export function createBuildingIconGeometry(size: number): UiIconGeometry {
  assertPositiveSize(size);
  const main = centeredRectangle(size, BUILDING_ICON_RATIOS.main);
  const annex = centeredRectangle(size, BUILDING_ICON_RATIOS.annex);
  const detail = BUILDING_ICON_RATIOS.detail;

  return {
    lineWidth: getUiIconLineWidth(size),
    rectangles: [main, annex],
    lines: [
      { x1: size * detail.left, y1: size * detail.upperY, x2: size * detail.right, y2: size * detail.upperY },
      { x1: size * detail.left, y1: size * detail.lowerY, x2: size * detail.right, y2: size * detail.lowerY },
    ],
  };
}

function centeredRectangle(
  size: number,
  ratios: { readonly centerX: number; readonly centerY: number; readonly width: number; readonly height: number },
): UiIconRectangleGeometry {
  const width = size * ratios.width;
  const height = size * ratios.height;
  return {
    x: size * ratios.centerX - width / 2,
    y: size * ratios.centerY - height / 2,
    width,
    height,
  };
}

function assertPositiveSize(size: number): void {
  if (!Number.isFinite(size) || size <= 0) throw new Error('UI icon size must be a positive finite number.');
}
