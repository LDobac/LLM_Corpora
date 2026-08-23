import { CashChangeReason, recordCashIncome, type CashState } from './Cash';
import type { GameDate } from './GameTime';
import type { ModelBlockStats } from './ModelGraph';

export const MINIMUM_COMPANY_CONTRACT_CANDIDATE_COUNT = 2;

export type CompanyContractResource =
  | { readonly kind: 'server-capacity'; readonly amount: number }
  | { readonly kind: 'research-power'; readonly amount: number };

export interface CompanyContractDefinition {
  readonly id: string;
  readonly label: string;
  readonly durationGameHours: number;
  readonly resource: CompanyContractResource;
  readonly minimumModel: { readonly quality: number; readonly maximumHallucinationRate: number; readonly generationSpeed: number; readonly contextWindow: number };
  readonly minimumTrust: number;
  readonly successCashReward: number;
  readonly successTrustBonus: number;
  readonly failureTrustPenalty: number;
}

export interface CompanyContractCatalog {
  readonly candidateCount: number;
  readonly refreshIntervalGameHours: number;
  readonly contracts: readonly CompanyContractDefinition[];
  readonly contractsById: Readonly<Record<string, CompanyContractDefinition>>;
}

export interface CompanyContractState {
  readonly board: { readonly candidateContractIds: readonly string[]; readonly remainingGameHoursUntilRefresh: number; readonly refreshSequence: number };
  readonly activeContract: { readonly contractId: string; readonly remainingGameHours: number } | null;
}

export interface CompanyContractContext {
  readonly totalServerCapacityPerDay: number;
  readonly totalResearchPower: number;
  readonly trust: number;
  readonly serviceModel: ModelBlockStats | null;
}

export type CompanyContractStartResult =
  | { readonly status: 'success'; readonly state: CompanyContractState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: 'unknown-board-contract' | 'contract-already-active' | 'insufficient-resource' | 'insufficient-trust' | 'insufficient-model-performance'; readonly state: CompanyContractState; readonly cash: CashState };

export type CompanyContractAdvanceResult = { readonly state: CompanyContractState; readonly cash: CashState; readonly trustChange: number; readonly completedContractId?: string };
/** A pure proposed mutation plus the resulting contract-relevant resources and service model. */
export interface CompanyContractRiskyAction<T> {
  readonly action: T;
  readonly contextAfterAction: CompanyContractContext;
}

/**
 * The atomic boundary used by server, facility, workforce, and service-model actions.
 * A caller must only commit `action` when this command returns it, so cancellation
 * leaves both its own state and the active company contract unchanged.
 */
export type CompanyContractGuardedActionResult<T> =
  | { readonly status: 'success'; readonly action: T; readonly state: CompanyContractState; readonly cash: CashState; readonly trustChange: 0 }
  | { readonly status: 'confirmation-required'; readonly state: CompanyContractState; readonly cash: CashState; readonly trustChange: 0; readonly contractId: string; readonly failureTrustPenalty: number }
  | { readonly status: 'contract-failed'; readonly action: T; readonly state: CompanyContractState; readonly cash: CashState; readonly trustChange: number; readonly failedContractId: string };

/** Data-only contract templates. Each definition can reserve exactly one company resource. */
export function createCompanyContractCatalog(input: { readonly candidateCount: number; readonly refreshIntervalGameHours: number; readonly contracts: readonly CompanyContractDefinition[] }): CompanyContractCatalog {
  if (!Number.isInteger(input.candidateCount) || input.candidateCount < MINIMUM_COMPANY_CONTRACT_CANDIDATE_COUNT || !Number.isInteger(input.refreshIntervalGameHours) || input.refreshIntervalGameHours <= 0 || input.contracts.length < input.candidateCount) throw new Error('Invalid company contract board configuration.');
  const contractsById: Record<string, CompanyContractDefinition> = {};
  for (const contract of input.contracts) {
    const m = contract.minimumModel;
    if (contract.id.trim() === '' || contractsById[contract.id] !== undefined || contract.label.trim() === '' || !Number.isInteger(contract.durationGameHours) || contract.durationGameHours <= 0 || !Number.isFinite(contract.resource.amount) || contract.resource.amount <= 0 || !Number.isFinite(m.quality) || !Number.isFinite(m.maximumHallucinationRate) || !Number.isFinite(m.generationSpeed) || !Number.isFinite(m.contextWindow) || !Number.isFinite(contract.minimumTrust) || contract.minimumTrust < 0 || !Number.isFinite(contract.successCashReward) || contract.successCashReward <= 0 || !Number.isFinite(contract.successTrustBonus) || contract.successTrustBonus <= 0 || !Number.isFinite(contract.failureTrustPenalty) || contract.failureTrustPenalty <= 0) throw new Error(`Invalid company contract '${contract.id}'.`);
    contractsById[contract.id] = Object.freeze({ ...contract, resource: Object.freeze({ ...contract.resource }), minimumModel: Object.freeze({ ...m }) });
  }
  return Object.freeze({ candidateCount: input.candidateCount, refreshIntervalGameHours: input.refreshIntervalGameHours, contracts: Object.freeze(Object.values(contractsById)), contractsById: Object.freeze(contractsById) });
}

export function createCompanyContractState(catalog: CompanyContractCatalog, elapsedGameHours = 0): CompanyContractState {
  if (!Number.isInteger(elapsedGameHours) || elapsedGameHours < 0) throw new Error('Invalid elapsed game hours.');
  return { board: createBoard(catalog, catalog.refreshIntervalGameHours, 0), activeContract: null };
}

export function startCompanyContract(state: CompanyContractState, cash: CashState, catalog: CompanyContractCatalog, context: CompanyContractContext, command: { readonly contractId: string }): CompanyContractStartResult {
  const contract = catalog.contractsById[command.contractId];
  if (contract === undefined || !state.board.candidateContractIds.includes(command.contractId)) return { status: 'rejected', reason: 'unknown-board-contract', state, cash };
  if (state.activeContract !== null) return { status: 'rejected', reason: 'contract-already-active', state, cash };
  if (!hasResource(contract, context)) return { status: 'rejected', reason: 'insufficient-resource', state, cash };
  if (context.trust < contract.minimumTrust) return { status: 'rejected', reason: 'insufficient-trust', state, cash };
  if (!hasModelPerformance(contract, context.serviceModel)) return { status: 'rejected', reason: 'insufficient-model-performance', state, cash };
  return { status: 'success', state: { ...state, activeContract: { contractId: contract.id, remainingGameHours: contract.durationGameHours } }, cash };
}

/** Advances board refreshes and the active contract with game-time only. */
export function advanceCompanyContracts(state: CompanyContractState, cash: CashState, catalog: CompanyContractCatalog, context: CompanyContractContext, input: { readonly elapsedGameHours: number; readonly date: GameDate }): CompanyContractAdvanceResult {
  if (!Number.isInteger(input.elapsedGameHours) || input.elapsedGameHours < 0) throw new Error('Invalid contract elapsed game hours.');
  let next = state;
  let nextCash = cash;
  let trustChange = 0;
  let completedContractId: string | undefined;
  let remaining = input.elapsedGameHours;
  while (remaining > 0) {
    const board = advanceBoardOneHour(next.board, catalog);
    if (next.activeContract === null) { next = { ...next, board }; remaining -= 1; continue; }
    const contract = getActiveContract(next, catalog);
    if (!hasResource(contract, context) || !hasModelPerformance(contract, context.serviceModel)) {
      next = { board, activeContract: null };
      trustChange -= contract.failureTrustPenalty;
      remaining -= 1;
      continue;
    }
    const left = next.activeContract.remainingGameHours - 1;
    if (left > 0) { next = { board, activeContract: { ...next.activeContract, remainingGameHours: left } }; remaining -= 1; continue; }
    nextCash = recordCashIncome(nextCash, { date: input.date, amount: contract.successCashReward, reason: CashChangeReason.ContractReward, contentId: contract.id });
    next = { board, activeContract: null };
    trustChange += contract.successTrustBonus;
    completedContractId = contract.id;
    remaining -= 1;
  }
  return completedContractId === undefined
    ? { state: next, cash: nextCash, trustChange }
    : { state: next, cash: nextCash, trustChange, completedContractId };
}

/**
 * Applies a potentially contract-breaking action only after an explicit warning
 * confirmation. This is deliberately generic: every affected named domain command
 * supplies its pure proposed result and the post-action context to this boundary.
 */
export function executeCompanyContractGuardedAction<T>(state: CompanyContractState, cash: CashState, catalog: CompanyContractCatalog, proposed: CompanyContractRiskyAction<T>, command: { readonly confirmed: boolean }): CompanyContractGuardedActionResult<T> {
  if (state.activeContract === null) return { status: 'success', action: proposed.action, state, cash, trustChange: 0 };
  const contract = getActiveContract(state, catalog);
  if (hasResource(contract, proposed.contextAfterAction) && hasModelPerformance(contract, proposed.contextAfterAction.serviceModel)) {
    return { status: 'success', action: proposed.action, state, cash, trustChange: 0 };
  }
  if (!command.confirmed) return { status: 'confirmation-required', state, cash, trustChange: 0, contractId: contract.id, failureTrustPenalty: contract.failureTrustPenalty };
  return { status: 'contract-failed', action: proposed.action, state: { ...state, activeContract: null }, cash, trustChange: -contract.failureTrustPenalty, failedContractId: contract.id };
}

export function getCompanyContractReservation(state: CompanyContractState, catalog: CompanyContractCatalog): { readonly serverCapacityPerDay: number; readonly researchPower: number } {
  if (state.activeContract === null) return { serverCapacityPerDay: 0, researchPower: 0 };
  const resource = getActiveContract(state, catalog).resource;
  return resource.kind === 'server-capacity' ? { serverCapacityPerDay: resource.amount, researchPower: 0 } : { serverCapacityPerDay: 0, researchPower: resource.amount };
}

function createBoard(catalog: CompanyContractCatalog, remainingGameHoursUntilRefresh: number, refreshSequence: number): CompanyContractState['board'] {
  const start = refreshSequence % catalog.contracts.length;
  return { candidateContractIds: Array.from({ length: catalog.candidateCount }, (_, index) => catalog.contracts[(start + index) % catalog.contracts.length]!.id), remainingGameHoursUntilRefresh, refreshSequence };
}
function advanceBoardOneHour(board: CompanyContractState['board'], catalog: CompanyContractCatalog): CompanyContractState['board'] { return board.remainingGameHoursUntilRefresh <= 1 ? createBoard(catalog, catalog.refreshIntervalGameHours, board.refreshSequence + 1) : { ...board, remainingGameHoursUntilRefresh: board.remainingGameHoursUntilRefresh - 1 }; }
function getActiveContract(state: CompanyContractState, catalog: CompanyContractCatalog): CompanyContractDefinition { const contract = state.activeContract === null ? undefined : catalog.contractsById[state.activeContract.contractId]; if (contract === undefined) throw new Error('Active company contract is not defined in the catalog.'); return contract; }
function hasResource(contract: CompanyContractDefinition, context: CompanyContractContext): boolean { return contract.resource.kind === 'server-capacity' ? context.totalServerCapacityPerDay >= contract.resource.amount : context.totalResearchPower >= contract.resource.amount; }
function hasModelPerformance(contract: CompanyContractDefinition, model: ModelBlockStats | null): boolean { return model !== null && model.quality >= contract.minimumModel.quality && model.hallucinationRate <= contract.minimumModel.maximumHallucinationRate && model.generationSpeed >= contract.minimumModel.generationSpeed && model.contextWindow >= contract.minimumModel.contextWindow; }
