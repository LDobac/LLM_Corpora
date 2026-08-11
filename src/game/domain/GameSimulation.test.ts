import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog } from './Facilities';
import { executeGameTimeCommand } from './GameTime';
import { createInitialGameState } from './GameState';
import { executeGameSimulationCommand, getGameResearchProgressDisplay } from './GameSimulation';
import { advanceResearch, createResearchCatalog, createResearchState, startResearch } from './Research';
import { applyEditingModel, placeModelBlock } from './ModelGraph';
import { dismissResearcher } from './Workforce';
import { createServerCatalog } from './ServerOperations';
import { getCampaignPromotionBonus, startPromotionCampaign } from './PromotionCampaign';
import { INITIAL_GENERAL_CUSTOMER_CATALOG, INITIAL_MODEL_BLOCK_CATALOG, INITIAL_PROMOTION_CAMPAIGN_CATALOG, INITIAL_RESEARCH_CATALOG } from '../content/InitialGameContent';

const costs = createCostCatalog([{ contentId: 'research/tutorial', amount: 100 }]);
const researchCatalog = createResearchCatalog([
  { id: 'tutorial', costContentId: 'research/tutorial', requiredResearchPoints: 20, prerequisiteIds: [], rewards: [] },
], costs);
const facilityCatalog = createFacilityCatalog({
  facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
  inventoryItems: [{ id: 'seat', kind: 'furniture', visualKey: 'seat', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } }],
}, costs);
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

function createRunningResearchState() {
  const started = startResearch(createResearchState(), createCashState(100), researchCatalog, { researchId: 'tutorial', date, confirmed: true });
  if (started.status !== 'success') throw new Error('test setup failed');
  const initial = createInitialGameState(undefined, () => 0);
  return {
    ...initial,
    cash: started.cash,
    research: started.state,
    time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 1 }),
    facilities: {
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{ itemId: 'seat-1', definitionId: 'seat', origin: { x: 0, y: 0 } }] }],
      inventory: [],
    },
    workforce: {
      ...initial.workforce,
      researchers: [{ id: 'researcher-1', rank: 2 as const, researchPower: 2, monthlySalary: 500, assignment: { seatItemId: 'seat-1' } }],
    },
  };
}

describe('game simulation research command', () => {
  it('advances research on simulation ticks using current assigned workforce and stops while paused', () => {
    const state = createRunningResearchState();
    const oneHour = executeGameSimulationCommand(state, { researchCatalog, facilityCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });
    const dismissed = dismissResearcher(oneHour.state.workforce, { researcherId: 'researcher-1', confirmed: true });
    if (dismissed.status !== 'success') throw new Error('test setup failed');
    const afterDismissal = executeGameSimulationCommand({ ...oneHour.state, workforce: dismissed.state }, { researchCatalog, facilityCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });
    const paused = executeGameSimulationCommand({ ...afterDismissal.state, time: executeGameTimeCommand(afterDismissal.state.time, { type: 'time/pause' }) }, { researchCatalog, facilityCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 10_000, reservedForContracts: 0,
    });

    expect(oneHour.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 3 });
    expect(getGameResearchProgressDisplay(oneHour.state, { researchCatalog, facilityCatalog }, 0)).toMatchObject({
      availableResearchPower: 3, estimatedRemainingGameHours: 6,
    });
    expect(afterDismissal.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 4 });
    expect(getGameResearchProgressDisplay(afterDismissal.state, { researchCatalog, facilityCatalog }, 0)).toMatchObject({
      availableResearchPower: 1, estimatedRemainingGameHours: 16,
    });
    expect(paused.state.research).toBe(afterDismissal.state.research);
  });

  it('gives equivalent research progress at speed three for equivalent game time', () => {
    const state = createRunningResearchState();
    const speedThree = {
      ...state,
      time: executeGameTimeCommand(state.time, { type: 'time/set-speed', speed: 3 }),
    };

    const result = executeGameSimulationCommand(speedThree, { researchCatalog, facilityCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250 / 3, reservedForContracts: 0,
    });

    expect(result.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 3 });
    expect(result.events.filter((event) => event.type === 'simulation-tick')).toHaveLength(1);
  });

  it('automatically turns service-model customer demand into fixed-price revenue on game-time ticks', () => {
    const facilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [],
    }, INITIAL_RESEARCH_CATALOG.costs);
    const serverCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [], servers: [] }, facilityCatalog);
    const started = startResearch(createResearchState(), createCashState(1_500), INITIAL_RESEARCH_CATALOG, { researchId: 'tutorial-basic', date, confirmed: true });
    if (started.status !== 'success') throw new Error('test setup failed');
    const research = advanceResearch(started.state, INITIAL_RESEARCH_CATALOG, { elapsedGameHours: 120, totalResearchPower: 1, reservedForContracts: 0 });
    let modelGraph = createInitialGameState().modelGraph;
    for (const command of [
      { blockId: 'starter-input', slotId: 'input-representation' },
      { blockId: 'starter-core', slotId: 'core-architecture' },
      { blockId: 'starter-output', slotId: 'output-generation' },
    ]) {
      const result = placeModelBlock(modelGraph, research, INITIAL_MODEL_BLOCK_CATALOG, { ...command, confirmed: true });
      if (result.status !== 'success') throw new Error('test setup failed');
      modelGraph = result.state;
    }
    const applied = applyEditingModel(modelGraph, research, INITIAL_MODEL_BLOCK_CATALOG);
    if (applied.status !== 'success') throw new Error('test setup failed');
    const initial = createInitialGameState();
    const serving = {
      ...initial, cash: started.cash, research, modelGraph: applied.state,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 1 }),
    };
    const catalogs = {
      researchCatalog: INITIAL_RESEARCH_CATALOG, facilityCatalog, customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG, serverCatalog,
    };
    const batched = executeGameSimulationCommand(serving, catalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0,
    });
    let tickByTick = serving;
    for (let index = 0; index < 24; index += 1) {
      tickByTick = executeGameSimulationCommand(tickByTick, catalogs, {
        type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
      }).state;
    }
    const twoDays = executeGameSimulationCommand(serving, catalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 60_000, reservedForContracts: 0,
    });
    const campaignStarted = startPromotionCampaign(serving.promotionCampaign, serving.cash, INITIAL_PROMOTION_CAMPAIGN_CATALOG, {
      campaignId: 'local-launch', date,
    });
    if (campaignStarted.status !== 'success') throw new Error('test setup failed');
    const campaignBoosted = executeGameSimulationCommand({
      ...serving, cash: campaignStarted.cash, promotionCampaign: campaignStarted.state,
    }, { ...catalogs, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0,
    });

    expect(batched.state).toEqual(tickByTick);
    expect(batched.state.customers.customerCount).toBeGreaterThan(0);
    expect(batched.state.cash.current).toBeGreaterThan(started.cash.current);
    expect(campaignBoosted.state.customers.customerCount).toBeGreaterThan(batched.state.customers.customerCount);
    expect([...new Set(twoDays.state.cash.history.map((entry) => entry.date.day))]).toEqual([3, 4, 5]);
  });

  it('keeps campaign duration paused, applies its promotion to customer inflow, and removes it after game-time expiry', () => {
    const initial = createInitialGameState();
    const started = startPromotionCampaign(initial.promotionCampaign, initial.cash, INITIAL_PROMOTION_CAMPAIGN_CATALOG, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const paused = executeGameSimulationCommand({ ...initial, cash: started.cash, promotionCampaign: started.state }, {
      researchCatalog, facilityCatalog, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0 });
    const running = executeGameSimulationCommand({ ...paused.state, time: executeGameTimeCommand(paused.state.time, { type: 'time/set-speed', speed: 1 }) }, {
      researchCatalog, facilityCatalog, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0 });
    const finished = executeGameSimulationCommand(running.state, {
      researchCatalog, facilityCatalog, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 71 * 1_250, reservedForContracts: 0 });

    expect(paused.state.promotionCampaign).toEqual(started.state);
    expect(running.state.promotionCampaign.activeCampaign).toEqual({ campaignId: 'local-launch', remainingGameHours: 71 });
    expect(getCampaignPromotionBonus(finished.state.promotionCampaign, INITIAL_PROMOTION_CAMPAIGN_CATALOG)).toBe(0);
  });
});
