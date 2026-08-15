export interface EllipseShadowContract {
  readonly centerPixels1x: readonly [number, number];
  readonly radiusPixels1x: readonly [number, number];
  readonly softRadiusPixels1x: number;
  readonly alpha: number;
  readonly color: number;
  readonly ringCount: number;
}

export interface EllipseShadowRing {
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusX: number;
  readonly radiusY: number;
  readonly alpha: number;
  readonly color: number;
}

export function createEllipseShadowRings(contract: EllipseShadowContract): readonly EllipseShadowRing[] {
  if (!Number.isInteger(contract.ringCount) || contract.ringCount < 1) throw new Error('Shadow ring count must be a positive integer.');
  const ringAlpha = 1 - ((1 - contract.alpha) ** (1 / contract.ringCount));
  return Array.from({ length: contract.ringCount }, (_, index) => {
    const progress = contract.ringCount === 1 ? 1 : index / (contract.ringCount - 1);
    const extension = contract.softRadiusPixels1x * (1 - progress);
    return {
      centerX: contract.centerPixels1x[0],
      centerY: contract.centerPixels1x[1],
      radiusX: contract.radiusPixels1x[0] + extension,
      radiusY: contract.radiusPixels1x[1] + extension,
      alpha: ringAlpha,
      color: contract.color,
    };
  });
}

export function getCompositeAlpha(alphas: readonly number[]): number {
  return 1 - alphas.reduce((transparency, alpha) => transparency * (1 - alpha), 1);
}
