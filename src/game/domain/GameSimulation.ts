import type { FacilityCatalog } from './Facilities';
import { advanceGameTime, type GameTimeEvent } from './GameTime';
import type { GameState } from './GameState';
import { advanceResearch, getResearchProgressDisplay, type ResearchCatalog } from './Research';
import { getTotalResearchPower } from './Workforce';

export interface GameSimulationCatalogs {
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
}

export interface AdvanceRealTimeSimulationCommand {
  readonly type: 'simulation/advance-real-time';
  readonly elapsedRealMilliseconds: number;
  /** Contract allocation is supplied by chapter 11; until then it is always zero. */
  readonly reservedForContracts: number;
}

export interface GameSimulationResult {
  readonly state: GameState;
  readonly events: readonly GameTimeEvent[];
}

/** UI/controller projection that always derives power and ETA from canonical game state. */
export function getGameResearchProgressDisplay(
  state: GameState,
  catalogs: GameSimulationCatalogs,
  reservedForContracts: number,
) {
  return getResearchProgressDisplay(
    state.research,
    catalogs.researchCatalog,
    getTotalResearchPower(state.workforce, state.facilities, catalogs.facilityCatalog),
    reservedForContracts,
  );
}

/**
 * Named domain command that turns elapsed real time into game ticks and
 * advances active research from the current workforce and facility state.
 */
export function executeGameSimulationCommand(
  state: GameState,
  catalogs: GameSimulationCatalogs,
  command: AdvanceRealTimeSimulationCommand,
): GameSimulationResult {
  const timeResult = advanceGameTime(state.time, command.elapsedRealMilliseconds);
  const elapsedGameHours = timeResult.events.filter((event) => event.type === 'simulation-tick').length;
  if (elapsedGameHours === 0) return { state: { ...state, time: timeResult.time }, events: timeResult.events };
  const totalResearchPower = getTotalResearchPower(state.workforce, state.facilities, catalogs.facilityCatalog);
  const research = advanceResearch(state.research, catalogs.researchCatalog, {
    elapsedGameHours,
    totalResearchPower,
    reservedForContracts: command.reservedForContracts,
  });
  return { state: { ...state, time: timeResult.time, research }, events: timeResult.events };
}
