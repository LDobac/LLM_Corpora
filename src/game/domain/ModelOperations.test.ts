import { describe, expect, it } from 'vitest';
import {
  createModelOperationsCatalog,
  getGenerationSpeedCapacityMultiplier,
  getModelOperatingMetrics,
} from './ModelOperations';

const catalog = createModelOperationsCatalog({
  baseRequestSalePrice: 2,
  qualityRequestSalePricePerPoint: 0.5,
  minimumRequestSalePrice: 1,
  maximumRequestSalePrice: 25,
  baseServerBurden: 0.6,
  qualityServerBurdenPerPoint: 0.15,
  hallucinationServerBurdenReductionPerPoint: 0.05,
  generationSpeedServerBurdenReductionPerPoint: 0.05,
  contextWindowServerBurdenPerPoint: 0.1,
  minimumServerBurden: 0.25,
  baseGenerationSpeedCapacityMultiplier: 0.9,
  generationSpeedCapacityMultiplierPerPoint: 0.1,
  minimumGenerationSpeedCapacityMultiplier: 0.25,
  maximumGenerationSpeedCapacityMultiplier: 3,
});

describe('model operations', () => {
  it('preserves the current starter-model price, burden, and generation-speed capacity baseline', () => {
    const metrics = getModelOperatingMetrics({
      quality: 2,
      hallucinationRate: -1,
      generationSpeed: 1,
      contextWindow: 1,
    }, catalog);

    expect(metrics.requestSalePrice).toBe(3);
    expect(metrics.serverBurden).toBeCloseTo(1);
    expect(getGenerationSpeedCapacityMultiplier(1, catalog)).toBe(1);
    expect(metrics).not.toHaveProperty('requestProcessingSpeed');
  });

  it('derives the documented direction of every operating effect', () => {
    const baseline = getModelOperatingMetrics({ quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, catalog);
    const quality = getModelOperatingMetrics({ quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, catalog);
    const hallucination = getModelOperatingMetrics({ quality: 0, hallucinationRate: 1, generationSpeed: 0, contextWindow: 0 }, catalog);
    const speed = getModelOperatingMetrics({ quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 }, catalog);
    const context = getModelOperatingMetrics({ quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 }, catalog);

    expect(quality.requestSalePrice).toBeGreaterThan(baseline.requestSalePrice);
    expect(quality.serverBurden).toBeGreaterThan(baseline.serverBurden);
    expect(context.serverBurden).toBeGreaterThan(baseline.serverBurden);
    expect(hallucination.serverBurden).toBeLessThan(baseline.serverBurden);
    expect(speed.serverBurden).toBeLessThan(baseline.serverBurden);
    expect(getGenerationSpeedCapacityMultiplier(1, catalog))
      .toBeGreaterThan(getGenerationSpeedCapacityMultiplier(0, catalog));
  });

  it('clamps sale price, server burden, and generation-speed capacity conversion to data-defined bounds', () => {
    expect(getModelOperatingMetrics({ quality: -100, hallucinationRate: 100, generationSpeed: -100, contextWindow: 0 }, catalog)).toEqual({
      requestSalePrice: 1,
      serverBurden: 0.25,
    });
    expect(getModelOperatingMetrics({ quality: 100, hallucinationRate: 0, generationSpeed: 100, contextWindow: 0 }, catalog)).toMatchObject({
      requestSalePrice: 25,
    });
    expect(getGenerationSpeedCapacityMultiplier(-100, catalog)).toBe(0.25);
    expect(getGenerationSpeedCapacityMultiplier(100, catalog)).toBe(3);
  });

  it('rejects invalid tunable operation values', () => {
    expect(() => createModelOperationsCatalog({ ...catalog, minimumServerBurden: 0 })).toThrow('Invalid model operations');
    expect(() => createModelOperationsCatalog({ ...catalog, qualityRequestSalePricePerPoint: -0.1 })).toThrow('Invalid model operations');
    expect(() => createModelOperationsCatalog({ ...catalog, maximumGenerationSpeedCapacityMultiplier: 0.1 })).toThrow('Invalid model operations');
  });
});
