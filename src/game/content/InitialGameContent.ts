import { createCostCatalog } from '../domain/CostCatalog';

/** Approved early-playtest values. Later chapters consume the other costs. */
export const INITIAL_STARTING_CASH = 1500;

export const INITIAL_COST_CATALOG = createCostCatalog([
  { contentId: 'research/tutorial-basic', amount: 100 },
  { contentId: 'research/general-first', amount: 600 },
]);
