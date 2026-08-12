import { describe, expect, it } from 'vitest';
import { createGameContent } from '../content/GameContent';
import { INITIAL_GAME_CONTENT } from '../content/InitialGameContent';
import { createInitialGameState } from './GameState';

describe('createInitialGameState', () => {
  it('creates a serializable company with the approved starting resources', () => {
    const state = createInitialGameState(undefined, () => 0);

    expect(state).toEqual({
      status: 'active',
      cash: { current: 1500, history: [] },
      facilities: {
        facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }],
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
        editing: { installations: [], enhancementSnapshotByContentId: {} },
        service: null,
      },
      customers: {
        customerCount: 0,
        trust: 50,
        overload: { consecutiveGameHours: 0, stage: 'normal' },
        lastDemandRequestsPerDay: 0,
        lastProcessedRequestsPerDay: 0,
        lastUnprocessedRequestsPerDay: 0,
        lastRevenuePerDay: 0,
      },
      promotionCampaign: { activeCampaign: null },
      companyContracts: {
        board: {
          candidateContractIds: ['server-pilot', 'research-partner', 'server-scale'],
          remainingGameHoursUntilRefresh: 168,
          refreshSequence: 0,
        },
        activeContract: null,
      },
      economy: { activeLoans: [], lastMonthlyUpkeepDateKey: null, bankruptcy: null },
      workforce: {
        founder: { id: 'founder', researchPower: 1 },
        researchers: [],
        recruitment: {
          candidates: [
            { id: 'candidate-0', rank: 1, researchPower: 1, monthlySalary: 320, hiringCostContentId: 'researcher/hire' },
            { id: 'candidate-1', rank: 1, researchPower: 1, monthlySalary: 320, hiringCostContentId: 'researcher/hire' },
            { id: 'candidate-2', rank: 1, researchPower: 1, monthlySalary: 320, hiringCostContentId: 'researcher/hire' },
          ],
          nextRerollAtElapsedGameHours: 24,
          nextCandidateSequence: 3,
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
      tutorial: {
        status: 'active',
        step: 'check-starting-state',
      },
      time: {
        speed: 0,
        elapsedGameHours: 0,
        elapsedGameHourProgressNanoseconds: 0,
      },
    });
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it('uses the new-game random source to generate recruitment candidates', () => {
    const state = createInitialGameState(undefined, () => 0.999);

    expect(state.workforce.recruitment.candidates[0]).toMatchObject({ rank: 5, researchPower: 5 });
  });

  it('builds starting company identities and location from content data', () => {
    const content = createGameContent({
      ...INITIAL_GAME_CONTENT,
      setup: {
        ...INITIAL_GAME_CONTENT.setup,
        startingFacilityDefinitionId: 'starter-office',
        founder: { id: 'custom-founder', role: 'founder' },
        startingEquipment: [{
          id: 'custom-pc',
          type: 'personal-pc',
          facilityId: 'starter-office',
          sellable: false,
        }],
      },
    });

    const state = createInitialGameState(undefined, () => 0, content);

    expect(state.facilities.facilities).toEqual([
      { id: 'starter-office', definitionId: 'starter-office', placedItems: [] },
    ]);
    expect(state.people).toEqual([{ id: 'custom-founder', role: 'founder' }]);
    expect(state.equipment).toEqual([{
      id: 'custom-pc',
      type: 'personal-pc',
      facilityId: 'starter-office',
      sellable: false,
    }]);
  });
});
