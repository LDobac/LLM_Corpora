import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import {
  advanceCompanyContracts,
  createCompanyContractCatalog,
  createCompanyContractState,
  executeCompanyContractGuardedAction,
  getCompanyContractReservation,
  MINIMUM_COMPANY_CONTRACT_CANDIDATE_COUNT,
  startCompanyContract,
} from './CompanyContracts';

const catalog = createCompanyContractCatalog({
  candidateCount: 2,
  refreshIntervalGameHours: 24,
  contracts: [
    { id: 'server-pilot', label: '서버 파일럿', durationGameHours: 2, resource: { kind: 'server-capacity', amount: 5 }, minimumModel: { quality: 1, maximumHallucinationRate: 0, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 40, successCashReward: 500, successTrustBonus: 10, failureTrustPenalty: 8 },
    { id: 'research-partner', label: '연구 협력', durationGameHours: 3, resource: { kind: 'research-power', amount: 2 }, minimumModel: { quality: 1, maximumHallucinationRate: 0, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 50, successCashReward: 800, successTrustBonus: 12, failureTrustPenalty: 10 },
    { id: 'server-scale', label: '서버 확장', durationGameHours: 4, resource: { kind: 'server-capacity', amount: 8 }, minimumModel: { quality: 2, maximumHallucinationRate: -1, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 60, successCashReward: 1_200, successTrustBonus: 15, failureTrustPenalty: 12 },
  ],
});
const context = { totalServerCapacityPerDay: 15, totalResearchPower: 3, trust: 50, serviceModel: { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1 } };
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('company contracts', () => {
  it('exposes the board minimum as a named policy value', () => {
    expect(MINIMUM_COMPANY_CONTRACT_CANDIDATE_COUNT).toBe(2);
  });

  it('creates a data-defined multi-candidate board and rotates candidates on its game-time refresh interval', () => {
    const initial = createCompanyContractState(catalog, 0);
    const refreshed = advanceCompanyContracts(initial, createCashState(0), catalog, context, { elapsedGameHours: 24, date });

    expect(initial.board.candidateContractIds).toEqual(['server-pilot', 'research-partner']);
    expect(refreshed.state.board.candidateContractIds).toEqual(['research-partner', 'server-scale']);
    expect(refreshed.state.board.remainingGameHoursUntilRefresh).toBe(24);
  });

  it('accepts only a listed contract with sufficient current resource, trust, and service-model performance', () => {
    const state = createCompanyContractState(catalog, 0);
    const started = startCompanyContract(state, createCashState(0), catalog, context, { contractId: 'server-pilot' });
    const insufficientResource = startCompanyContract(state, createCashState(0), catalog, { ...context, totalServerCapacityPerDay: 4 }, { contractId: 'server-pilot' });
    const insufficientTrust = startCompanyContract(state, createCashState(0), catalog, { ...context, trust: 39 }, { contractId: 'server-pilot' });
    const insufficientModel = startCompanyContract(state, createCashState(0), catalog, { ...context, serviceModel: { ...context.serviceModel, quality: 0 } }, { contractId: 'server-pilot' });

    expect(started).toMatchObject({ status: 'success', state: { activeContract: { contractId: 'server-pilot', remainingGameHours: 2 } } });
    expect(insufficientResource).toMatchObject({ status: 'rejected', reason: 'insufficient-resource' });
    expect(insufficientTrust).toMatchObject({ status: 'rejected', reason: 'insufficient-trust' });
    expect(insufficientModel).toMatchObject({ status: 'rejected', reason: 'insufficient-model-performance' });
  });

  it('reserves exactly one resource before general work and pays success rewards only once at expiry', () => {
    const started = startCompanyContract(createCompanyContractState(catalog, 0), createCashState(100), catalog, context, { contractId: 'server-pilot' });
    if (started.status !== 'success') throw new Error('test setup failed');
    const oneHour = advanceCompanyContracts(started.state, started.cash, catalog, context, { elapsedGameHours: 1, date });
    const completed = advanceCompanyContracts(oneHour.state, oneHour.cash, catalog, context, { elapsedGameHours: 1, date });

    expect(getCompanyContractReservation(oneHour.state, catalog)).toEqual({ serverCapacityPerDay: 5, researchPower: 0 });
    expect(completed.state.activeContract).toBeNull();
    expect(completed.cash.current).toBe(600);
    expect(completed.trustChange).toBe(10);
    expect(getCompanyContractReservation(completed.state, catalog)).toEqual({ serverCapacityPerDay: 0, researchPower: 0 });
  });

  it('continues advancing the board after a contract completes within a multi-hour command', () => {
    const started = startCompanyContract(createCompanyContractState(catalog, 0), createCashState(100), catalog, context, { contractId: 'server-pilot' });
    if (started.status !== 'success') throw new Error('test setup failed');

    const batched = advanceCompanyContracts(started.state, started.cash, catalog, context, { elapsedGameHours: 3, date });
    const oneHour = advanceCompanyContracts(started.state, started.cash, catalog, context, { elapsedGameHours: 1, date });
    const twoHours = advanceCompanyContracts(oneHour.state, oneHour.cash, catalog, context, { elapsedGameHours: 1, date });
    const tickByTick = advanceCompanyContracts(twoHours.state, twoHours.cash, catalog, context, { elapsedGameHours: 1, date });

    expect(batched.state).toEqual(tickByTick.state);
    expect(batched.cash).toEqual(tickByTick.cash);
    expect(batched.trustChange).toBe(10);
  });

  it('fails without a reward when a required server or model stops meeting the active contract', () => {
    const started = startCompanyContract(createCompanyContractState(catalog, 0), createCashState(100), catalog, context, { contractId: 'server-pilot' });
    if (started.status !== 'success') throw new Error('test setup failed');

    const lostServer = advanceCompanyContracts(started.state, started.cash, catalog, { ...context, totalServerCapacityPerDay: 0 }, { elapsedGameHours: 1, date });
    const lostModel = advanceCompanyContracts(started.state, started.cash, catalog, { ...context, serviceModel: { ...context.serviceModel, quality: 0 } }, { elapsedGameHours: 1, date });

    expect(lostServer).toMatchObject({ state: { activeContract: null }, cash: started.cash, trustChange: -8 });
    expect(lostModel).toMatchObject({ state: { activeContract: null }, cash: started.cash, trustChange: -8 });
  });

  it('leaves the original action and contract unchanged on cancellation, then atomically applies both on confirmation', () => {
    const started = startCompanyContract(createCompanyContractState(catalog, 0), createCashState(100), catalog, context, { contractId: 'server-pilot' });
    if (started.status !== 'success') throw new Error('test setup failed');
    const riskyAction = { action: { installedServerIds: [] as readonly string[] }, contextAfterAction: { ...context, totalServerCapacityPerDay: 0 } };
    const cancelled = executeCompanyContractGuardedAction(started.state, started.cash, catalog, riskyAction, { confirmed: false });
    const forced = executeCompanyContractGuardedAction(started.state, started.cash, catalog, riskyAction, { confirmed: true });

    expect(cancelled).toMatchObject({ status: 'confirmation-required', state: started.state, cash: started.cash });
    expect(cancelled).not.toHaveProperty('action');
    expect(forced).toMatchObject({ status: 'contract-failed', action: riskyAction.action, state: { activeContract: null }, cash: started.cash, trustChange: -8 });
  });
});
