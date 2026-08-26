import { describe, expect, expectTypeOf, it } from 'vitest';
import { CashChangeReason, createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createFacilityCatalog } from './Facilities';
import { executeGameTimeCommand, GAME_HOURS_PER_DAY } from './GameTime';
import { createInitialGameState, type GameState } from './GameState';
import { executeGameSimulationCommand, getGameResearchProgressDisplay, type GameSimulationCatalogs } from './GameSimulation';
import { advanceResearch, createResearchCatalog, createResearchState, startResearch } from './Research';
import { applyEditingModel, placeModelBlock } from './ModelGraph';
import { dismissResearcher } from './Workforce';
import { createServerCatalog } from './ServerOperations';
import { getCampaignPromotionBonus, startPromotionCampaign } from './PromotionCampaign';
import { createCompanyContractCatalog } from './CompanyContracts';
import { createDemandEventCatalog, createDemandEventState } from './DemandEvents';
import { createCustomerSocialReviewCatalog } from './CustomerSocialReviews';
import { takeLoan } from './Economy';
import {
  INITIAL_COMPANY_CONTRACT_CATALOG,
  INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  INITIAL_DEMAND_EVENT_CATALOG,
  INITIAL_GENERAL_CUSTOMER_CATALOG,
  INITIAL_LOAN_CATALOG,
  INITIAL_MODEL_BLOCK_CATALOG,
  INITIAL_MODEL_OPERATIONS_CATALOG,
  INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  INITIAL_RESEARCH_CATALOG,
  INITIAL_WORKFORCE_CATALOG,
} from '../content/InitialGameContent';

const costs = createCostCatalog([{ contentId: 'research/tutorial', amount: 100 }]);
const researchCatalog = createResearchCatalog([
  { id: 'tutorial', label: 'Tutorial', costContentId: 'research/tutorial', requiredResearchPoints: 20, prerequisiteIds: [], rewards: [] },
], costs);
const facilityCatalog = createFacilityCatalog({
  facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
  inventoryItems: [{ id: 'seat', kind: 'furniture', visualKey: 'seat', footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } }],
}, costs);
const economyServerCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [], servers: [] }, facilityCatalog);
const coreSimulationCatalogs = {
  researchCatalog,
  facilityCatalog,
  workforceCatalog: INITIAL_WORKFORCE_CATALOG,
  serverCatalog: economyServerCatalog,
  loanCatalog: INITIAL_LOAN_CATALOG,
  customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
  demandEventCatalog: INITIAL_DEMAND_EVENT_CATALOG,
  customerSocialReviewCatalog: INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
  modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
  modelOperationsCatalog: INITIAL_MODEL_OPERATIONS_CATALOG,
  promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
} satisfies GameSimulationCatalogs;
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('game simulation catalog boundary', () => {
  it('requires every catalog used by a simulation subsystem', () => {
    expectTypeOf<GameSimulationCatalogs['customerCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['customerCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['demandEventCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['demandEventCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['customerSocialReviewCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['customerSocialReviewCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['modelBlockCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['modelBlockCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['modelOperationsCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['modelOperationsCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['promotionCampaignCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['promotionCampaignCatalog']>>();
    expectTypeOf<GameSimulationCatalogs['companyContractCatalog']>().toEqualTypeOf<NonNullable<GameSimulationCatalogs['companyContractCatalog']>>();
  });
});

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
      facilities: [{ id: 'home', definitionId: 'home', placedItems: [{
        itemId: 'seat-1',
        definitionId: 'seat',
        origin: { x: 0, y: 0 },
        orientation: 'o000' as const,
        placementPolicy: 'player-managed' as const,
      }] }],
      inventory: [],
    },
    workforce: {
      ...initial.workforce,
      researchers: [{
        id: 'researcher-1',
        displayName: 'Test Researcher',
        appearanceProfileId: 'researcher-seo-yuna',
        rank: 2 as const,
        researchPower: 2,
        monthlySalary: 500,
        assignment: { seatItemId: 'seat-1' },
      }],
    },
  };
}

describe('game simulation research command', () => {
  it('transitions a data-defined ending research into a single ending event without relying on its id', () => {
    const singularityCatalog = createResearchCatalog([{
      id: 'final-frontier', label: '특이점', phase: 'singularity', branch: 'common',
      costContentId: 'research/tutorial', requiredResearchPoints: 1, prerequisiteIds: [], rewards: [],
      completionEffect: { type: 'start-game-ending', ending: 'singularity' },
    }], costs);
    const started = startResearch(createResearchState(), createCashState(100), singularityCatalog, {
      researchId: 'final-frontier', date, confirmed: true,
    });
    if (started.status !== 'success') throw new Error('test setup failed');
    const initial = createInitialGameState();
    const running = {
      ...initial,
      research: started.state,
      cash: started.cash,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 3 }),
    };

    const ended = executeGameSimulationCommand(running, {
      ...coreSimulationCatalogs, researchCatalog: singularityCatalog,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 10_000, reservedForContracts: 0 });
    const blocked = executeGameSimulationCommand(ended.state, {
      ...coreSimulationCatalogs, researchCatalog: singularityCatalog,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 10_000, reservedForContracts: 0 });

    expect(ended.state).toMatchObject({
      status: 'ending',
      endReason: 'singularity',
      time: { speed: 0, elapsedGameHours: 1, elapsedGameHourProgressNanoseconds: 0 },
      research: { activeResearch: null, completedResearchIds: ['final-frontier'] },
    });
    expect(ended.events.filter((event) => event.type === 'ending-started')).toEqual([
      { type: 'ending-started', researchId: 'final-frontier' },
    ]);
    expect(blocked).toEqual({ state: ended.state, events: [] });
  });

  it('advances research on simulation ticks using current assigned workforce and stops while paused', () => {
    const state = createRunningResearchState();
    const oneHour = executeGameSimulationCommand(state, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });
    const dismissed = dismissResearcher(oneHour.state.workforce, { researcherId: 'researcher-1', confirmed: true });
    if (dismissed.status !== 'success') throw new Error('test setup failed');
    const afterDismissal = executeGameSimulationCommand({ ...oneHour.state, workforce: dismissed.state }, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });
    const paused = executeGameSimulationCommand({ ...afterDismissal.state, time: executeGameTimeCommand(afterDismissal.state.time, { type: 'time/pause' }) }, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 10_000, reservedForContracts: 0,
    });

    expect(oneHour.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 3 });
    expect(getGameResearchProgressDisplay(oneHour.state, {
      researchCatalog,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
    }, 0)).toMatchObject({
      availableResearchPower: 3, estimatedRemainingGameHours: 6,
    });
    expect(afterDismissal.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 4 });
    expect(getGameResearchProgressDisplay(afterDismissal.state, {
      researchCatalog,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
    }, 0)).toMatchObject({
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

    const result = executeGameSimulationCommand(speedThree, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250 / 3, reservedForContracts: 0,
    });

    expect(result.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 3 });
    expect(result.events.filter((event) => event.type === 'simulation-tick')).toHaveLength(1);
  });

  it('uses the saved company-wide research bonus in simulation progress and ETA', () => {
    const state = createRunningResearchState();
    const boosted = {
      ...state,
      research: {
        ...state.research,
        permanentBonuses: { ...state.research.permanentBonuses, researchPowerFlat: 2 },
      },
    };

    const result = executeGameSimulationCommand(boosted, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });

    expect(result.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 5 });
    expect(getGameResearchProgressDisplay(result.state, {
      researchCatalog,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
    })).toMatchObject({
      availableResearchPower: 5,
      estimatedRemainingGameHours: 3,
    });
  });

  it('automatically turns service-model customer demand into quality-priced revenue on game-time ticks', () => {
    const facilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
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
      const result = placeModelBlock(modelGraph, research, INITIAL_MODEL_BLOCK_CATALOG, command);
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
      ...coreSimulationCatalogs,
      researchCatalog: INITIAL_RESEARCH_CATALOG,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG, modelOperationsCatalog: INITIAL_MODEL_OPERATIONS_CATALOG, serverCatalog, loanCatalog: INITIAL_LOAN_CATALOG,
    };
    const batched = executeGameSimulationCommand(serving, catalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0,
    });
    let tickByTick = serving;
    for (let index = 0; index < GAME_HOURS_PER_DAY; index += 1) {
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

  it('starts a public demand event and applies it to customer demand on the same simulation tick', () => {
    const demandEventCatalog = createDemandEventCatalog({
      initialPublicEventDelayGameHours: 1,
      publicEventCooldownGameHours: 24,
      historyLimit: 10,
      dailyDemandBands: [],
      publicEvents: [{
        id: 'surge', label: '수요 폭증', durationGameHours: 2, demandMultiplier: 2,
        socialPostVariants: [{
          displayName: '트렌드 데스크', handle: '@trend_desk', body: '요청이 늘고 있습니다.',
          appearanceProfileId: 'researcher-seo-yuna',
        }],
      }],
    });
    const customerSocialReviewCatalog = createCustomerSocialReviewCatalog({
      ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
      postingHoursByWeekday: {
        ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG.postingHoursByWeekday,
        saturday: [1],
      },
    });
    const initial = createInitialGameState();
    const serving: GameState = {
      ...initial,
      customers: { ...initial.customers, customerCount: 10 },
      demandEvents: createDemandEventState(demandEventCatalog),
      modelGraph: {
        ...initial.modelGraph,
        service: {
          installations: [
            { slotId: 'input-representation', blockId: 'starter-input' },
            { slotId: 'core-architecture', blockId: 'starter-core' },
            { slotId: 'output-generation', blockId: 'starter-output' },
          ],
          subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {},
        },
      },
    };

    const result = executeGameSimulationCommand(serving, {
      ...coreSimulationCatalogs,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
      demandEventCatalog,
      customerSocialReviewCatalog,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0 });

    expect(result.events).toContainEqual(expect.objectContaining({
      type: 'public-demand-event-started',
      occurrence: expect.objectContaining({ definitionId: 'surge' }),
    }));
    expect(result.state.demandEvents.activePublicEvent?.definitionId).toBe('surge');
    expect(result.state.demandEvents.history).toHaveLength(1);
    expect(result.state.customers.lastDemandRequestsPerDay).toBe(20);
    expect(result.state.customerSocialReviews.history).toHaveLength(1);
    expect(result.state.customerSocialReviews.history[0]).toMatchObject({
      kind: 'answer',
      postedAt: expect.objectContaining({ hour: 1 }),
    });

    const batched = executeGameSimulationCommand(serving, {
      ...coreSimulationCatalogs,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
      demandEventCatalog,
      customerSocialReviewCatalog,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 10 * 1_250, reservedForContracts: 0 });
    let tickByTick = serving;
    for (let hour = 0; hour < 10; hour += 1) {
      tickByTick = executeGameSimulationCommand(tickByTick, {
        ...coreSimulationCatalogs,
        customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
        modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
        demandEventCatalog,
        customerSocialReviewCatalog,
      }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0 }).state;
    }
    expect(batched.state).toEqual(tickByTick);

    const pausedServing = {
      ...result.state,
      time: executeGameTimeCommand(result.state.time, { type: 'time/pause' }),
    };
    const paused = executeGameSimulationCommand(pausedServing, {
      ...coreSimulationCatalogs,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
      demandEventCatalog,
      customerSocialReviewCatalog,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0 });
    expect(paused.state.demandEvents).toBe(pausedServing.demandEvents);
    expect(paused.state.customerSocialReviews).toBe(pausedServing.customerSocialReviews);
  });

  it('publishes one or two scheduled customer reviews per day and preserves batch equivalence', () => {
    const customerSocialReviewCatalog = createCustomerSocialReviewCatalog({
      ...INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
      historyLimit: 10,
    });
    const initial = createInitialGameState();
    const serving: GameState = {
      ...initial,
      customers: { ...initial.customers, customerCount: 10 },
      modelGraph: {
        ...initial.modelGraph,
        service: {
          installations: [
            { slotId: 'input-representation', blockId: 'starter-input' },
            { slotId: 'core-architecture', blockId: 'starter-core' },
            { slotId: 'output-generation', blockId: 'starter-output' },
          ],
          subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {},
        },
      },
    };
    const catalogs = {
      ...coreSimulationCatalogs,
      customerSocialReviewCatalog,
      customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
      modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
    };

    const batched = executeGameSimulationCommand(serving, catalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 3 * 30_000, reservedForContracts: 0,
    });
    let sequential = serving;
    for (let hour = 0; hour < 3 * GAME_HOURS_PER_DAY; hour += 1) {
      sequential = executeGameSimulationCommand(sequential, catalogs, {
        type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
      }).state;
    }

    expect(batched.state).toEqual(sequential);
    expect(batched.state.customerSocialReviews.nextOccurrenceSequence).toBe(4);
    expect(batched.state.customerSocialReviews.history).toHaveLength(4);
    expect(batched.state.customerSocialReviews.history.map((occurrence) => ({
      day: occurrence.postedAt.day,
      hour: occurrence.postedAt.hour,
    }))).toEqual([
      { day: 3, hour: 14 },
      { day: 4, hour: 10 },
      { day: 4, hour: 20 },
      { day: 5, hour: 13 },
    ]);
    expect(batched.state.customerSocialReviews.history.map((occurrence) => occurrence.kind)).toEqual([
      'answer', 'conversation', 'service', 'answer',
    ]);
    expect(new Set(batched.state.customerSocialReviews.history.map(
      (occurrence) => occurrence.socialPost.displayName,
    )).size).toBe(4);
  });

  it('keeps campaign duration paused, applies its promotion to customer inflow, and removes it after game-time expiry', () => {
    const initial = createInitialGameState();
    const started = startPromotionCampaign(initial.promotionCampaign, initial.cash, INITIAL_PROMOTION_CAMPAIGN_CATALOG, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const paused = executeGameSimulationCommand({
      ...initial,
      cash: started.cash,
      promotionCampaign: started.state,
      time: executeGameTimeCommand(initial.time, { type: 'time/pause' }),
    }, {
      ...coreSimulationCatalogs, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0 });
    const running = executeGameSimulationCommand({ ...paused.state, time: executeGameTimeCommand(paused.state.time, { type: 'time/set-speed', speed: 1 }) }, {
      ...coreSimulationCatalogs, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0 });
    const finished = executeGameSimulationCommand(running.state, {
      ...coreSimulationCatalogs, promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
    }, { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 167 * 1_250, reservedForContracts: 0 });

    expect(paused.state.promotionCampaign).toEqual(started.state);
    expect(running.state.promotionCampaign.activeCampaign).toEqual({ campaignId: 'local-launch', remainingGameHours: 167 });
    expect(getCampaignPromotionBonus(finished.state.promotionCampaign, INITIAL_PROMOTION_CAMPAIGN_CATALOG)).toBe(0);
    expect(finished.state.cash.current).toBeCloseTo(initial.cash.current - 170);
    const dailyPromotionExpenses = finished.state.cash.history.filter((entry) => entry.reason === CashChangeReason.Campaign);
    expect(dailyPromotionExpenses).toHaveLength(7);
    expect(dailyPromotionExpenses.map((entry) => entry.date.day)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect(dailyPromotionExpenses.every((entry) => Math.abs(entry.amount + 170 / 7) < 0.000_001)).toBe(true);
  });

  it('reserves company research power before player research and awards cash and trust when its duration completes', () => {
    const contractCatalog = createCompanyContractCatalog({
      candidateCount: 2,
      refreshIntervalGameHours: 24,
      contracts: [
        { id: 'research-partner', label: '연구 협력', durationGameHours: 1, resource: { kind: 'research-power', amount: 2 }, minimumModel: { quality: 0, maximumHallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, minimumTrust: 0, successCashReward: 500, successTrustBonus: 5, failureTrustPenalty: 5 },
        { id: 'server-pilot', label: '서버 운영', durationGameHours: 2, resource: { kind: 'server-capacity', amount: 1 }, minimumModel: { quality: 0, maximumHallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, minimumTrust: 0, successCashReward: 100, successTrustBonus: 1, failureTrustPenalty: 1 },
      ],
    });
    const running = createRunningResearchState();
    const state = {
      ...running,
      modelGraph: {
        editing: { installations: [], subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {} },
        service: { installations: [{ slotId: 'input-representation', blockId: 'starter-input' }, { slotId: 'core-architecture', blockId: 'starter-core' }, { slotId: 'output-generation', blockId: 'starter-output' }], subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {} },
      },
      companyContracts: {
        board: { candidateContractIds: ['research-partner', 'server-pilot'], remainingGameHoursUntilRefresh: 24, refreshSequence: 0 },
        activeContract: { contractId: 'research-partner', remainingGameHours: 1 },
      },
    };
    const result = executeGameSimulationCommand(state, { ...coreSimulationCatalogs, modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG, companyContractCatalog: contractCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 0,
    });

    expect(result.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 1 });
    expect(result.state.companyContracts.activeContract).toBeNull();
    expect(result.state.cash.current).toBe(500);
    expect(result.state.customers.trust).toBe(55);
  });

  it('derives contract reservations solely from state for simulation and research ETA', () => {
    const contractCatalog = createCompanyContractCatalog({
      candidateCount: 2,
      refreshIntervalGameHours: 24,
      contracts: [
        { id: 'research-partner', label: 'Research partner', durationGameHours: 2, resource: { kind: 'research-power', amount: 2 }, minimumModel: { quality: 0, maximumHallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, minimumTrust: 0, successCashReward: 500, successTrustBonus: 5, failureTrustPenalty: 5 },
        { id: 'server-pilot', label: 'Server pilot', durationGameHours: 2, resource: { kind: 'server-capacity', amount: 1 }, minimumModel: { quality: 0, maximumHallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, minimumTrust: 0, successCashReward: 100, successTrustBonus: 1, failureTrustPenalty: 1 },
      ],
    });
    const running = createRunningResearchState();
    const state = { ...running, companyContracts: { board: { candidateContractIds: ['research-partner', 'server-pilot'], remainingGameHoursUntilRefresh: 24, refreshSequence: 0 }, activeContract: { contractId: 'research-partner', remainingGameHours: 2 } } };

    const result = executeGameSimulationCommand(state, { ...coreSimulationCatalogs, companyContractCatalog: contractCatalog }, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_250, reservedForContracts: 2,
    });

    const progressCatalogs = {
      researchCatalog,
      facilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      companyContractCatalog: contractCatalog,
    };
    const displayWithIgnoredZero = getGameResearchProgressDisplay(state, progressCatalogs, 0);
    const displayWithIgnoredExternalReservation = getGameResearchProgressDisplay(state, progressCatalogs, 99);

    expect(result.state.research.activeResearch).toEqual({ researchId: 'tutorial', progress: 1 });
    expect(displayWithIgnoredZero?.availableResearchPower).toBe(1);
    expect(displayWithIgnoredExternalReservation?.availableResearchPower).toBe(1);
  });

  it('pauses in a bankruptcy decision state on failed upkeep and stops further simulation', () => {
    const chargedFacilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 1, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [],
    }, costs);
    const initial = createInitialGameState();
    const running = { ...initial, cash: createCashState(0), time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 1 }) };
    const chargedServerCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [], servers: [] }, chargedFacilityCatalog);
    const bankruptcyCatalogs = {
      ...coreSimulationCatalogs,
      researchCatalog,
      facilityCatalog: chargedFacilityCatalog,
      workforceCatalog: INITIAL_WORKFORCE_CATALOG,
      serverCatalog: chargedServerCatalog,
      loanCatalog: INITIAL_LOAN_CATALOG,
    };
    const bankrupt = executeGameSimulationCommand(running, bankruptcyCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 34 * 30_000, reservedForContracts: 0,
    });
    const afterGameOver = executeGameSimulationCommand(bankrupt.state, bankruptcyCatalogs, {
      type: 'simulation/advance-real-time', elapsedRealMilliseconds: 30_000, reservedForContracts: 0,
    });

    expect(bankrupt.state).toMatchObject({
      status: 'bankruptcy-pending',
      endReason: null,
      time: { speed: 0, lastRunningSpeed: 1, elapsedGameHourProgressNanoseconds: 0 },
      economy: { bankruptcy: { reason: 'monthly-upkeep', date: { year: 2026, month: 2, day: 6 }, amountDue: 1 } },
    });
    expect(afterGameOver).toEqual({ state: bankrupt.state, events: [] });
  });

  it('defers loan interest until the shared first-Friday settlement date', () => {
    const initial = createInitialGameState();
    const borrowed = takeLoan(initial.economy, createCashState(0), INITIAL_LOAN_CATALOG, {
      productId: 'small',
      date,
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const running = {
      ...initial,
      cash: borrowed.cash,
      economy: borrowed.state,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 1 }),
    };

    const dayBefore = executeGameSimulationCommand(running, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time',
      elapsedRealMilliseconds: 33 * 30_000,
      reservedForContracts: 0,
    });
    const settlementDay = executeGameSimulationCommand(dayBefore.state, coreSimulationCatalogs, {
      type: 'simulation/advance-real-time',
      elapsedRealMilliseconds: 30_000,
      reservedForContracts: 0,
    });

    expect(dayBefore.state.cash.current).toBe(3_000);
    expect(settlementDay.state.cash.current).toBe(2_941.7);
    expect(settlementDay.state.cash.history.at(-1)).toMatchObject({
      date: { year: 2026, month: 2, day: 6, weekday: 'friday' },
      amount: -58.3,
      reason: CashChangeReason.LoanInterest,
      contentId: 'small',
    });
  });
});
