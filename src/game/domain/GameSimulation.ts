import type { FacilityCatalog } from './Facilities';
import { advanceGameTime, isFirstFriday, type GameTimeEvent } from './GameTime';
import type { GameState } from './GameState';
import { advanceResearch, getResearchEndingDefinition, getResearchProgressDisplay, type ResearchCatalog } from './Research';
import { getTotalResearchPower, type WorkforceCatalog } from './Workforce';
import {
  advanceGeneralCustomers,
  getGeneralCustomerDisplay,
  getGeneralCustomerServerDemandPerDay,
  type GeneralCustomerCatalog,
} from './CustomerOperations';
import { getServiceModelPerformance, type ModelBlockCatalog } from './ModelGraph';
import type { ModelOperationsCatalog } from './ModelOperations';
import { getCompanyServerCapacityPerDay, type ServerCatalog } from './ServerOperations';
import { advancePromotionCampaign, getCampaignPromotionBonus, type PromotionCampaignCatalog } from './PromotionCampaign';
import { advanceCompanyContracts, getCompanyContractReservation, type CompanyContractCatalog } from './CompanyContracts';
import { getMonthlyUpkeep, settleEconomyForDate, type LoanCatalog } from './Economy';
import { startSingularityEnding } from './GameCompletion';
import { enterBankruptcyPending } from './Bankruptcy';
import {
  advanceDemandEvents,
  getCurrentDemandMultiplier,
  type DemandEventCatalog,
  type DemandEventDomainEvent,
} from './DemandEvents';
import { advanceCustomerSocialReviews, type CustomerSocialReviewCatalog } from './CustomerSocialReviews';

/** Complete validated inputs for every subsystem advanced by the shared clock. */
export interface GameSimulationCatalogs {
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly workforceCatalog: Pick<WorkforceCatalog, 'researchPowerPolicy'>;
  readonly customerCatalog: GeneralCustomerCatalog;
  readonly demandEventCatalog: DemandEventCatalog;
  readonly customerSocialReviewCatalog: CustomerSocialReviewCatalog;
  readonly modelBlockCatalog: ModelBlockCatalog;
  readonly modelOperationsCatalog: ModelOperationsCatalog;
  /** Required so installed-server capacity and monthly electricity cannot be bypassed. */
  readonly serverCatalog: ServerCatalog;
  readonly promotionCampaignCatalog: PromotionCampaignCatalog;
  readonly companyContractCatalog: CompanyContractCatalog;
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
  | { readonly type: 'ending-started'; readonly researchId: string };

/** UI/controller projection that always derives power and ETA from canonical game state. */
export function getGameResearchProgressDisplay(
  state: GameState,
  catalogs: Pick<GameSimulationCatalogs, 'researchCatalog' | 'facilityCatalog' | 'workforceCatalog' | 'companyContractCatalog'>,
  _reservedForContracts = 0,
) {
  const reservation = getCompanyContractReservation(state.companyContracts, catalogs.companyContractCatalog);
  return getResearchProgressDisplay(
    state.research,
    catalogs.researchCatalog,
    getTotalResearchPower(
      state.workforce,
      state.facilities,
      catalogs.facilityCatalog,
      catalogs.workforceCatalog.researchPowerPolicy,
      state.research.permanentBonuses.researchPowerFlat,
    ),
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
  const elapsedGameHours = timeResult.events.reduce(
    (total, event) => total + (event.type === 'simulation-tick' ? event.elapsedGameHours : 0),
    0,
  );
  if (elapsedGameHours === 0) return { state: { ...state, time: timeResult.time }, events: timeResult.events };
  const serviceModel = getServiceModelPerformance(state.modelGraph, catalogs.modelBlockCatalog);
  let research = state.research;
  let customers = state.customers;
  let demandEvents = state.demandEvents;
  let customerSocialReviews = state.customerSocialReviews;
  let cash = state.cash;
  let promotionCampaign = state.promotionCampaign;
  let companyContracts = state.companyContracts;
  let economy = state.economy;
  let status: GameState['status'] = state.status;
  let processedGameHours = 0;
  const emittedEvents: GameSimulationEvent[] = [];
  const endingResearch = getResearchEndingDefinition(catalogs.researchCatalog, 'singularity');
  for (let eventIndex = 0; eventIndex < timeResult.events.length; eventIndex += 1) {
    const event = timeResult.events[eventIndex]!;
    emittedEvents.push(event);
    if (event.type !== 'simulation-tick') continue;
    processedGameHours += event.elapsedGameHours;
    if (event.dateTime.hour === 0) {
      const { hour: _hour, ...date } = event.dateTime;
      const settlement = settleEconomyForDate(economy, cash, catalogs.loanCatalog, {
        date,
        monthlyUpkeep: getMonthlyUpkeep(state.facilities, state.servers, state.workforce, catalogs.facilityCatalog, catalogs.serverCatalog),
        isMonthlyUpkeepDate: isFirstFriday(date),
      });
      economy = settlement.state;
      cash = settlement.cash;
      if (economy.bankruptcy !== null) {
        return {
          state: enterBankruptcyPending({
            ...state,
            status,
            endReason: null,
            time: { ...state.time, elapsedGameHours: state.time.elapsedGameHours + processedGameHours, elapsedGameHourProgressNanoseconds: 0 },
            research,
            customers,
            demandEvents,
            customerSocialReviews,
            cash,
            promotionCampaign,
            companyContracts,
            economy,
          }),
          events: emittedEvents,
        };
      }
    }
    const reservation = getCompanyContractReservation(companyContracts, catalogs.companyContractCatalog);
    const researchPowerBeforeCompletion = getTotalResearchPower(
      state.workforce,
      state.facilities,
      catalogs.facilityCatalog,
      catalogs.workforceCatalog.researchPowerPolicy,
      research.permanentBonuses.researchPowerFlat,
    );
    const endingWasCompleted = endingResearch !== null
      && research.completedResearchIds.includes(endingResearch.id);
    research = advanceResearch(research, catalogs.researchCatalog, {
      elapsedGameHours: event.elapsedGameHours,
      totalResearchPower: researchPowerBeforeCompletion,
      reservedForContracts: reservation.researchPower,
    });
    if (endingResearch !== null
      && !endingWasCompleted
      && research.completedResearchIds.includes(endingResearch.id)) {
      return {
        state: startSingularityEnding({
          ...state,
          time: {
            ...state.time,
            elapsedGameHours: state.time.elapsedGameHours + processedGameHours,
          },
          research,
          customers,
          demandEvents,
          customerSocialReviews,
          cash,
          promotionCampaign,
          companyContracts,
          economy,
        }),
        events: [...emittedEvents, { type: 'ending-started', researchId: endingResearch.id }],
      };
    }
    const totalResearchPower = getTotalResearchPower(
      state.workforce,
      state.facilities,
      catalogs.facilityCatalog,
      catalogs.workforceCatalog.researchPowerPolicy,
      research.permanentBonuses.researchPowerFlat,
    );
    const serverCapacityPerDay = getCompanyServerCapacityPerDay(
      state.facilities,
      state.servers,
      catalogs.serverCatalog,
      research.permanentBonuses,
    );
    const demandEventResult = advanceDemandEvents(demandEvents, catalogs.demandEventCatalog, {
      serviceActive: serviceModel !== null,
      elapsedGameHours: event.elapsedGameHours,
      dateTime: event.dateTime,
    });
    demandEvents = demandEventResult.state;
    emittedEvents.push(...demandEventResult.events);
    const demandMultiplier = getCurrentDemandMultiplier(demandEvents, catalogs.demandEventCatalog, event.dateTime.hour);
    if (serviceModel !== null) {
      const customerResult = advanceGeneralCustomers(customers, cash, catalogs.customerCatalog, catalogs.modelOperationsCatalog, {
        date: event.dateTime,
        elapsedGameHours: event.elapsedGameHours,
        serviceModel,
        serverCapacityPerDay,
        reservedServerCapacityPerDay: reservation.serverCapacityPerDay,
        campaignPromotionBonus: getCampaignPromotionBonus(promotionCampaign, catalogs.promotionCampaignCatalog),
        demandMultiplier,
      });
      customers = customerResult.state;
      cash = customerResult.cash;
    }
    const campaignResult = advancePromotionCampaign(promotionCampaign, cash, catalogs.promotionCampaignCatalog, {
      elapsedGameHours: event.elapsedGameHours,
      date: event.dateTime,
    });
    promotionCampaign = campaignResult.state;
    cash = campaignResult.cash;
    const contractResult = advanceCompanyContracts(companyContracts, cash, catalogs.companyContractCatalog, {
      totalServerCapacityPerDay: serverCapacityPerDay,
      totalResearchPower,
      trust: customers.trust,
      serviceModel,
    }, { elapsedGameHours: event.elapsedGameHours, date: event.dateTime });
    companyContracts = contractResult.state;
    cash = contractResult.cash;
    if (contractResult.trustChange !== 0) customers = { ...customers, trust: Math.max(0, customers.trust + contractResult.trustChange) };
    customerSocialReviews = advanceCustomerSocialReviews(
      customerSocialReviews,
      catalogs.customerSocialReviewCatalog,
      {
        postedAt: event.dateTime,
        serviceModelPerformance: serviceModel,
        customers: getGeneralCustomerDisplay(
          customers,
          catalogs.customerCatalog,
          getCampaignPromotionBonus(promotionCampaign, catalogs.promotionCampaignCatalog),
        ),
        customerServerDemandPerDay: getGeneralCustomerServerDemandPerDay(
          customers,
          catalogs.customerCatalog,
          catalogs.modelOperationsCatalog,
          serviceModel,
          demandMultiplier,
        ),
        availableServerCapacityPerDay: Math.max(0, serverCapacityPerDay - reservation.serverCapacityPerDay),
      },
    );
  }
  return {
    state: {
      ...state,
      status,
      time: timeResult.time,
      research,
      customers,
      demandEvents,
      customerSocialReviews,
      cash,
      promotionCampaign,
      companyContracts,
      economy,
    },
    events: emittedEvents,
  };
}
