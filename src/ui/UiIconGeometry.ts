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

const BUILDING_ICON_RATIOS = {
  main: { centerX: -0.04, centerY: 0, width: 0.64, height: 0.92 },
  annex: { centerX: 0.16, centerY: 0, width: 0.4, height: 0.64 },
  detail: { left: -0.26, right: -0.14, upperY: -0.18, lowerY: 0 },
} as const;

export function getUiIconLineWidth(size: number): number {
  assertPositiveSize(size);
  return Math.max(1.4, size / 13);
}

export function createBuildingIconGeometry(size: number) {
  assertPositiveSize(size);
  const main = centeredRectangle(size, BUILDING_ICON_RATIOS.main);
  const annex = centeredRectangle(size, BUILDING_ICON_RATIOS.annex);
  const detail = BUILDING_ICON_RATIOS.detail;

  return {
    lineWidth: getUiIconLineWidth(size),
    rectangles: [main, annex] as const,
    lines: [
      { x1: size * detail.left, y1: size * detail.upperY, x2: size * detail.right, y2: size * detail.upperY },
      { x1: size * detail.left, y1: size * detail.lowerY, x2: size * detail.right, y2: size * detail.lowerY },
    ] as const,
  } as const;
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
