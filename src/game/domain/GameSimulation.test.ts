import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog } from './Facilities';
import { executeGameTimeCommand } from './GameTime';
import { createInitialGameState } from './GameState';
import { executeGameSimulationCommand, getGameResearchProgressDisplay } from './GameSimulation';
import { createResearchCatalog, createResearchState, startResearch } from './Research';
import { dismissResearcher } from './Workforce';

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
});
