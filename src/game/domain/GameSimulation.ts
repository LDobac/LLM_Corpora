import type { FacilityCatalog } from './Facilities';
import { advanceGameTime, type GameTimeEvent } from './GameTime';
import type { GameState } from './GameState';
import { advanceResearch, getResearchProgressDisplay, type ResearchCatalog } from './Research';
import { getTotalResearchPower } from './Workforce';
import { advanceGeneralCustomers, type GeneralCustomerCatalog } from './CustomerOperations';
import { getServiceModelPerformance, type ModelBlockCatalog } from './ModelGraph';
import { getCompanyServerCapacityPerDay, type ServerCatalog } from './ServerOperations';
import { advancePromotionCampaign, getCampaignPromotionBonus, type PromotionCampaignCatalog } from './PromotionCampaign';

export interface GameSimulationCatalogs {
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly customerCatalog?: GeneralCustomerCatalog;
  readonly modelBlockCatalog?: ModelBlockCatalog;
  readonly serverCatalog?: ServerCatalog;
  readonly promotionCampaignCatalog?: PromotionCampaignCatalog;
}

export interface AdvanceRealTimeSimulationCommand {
  readonly type: 'simulation/advance-real-time';
  readonly elapsedRealMilliseconds: number;
  /** Contract allocation is supplied by chapter 11; until then it is always zero. */
  readonly reservedForContracts: number;
  /** Chapter 11 supplies this when a server-capacity contract is active. */
  readonly reservedServerCapacityPerDay?: number;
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
  const withResearch = { ...state, time: timeResult.time, research };
  const canAdvanceCustomers = catalogs.customerCatalog !== undefined && catalogs.modelBlockCatalog !== undefined && catalogs.serverCatalog !== undefined;
  const serviceModel = canAdvanceCustomers ? getServiceModelPerformance(withResearch.modelGraph, catalogs.modelBlockCatalog) : null;
  const serverCapacityPerDay = canAdvanceCustomers ? getCompanyServerCapacityPerDay(withResearch.servers, catalogs.serverCatalog) : 0;
  let customers = withResearch.customers;
  let cash = withResearch.cash;
  let promotionCampaign = withResearch.promotionCampaign;
  for (const event of timeResult.events) {
    if (event.type !== 'simulation-tick') continue;
    if (canAdvanceCustomers) {
      const customerResult = advanceGeneralCustomers(customers, cash, catalogs.customerCatalog, {
        date: event.dateTime,
        elapsedGameHours: 1,
        serviceModel,
        serverCapacityPerDay,
        reservedServerCapacityPerDay: command.reservedServerCapacityPerDay ?? 0,
        campaignPromotionBonus: catalogs.promotionCampaignCatalog === undefined ? 0 : getCampaignPromotionBonus(promotionCampaign, catalogs.promotionCampaignCatalog),
      });
      customers = customerResult.state;
      cash = customerResult.cash;
    }
    if (catalogs.promotionCampaignCatalog !== undefined) {
      promotionCampaign = advancePromotionCampaign(promotionCampaign, catalogs.promotionCampaignCatalog, 1);
    }
  }
  return { state: { ...withResearch, customers, cash, promotionCampaign }, events: timeResult.events };
}
