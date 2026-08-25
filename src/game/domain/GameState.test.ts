import { describe, expect, it } from 'vitest';
import { createGameContent } from '../content/GameContent';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import { createInitialGameState } from './GameState';
import { DEFAULT_PLAYER_SETTINGS } from './PlayerSettings';
import { FOUNDER_PERSON_ID } from './Workforce';

describe('createInitialGameState', () => {
  it('creates a serializable company with the approved starting resources', () => {
    const state = createInitialGameState(undefined, () => 0);
    const initialContractIds = INITIAL_GAME_CONTENT.companyContractCatalog.contracts
      .slice(0, INITIAL_GAME_CONTENT.companyContractCatalog.candidateCount)
      .map((contract) => contract.id);
    const rankOne = INITIAL_GAME_CONTENT.workforceCatalog.ranksByRank[1];

    expect(state).toEqual({
      status: 'active',
      endReason: null,
      cash: { current: 1_100, history: [] },
      facilities: {
        facilities: [{
          id: 'home',
          definitionId: 'home',
          placedItems: [
            { itemId: 'home-personal-pc-desk', definitionId: 'personal-pc-desk', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'fixed' },
            { itemId: 'home-compact-rack', definitionId: 'compact-rack', origin: { x: 0, y: 2 }, orientation: 'o000', placementPolicy: 'fixed' },
          ],
        }],
        inventory: [],
      },
      servers: { installedServers: [] },
      research: {
        completedResearchIds: [],
        unlockedContentIds: [],
        enhancementsByContentId: {},
        permanentBonuses: { serverCapacityPerDayFlat: 0, serverCapacityPercent: 0, researchPowerFlat: 0 },
        activeResearch: null,
      },
      modelGraph: {
        editing: { installations: [], subBlocks: [], subConnections: [], enhancementSnapshotByContentId: {} },
        service: null,
      },
      customers: {
        customerCount: 0,
        trust: 50,
        history: [],
        hourlyDemandHistory: [],
        overload: { consecutiveGameHours: 0, stage: 'normal' },
        lastDemandRequestsPerDay: 0,
        lastProcessedRequestsPerDay: 0,
        lastUnprocessedRequestsPerDay: 0,
        lastRevenuePerDay: 0,
      },
      demandEvents: {
        activePublicEvent: null,
        remainingGameHoursUntilNextPublicEvent: 72,
        nextPublicEventSequence: 0,
        history: [],
      },
      customerSocialReviews: {
        nextOccurrenceSequence: 0,
        history: [],
      },
      promotionCampaign: { activeCampaign: null },
      companyContracts: {
        board: {
          candidateContractIds: initialContractIds,
          remainingGameHoursUntilRefresh: 168,
          refreshSequence: 0,
        },
        activeContract: null,
      },
      economy: { activeLoans: [], lastMonthlyUpkeepDateKey: null, bankruptcy: null },
      workforce: {
        founder: { id: 'founder', researchPower: 1, displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' },
        researchers: [],
        recruitment: {
          candidates: [
            { id: 'candidate-0', displayName: '서윤아', appearanceProfileId: 'researcher-seo-yuna', rank: 1, researchPower: rankOne.researchPower, monthlySalary: rankOne.monthlySalary.min, hiringCostContentId: rankOne.hiringCostContentId },
            { id: 'candidate-1', displayName: '한지민', appearanceProfileId: 'researcher-seo-yuna', rank: 1, researchPower: rankOne.researchPower, monthlySalary: rankOne.monthlySalary.min, hiringCostContentId: rankOne.hiringCostContentId },
            { id: 'candidate-2', displayName: '오민서', appearanceProfileId: 'researcher-seo-yuna', rank: 1, researchPower: rankOne.researchPower, monthlySalary: rankOne.monthlySalary.min, hiringCostContentId: rankOne.hiringCostContentId },
            { id: 'candidate-3', displayName: '김태오', appearanceProfileId: 'researcher-kim-taeo', rank: 1, researchPower: rankOne.researchPower, monthlySalary: rankOne.monthlySalary.min, hiringCostContentId: rankOne.hiringCostContentId },
            { id: 'candidate-4', displayName: '박준호', appearanceProfileId: 'researcher-kim-taeo', rank: 1, researchPower: rankOne.researchPower, monthlySalary: rankOne.monthlySalary.min, hiringCostContentId: rankOne.hiringCostContentId },
          ],
          nextRerollAtElapsedGameHours: 24,
          nextCandidateSequence: 5,
        },
      },
      people: [{ id: 'founder', role: 'founder' }],
      equipment: [
        {
          id: 'personal-pc',
          type: 'personal-pc',
          facilityId: 'home',
          sellable: false,
        },
      ],
      tutorial: { status: 'pending' },
      time: {
        speed: 1,
        lastRunningSpeed: 1,
        elapsedGameHours: 0,
        elapsedGameHourProgressNanoseconds: 0,
      },
    });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('guarantees the guided rank only for a new game that will run the tutorial', () => {
    const tutorialState = createInitialGameState({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: false }, () => 0.999);
    const regularState = createInitialGameState({ ...DEFAULT_PLAYER_SETTINGS, tutorialCompleted: true }, () => 0.999);

    expect(tutorialState.workforce.recruitment.candidates.map(({ rank, researchPower }) => ({ rank, researchPower }))).toEqual([
      { rank: 1, researchPower: 1 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
    ]);
    expect(regularState.workforce.recruitment.candidates.map(({ rank, researchPower }) => ({ rank, researchPower }))).toEqual([
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
      { rank: 5, researchPower: 5 },
    ]);
  });

  it('builds the starting location and equipment from content data while retaining the canonical founder id', () => {
    const facilityCatalog = {
      ...INITIAL_GAME_CONTENT.facilityCatalog,
      facilitiesById: {
        ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById,
        'starter-office': {
          ...INITIAL_GAME_CONTENT.facilityCatalog.facilitiesById['starter-office']!,
        },
      },
    };
    const content = createGameContent({
      ...INITIAL_GAME_CONTENT,
      facilityCatalog,
      serverCatalog: { ...INITIAL_GAME_CONTENT.serverCatalog, facilityCatalog },
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingFacilityDefinitionId: 'starter-office',
        founder: { id: FOUNDER_PERSON_ID, role: 'founder' },
        startingEquipment: [{
          id: 'custom-pc',
          type: 'personal-pc',
          facilityId: 'starter-office',
          sellable: false,
        }],
        startingPlacedItems: INITIAL_GAME_CONTENT.setup.startingPlacedItems.map((item) => ({
          ...item,
          facilityId: 'starter-office',
        })),
      },
    });

    const state = createInitialGameState(undefined, () => 0, content);

    expect(state.facilities.facilities).toEqual([
      {
        id: 'starter-office',
        definitionId: 'starter-office',
        placedItems: INITIAL_GAME_CONTENT.setup.startingPlacedItems.map(({ facilityId: _facilityId, ...item }) => ({
          ...item,
        })),
      },
    ]);
    expect(state.people).toEqual([{ id: FOUNDER_PERSON_ID, role: 'founder' }]);
    expect(state.equipment).toEqual([{
      id: 'custom-pc',
      type: 'personal-pc',
      facilityId: 'starter-office',
      sellable: false,
    }]);
  });
});
