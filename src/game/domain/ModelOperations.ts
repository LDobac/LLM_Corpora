import type { ModelBlockStats } from './ModelGraph';

const MODEL_OPERATION_DECIMAL_PRECISION = 12;

/** Tunable model-to-business conversion values. These are intentionally data, not rule constants. */
export interface ModelOperationsCatalog {
  readonly baseRequestSalePrice: number;
  readonly qualityRequestSalePricePerPoint: number;
  readonly minimumRequestSalePrice: number;
  readonly maximumRequestSalePrice: number;
  readonly baseServerBurden: number;
  readonly qualityServerBurdenPerPoint: number;
  readonly hallucinationServerBurdenReductionPerPoint: number;
  readonly generationSpeedServerBurdenReductionPerPoint: number;
  readonly contextWindowServerBurdenPerPoint: number;
  readonly minimumServerBurden: number;
  /** Converts the legacy signed generation-speed scale into a positive capacity factor. */
  readonly baseGenerationSpeedCapacityMultiplier: number;
  readonly generationSpeedCapacityMultiplierPerPoint: number;
  readonly minimumGenerationSpeedCapacityMultiplier: number;
  readonly maximumGenerationSpeedCapacityMultiplier: number;
}

export interface ModelOperatingMetrics {
  readonly requestSalePrice: number;
  /** Capacity units consumed per request. */
  readonly serverBurden: number;
}

export function createModelOperationsCatalog(input: ModelOperationsCatalog): ModelOperationsCatalog {
  const nonNegative = [
    'baseRequestSalePrice',
    'qualityRequestSalePricePerPoint',
    'baseServerBurden',
    'qualityServerBurdenPerPoint',
    'hallucinationServerBurdenReductionPerPoint',
    'generationSpeedServerBurdenReductionPerPoint',
    'contextWindowServerBurdenPerPoint',
    'baseGenerationSpeedCapacityMultiplier',
    'generationSpeedCapacityMultiplierPerPoint',
  ] as const;
  for (const key of nonNegative) {
    if (!Number.isFinite(input[key]) || input[key] < 0) throw new Error(`Invalid model operations '${key}'.`);
  }
  if (!isValidPositiveRange(input.minimumRequestSalePrice, input.maximumRequestSalePrice)
    || !Number.isFinite(input.minimumServerBurden) || input.minimumServerBurden <= 0
    || !isValidPositiveRange(input.minimumGenerationSpeedCapacityMultiplier, input.maximumGenerationSpeedCapacityMultiplier)) {
    throw new Error('Invalid model operations range.');
  }
  return Object.freeze({ ...input });
}

export function getModelOperatingMetrics(
  stats: ModelBlockStats,
  catalog: ModelOperationsCatalog,
): ModelOperatingMetrics {
  const requestSalePrice = clamp(
    catalog.baseRequestSalePrice + stats.quality * catalog.qualityRequestSalePricePerPoint,
    catalog.minimumRequestSalePrice,
    catalog.maximumRequestSalePrice,
  );
  const serverBurden = Math.max(
    catalog.minimumServerBurden,
    catalog.baseServerBurden
      + stats.quality * catalog.qualityServerBurdenPerPoint
      - stats.hallucinationRate * catalog.hallucinationServerBurdenReductionPerPoint
      - stats.generationSpeed * catalog.generationSpeedServerBurdenReductionPerPoint
      + stats.contextWindow * catalog.contextWindowServerBurdenPerPoint,
  );
  return {
    requestSalePrice: normalizeMetric(requestSalePrice),
    serverBurden: normalizeMetric(serverBurden),
  };
}

/** Normalizes the signed generation-speed stat for use as a positive server-capacity factor. */
export function getGenerationSpeedCapacityMultiplier(
  generationSpeed: number,
  catalog: ModelOperationsCatalog,
): number {
  return normalizeMetric(clamp(
    catalog.baseGenerationSpeedCapacityMultiplier
      + generationSpeed * catalog.generationSpeedCapacityMultiplierPerPoint,
    catalog.minimumGenerationSpeedCapacityMultiplier,
    catalog.maximumGenerationSpeedCapacityMultiplier,
  ));
}

function isValidPositiveRange(minimum: number, maximum: number): boolean {
  return Number.isFinite(minimum) && minimum > 0 && Number.isFinite(maximum) && maximum >= minimum;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeMetric(value: number): number {
  return Number(value.toFixed(MODEL_OPERATION_DECIMAL_PRECISION));
}
