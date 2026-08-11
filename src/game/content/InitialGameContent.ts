import { createCostCatalog } from '../domain/CostCatalog';
import type { InventoryItemDefinition } from '../domain/Facilities';
import { createResearchCatalog } from '../domain/Research';
import { createWorkforceCatalog } from '../domain/Workforce';

/** Approved early-playtest values. Later chapters consume the other costs. */
export const INITIAL_STARTING_CASH = 1500;

export const INITIAL_COST_CATALOG = createCostCatalog([
  { contentId: 'research/tutorial-basic', amount: 100 },
  { contentId: 'research/general-first', amount: 600 },
  { contentId: 'researcher/hire', amount: 150 },
  { contentId: 'furniture/research-seat', amount: 300 },
  { contentId: 'furniture/sofa', amount: 200 },
  { contentId: 'furniture/coffee-machine', amount: 250 },
]);

/** Adjust these placeholder values during balancing without changing workforce rules. */
export const INITIAL_WORKFORCE_CATALOG = createWorkforceCatalog({
  founderResearchPower: 1,
  candidateCount: 3,
  rerollCooldownGameHours: 24,
  ranks: [
    { rank: 1, researchPower: 1, monthlySalary: { min: 320, max: 320 }, hiringCostContentId: 'researcher/hire' },
    { rank: 2, researchPower: 2, monthlySalary: { min: 400, max: 480 }, hiringCostContentId: 'researcher/hire' },
    { rank: 3, researchPower: 3, monthlySalary: { min: 550, max: 650 }, hiringCostContentId: 'researcher/hire' },
    { rank: 4, researchPower: 4, monthlySalary: { min: 750, max: 850 }, hiringCostContentId: 'researcher/hire' },
    { rank: 5, researchPower: 5, monthlySalary: { min: 1_000, max: 1_200 }, hiringCostContentId: 'researcher/hire' },
  ],
}, INITIAL_COST_CATALOG);

/**
 * Research is content data: new nodes can declare prerequisites, cost, work,
 * and rewards here without changing the research rules. Block rewards start in
 * chapter 8, once the block identifiers are defined.
 */
export const INITIAL_RESEARCH_CATALOG = createResearchCatalog([
  {
    id: 'tutorial-basic',
    costContentId: 'research/tutorial-basic',
    requiredResearchPoints: 120,
    prerequisiteIds: [],
    rewards: [],
  },
], INITIAL_COST_CATALOG);

/** Placeholder furniture content; footprint, price, range, and bonuses are data, not rules. */
export const INITIAL_WORKFORCE_FURNITURE: readonly InventoryItemDefinition[] = [
  { id: 'research-seat', kind: 'furniture', visualKey: 'research-seat', purchaseCostContentId: 'furniture/research-seat', resaleValue: 150, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } },
  { id: 'sofa', kind: 'furniture', visualKey: 'sofa', purchaseCostContentId: 'furniture/sofa', resaleValue: 100, footprint: { width: 2, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 1, researchPowerBonus: 1 } },
  { id: 'coffee-machine', kind: 'furniture', visualKey: 'coffee-machine', purchaseCostContentId: 'furniture/coffee-machine', resaleValue: 125, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 2, researchPowerBonus: 1 } },
];
