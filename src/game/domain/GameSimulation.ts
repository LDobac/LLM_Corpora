import type { FacilityCatalog } from './Facilities';
import { advanceGameTime, type GameTimeEvent } from './GameTime';
import type { GameState } from './GameState';
import { advanceResearch, getResearchProgressDisplay, type ResearchCatalog } from './Research';
import { getTotalResearchPower } from './Workforce';
import { advanceGeneralCustomers, type GeneralCustomerCatalog } from './CustomerOperations';
import { getServiceModelPerformance, type ModelBlockCatalog } from './ModelGraph';
import type { ModelOperationsCatalog } from './ModelOperations';
import { getCompanyServerCapacityPerDay, type ServerCatalog } from './ServerOperations';
import { advancePromotionCampaign, getCampaignPromotionBonus, type PromotionCampaignCatalog } from './PromotionCampaign';
import { advanceCompanyContracts, getCompanyContractReservation, type CompanyContractCatalog } from './CompanyContracts';
import { getMonthlyUpkeep, settleEconomyForDate, type LoanCatalog } from './Economy';
import { SINGULARITY_RESEARCH_ID, startSingularityEnding } from './GameCompletion';
import {
  advanceDemandEventsOneHour,
  getCurrentDemandMultiplier,
  type DemandEventCatalog,
  type DemandEventDomainEvent,
} from './DemandEvents';

export interface GameSimulationCatalogs {
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly customerCatalog?: GeneralCustomerCatalog;
  readonly demandEventCatalog?: DemandEventCatalog;
  readonly modelBlockCatalog?: ModelBlockCatalog;
  readonly modelOperationsCatalog?: ModelOperationsCatalog;
  /** Required so installed-server capacity and monthly electricity cannot be bypassed. */
  readonly serverCatalog: ServerCatalog;
  readonly promotionCampaignCatalog?: PromotionCampaignCatalog;
  readonly companyContractCatalog?: CompanyContractCatalog;
  /** Required so upkeep, interest, and maturity always share the simulation clock. */
  readonly loanCatalog: LoanCatalog;
}

export interface AdvanceRealTimeSimulationCommand {
  readonly type: 'simulation/advance-real-time';
  readonly elapsedRealMilliseconds: number;
  /** Legacy caller input; company-contract reservations are derived from state. */
  readonly reservedForContracts: number;
  /** Legacy caller input; company-contract reservations are derived from state. */
  readonly reservedServerCapacityPerDay?: number;
}

export interface GameSimulationResult {
  readonly state: GameState;
  readonly events: readonly GameSimulationEvent[];
}

export type GameSimulationEvent =
  | GameTimeEvent
  | DemandEventDomainEvent
  | { readonly type: 'ending-started'; readonly researchId: typeof SINGULARITY_RESEARCH_ID };

/** UI/controller projection that always derives power and ETA from canonical game state. */
export function getGameResearchProgressDisplay(
  state: GameState,
  catalogs: Pick<GameSimulationCatalogs, 'researchCatalog' | 'facilityCatalog' | 'companyContractCatalog'>,
  _reservedForContracts = 0,
) {
  const reservation = catalogs.companyContractCatalog === undefined
    ? { researchPower: 0 }
    : getCompanyContractReservation(state.companyContracts, catalogs.companyContractCatalog);
  return getResearchProgressDisplay(
    state.research,
    catalogs.researchCatalog,
    getTotalResearchPower(state.workforce, state.facilities, catalogs.facilityCatalog, state.research.permanentBonuses.researchPowerFlat),
    reservation.researchPower,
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
  if (state.status !== 'active') return { state, events: [] };
  const timeResult = advanceGameTime(state.time, command.elapsedRealMilliseconds);
  const elapsedGameHours = timeResult.events.filter((event) => event.type === 'simulation-tick').length;
  if (elapsedGameHours === 0) return { state: { ...state, time: timeResult.time }, events: timeResult.events };
  const serviceModel = catalogs.modelBlockCatalog === undefined ? null : getServiceModelPerformance(state.modelGraph, catalogs.modelBlockCatalog);
  const modelOperations = catalogs.modelOperationsCatalog;
  let research = state.research;
  let customers = state.customers;
  let demandEvents = state.demandEvents;
  let cash = state.cash;
  let promotionCampaign = state.promotionCampaign;
  let companyContracts = state.companyContracts;
  let economy = state.economy;
  let status: GameState['status'] = state.status;
  let processedSimulationTicks = 0;
  const emittedEvents: GameSimulationEvent[] = [];
  for (let eventIndex = 0; eventIndex < timeResult.events.length; eventIndex += 1) {
    const event = timeResult.events[eventIndex]!;
    emittedEvents.push(event);
    if (event.type !== 'simulation-tick') continue;
    processedSimulationTicks += 1;
    if (event.dateTime.hour === 0) {
      const { hour: _hour, ...date } = event.dateTime;
      const settlement = settleEconomyForDate(economy, cash, catalogs.loanCatalog, {
        date,
        monthlyUpkeep: getMonthlyUpkeep(state.facilities, state.servers, state.workforce, catalogs.facilityCatalog, catalogs.serverCatalog),
        isMonthlyUpkeepDate: date.weekday === 'friday' && date.day <= 7,
      });
      economy = settlement.state;
      cash = settlement.cash;
      if (economy.bankruptcy !== null) {
        status = 'bankrupt';
        return {
          state: {
            ...state,
            status,
            endReason: 'bankruptcy',
            time: { ...state.time, elapsedGameHours: state.time.elapsedGameHours + processedSimulationTicks, elapsedGameHourProgressNanoseconds: 0 },
            research,
            customers,
            demandEvents,
            cash,
            promotionCampaign,
            companyContracts,
            economy,
          },
          events: emittedEvents,
        };
      }
    }
    const reservation = catalogs.companyContractCatalog === undefined ? { serverCapacityPerDay: 0, researchPower: 0 } : getCompanyContractReservation(companyContracts, catalogs.companyContractCatalog);
    const researchPowerBeforeCompletion = getTotalResearchPower(
      state.workforce,
      state.facilities,
      catalogs.facilityCatalog,
      research.permanentBonuses.researchPowerFlat,
    );
    const singularityWasCompleted = research.completedResearchIds.includes(SINGULARITY_RESEARCH_ID);
    research = advanceResearch(research, catalogs.researchCatalog, {
      elapsedGameHours: 1,
      totalResearchPower: researchPowerBeforeCompletion,
      reservedForContracts: reservation.researchPower,
    });
    if (!singularityWasCompleted && research.completedResearchIds.includes(SINGULARITY_RESEARCH_ID)) {
      return {
        state: startSingularityEnding({
          ...state,
          time: {
            ...state.time,
            elapsedGameHours: state.time.elapsedGameHours + processedSimulationTicks,
          },
          research,
          customers,
          demandEvents,
          cash,
          promotionCampaign,
          companyContracts,
          economy,
        }),
        events: [...emittedEvents, { type: 'ending-started', researchId: SINGULARITY_RESEARCH_ID }],
      };
    }
    const totalResearchPower = getTotalResearchPower(
      state.workforce,
      state.facilities,
      catalogs.facilityCatalog,
      research.permanentBonuses.researchPowerFlat,
    );
    const serverCapacityPerDay = getCompanyServerCapacityPerDay(state.servers, catalogs.serverCatalog, research.permanentBonuses);
    let demandMultiplier = 1;
    if (catalogs.demandEventCatalog !== undefined) {
      const demandEventResult = advanceDemandEventsOneHour(demandEvents, catalogs.demandEventCatalog, {
        serviceActive: serviceModel !== null,
        dateTime: event.dateTime,
      });
      demandEvents = demandEventResult.state;
      emittedEvents.push(...demandEventResult.events);
      demandMultiplier = getCurrentDemandMultiplier(demandEvents, catalogs.demandEventCatalog, event.dateTime.hour);
    }
    if (catalogs.customerCatalog !== undefined && serviceModel !== null && modelOperations !== undefined) {
      const customerResult = advanceGeneralCustomers(customers, cash, catalogs.customerCatalog, modelOperations, {
        date: event.dateTime,
        elapsedGameHours: 1,
        serviceModel,
        serverCapacityPerDay,
        reservedServerCapacityPerDay: reservation.serverCapacityPerDay,
        campaignPromotionBonus: catalogs.promotionCampaignCatalog === undefined ? 0 : getCampaignPromotionBonus(promotionCampaign, catalogs.promotionCampaignCatalog),
        demandMultiplier,
      });
      customers = customerResult.state;
      cash = customerResult.cash;
    }
    if (catalogs.promotionCampaignCatalog !== undefined) {
      const campaignResult = advancePromotionCampaign(promotionCampaign, cash, catalogs.promotionCampaignCatalog, {
        elapsedGameHours: 1,
        date: event.dateTime,
      });
      promotionCampaign = campaignResult.state;
      cash = campaignResult.cash;
    }
    if (catalogs.companyContractCatalog !== undefined) {
      const contractResult = advanceCompanyContracts(companyContracts, cash, catalogs.companyContractCatalog, {
        totalServerCapacityPerDay: serverCapacityPerDay,
        totalResearchPower,
        trust: customers.trust,
        serviceModel,
      }, { elapsedGameHours: 1, date: event.dateTime });
      companyContracts = contractResult.state;
      cash = contractResult.cash;
      if (contractResult.trustChange !== 0) customers = { ...customers, trust: Math.max(0, customers.trust + contractResult.trustChange) };
    }
  }
  return { state: { ...state, status, time: timeResult.time, research, customers, demandEvents, cash, promotionCampaign, companyContracts, economy }, events: emittedEvents };
}
