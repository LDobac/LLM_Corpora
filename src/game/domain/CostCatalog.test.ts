import { describe, expect, it } from 'vitest';
import { INITIAL_COST_CATALOG } from '../content/InitialGameContent';
import { createCostCatalog, getContentCost } from './CostCatalog';

describe('initial cost catalog', () => {
  it('provides the approved tutorial and first general research costs by content id', () => {
    expect(getContentCost(INITIAL_COST_CATALOG, 'research/tutorial-basic')).toBe(100);
    expect(getContentCost(INITIAL_COST_CATALOG, 'research/general-first')).toBe(600);
  });

  it('rejects zero, negative, and non-finite costs', () => {
    for (const amount of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => createCostCatalog([{ contentId: 'invalid-content', amount }])).toThrow(
        'Invalid cost',
      );
    }
  });
});
