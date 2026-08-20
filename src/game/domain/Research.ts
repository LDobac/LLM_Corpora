import { CashChangeReason, attemptContentExpense, type CashState } from './Cash';
import type { CostCatalog } from './CostCatalog';
import type { GameDate } from './GameTime';

export type ResearchReward =
  | { readonly type: 'unlock-content'; readonly contentId: string }
  | { readonly type: 'enhance-content'; readonly contentId: string; readonly enhancementId: string }
  | { readonly type: 'increase-server-capacity'; readonly mode: 'flat' | 'percent'; readonly amount: number }
  | { readonly type: 'increase-research-power'; readonly amount: number };

export interface ResearchPermanentBonuses {
  /** Added after applying the percentage bonus to total hardware capacity. */
  readonly serverCapacityPerDayFlat: number;
  /** Additive percentage points; 10 means +10%, and 10 + 20 means +30%. */
  readonly serverCapacityPercent: number;
  /** Company-wide fixed research power added after founder, staff, and furniture power. */
  readonly researchPowerFlat: number;
}

export interface ResearchDefinition {
  readonly id: string;
  /** Player-facing name. Older fixtures fall back to id until content supplies one. */
  readonly label?: string;
  /** Optional player-facing description. UI-generated copy is used when omitted. */
  readonly description?: string;
  /** Special content may suppress its reward section without teaching UI about content ids. */
  readonly hideRewardsInUi?: boolean;
  /** Optional content-layout metadata preserved for research-tree grouping. */
  readonly phase?: string;
  /** Optional content-layout metadata preserved for branch grouping. */
  readonly branch?: string;
  readonly costContentId: string;
  readonly requiredResearchPoints: number;
  readonly prerequisiteIds: readonly string[];
  readonly rewards: readonly ResearchReward[];
}

export interface ResearchCatalog {
  readonly costs: CostCatalog;
  readonly definitionsById: Readonly<Record<string, ResearchDefinition>>;
}

export interface ResearchState {
  readonly completedResearchIds: readonly string[];
  readonly unlockedContentIds: readonly string[];
  readonly enhancementsByContentId: Readonly<Record<string, readonly string[]>>;
  readonly permanentBonuses: ResearchPermanentBonuses;
  readonly activeResearch: { readonly researchId: string; readonly progress: number } | null;
}

export type ResearchStartResult =
  | { readonly status: 'success'; readonly state: ResearchState; readonly cash: CashState }
  | { readonly status: 'confirmation-required'; readonly state: ResearchState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: ResearchState; readonly cash: CashState };

export interface ResearchTreeDisplayItem {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly hideRewardsInUi?: boolean;
  readonly phase?: string;
  readonly branch?: string;
  readonly status: 'completed' | 'active' | 'available' | 'locked';
  readonly costContentId: string;
  readonly cost: number;
  readonly requiredResearchPoints: number;
  readonly prerequisiteIds: readonly string[];
  readonly rewards: readonly ResearchReward[];
}

export interface ResearchStartConfirmationDisplay {
  readonly researchId: string;
  readonly researchLabel: string;
  readonly hideRewardsInUi?: boolean;
  readonly cost: number;
  readonly requiredResearchPoints: number;
  readonly availableResearchPower: number;
  readonly estimatedGameHours: number | null;
  readonly rewards: readonly ResearchReward[];
}

export type ImmediateResearchCompletionResult =
  | { readonly status: 'success'; readonly state: ResearchState; readonly researchId: string }
  | { readonly status: 'rejected'; readonly reason: 'unknown-research' | 'no-active-research'; readonly state: ResearchState };

export function createResearchCatalog(definitions: readonly ResearchDefinition[], costs: CostCatalog): ResearchCatalog {
  const definitionsById: Record<string, ResearchDefinition> = {};
  for (const definition of definitions) {
    if (definition.id.trim() === '' || definitionsById[definition.id] !== undefined) throw new Error(`Invalid or duplicate research '${definition.id}'.`);
    if (definition.label !== undefined && definition.label.trim() === '') throw new Error(`Invalid research label '${definition.id}'.`);
    if (definition.description !== undefined && definition.description.trim() === '') throw new Error(`Invalid research description '${definition.id}'.`);
    if (definition.phase !== undefined && definition.phase.trim() === '') throw new Error(`Invalid research phase '${definition.id}'.`);
    if (definition.branch !== undefined && definition.branch.trim() === '') throw new Error(`Invalid research branch '${definition.id}'.`);
    if (!Number.isFinite(definition.requiredResearchPoints) || definition.requiredResearchPoints <= 0) throw new Error(`Invalid research requirement '${definition.id}'.`);
    if (costs.amountsByContentId[definition.costContentId] === undefined) throw new Error(`Missing research cost '${definition.id}'.`);
    if (new Set(definition.prerequisiteIds).size !== definition.prerequisiteIds.length || definition.prerequisiteIds.includes(definition.id)) throw new Error(`Invalid research prerequisites '${definition.id}'.`);
    validateRewards(definition);
    definitionsById[definition.id] = Object.freeze({
      ...definition,
      prerequisiteIds: Object.freeze([...definition.prerequisiteIds]),
      rewards: Object.freeze(definition.rewards.map((reward) => Object.freeze({ ...reward }))),
    });
  }
  for (const definition of Object.values(definitionsById)) {
    if (definition.prerequisiteIds.some((id) => definitionsById[id] === undefined)) throw new Error(`Unknown research prerequisite '${definition.id}'.`);
  }
  validateNoPrerequisiteCycles(definitionsById);
  return Object.freeze({ costs, definitionsById: Object.freeze(definitionsById) });
}

export function createResearchState(): ResearchState {
  return {
    completedResearchIds: [],
    unlockedContentIds: [],
    enhancementsByContentId: {},
    permanentBonuses: { serverCapacityPerDayFlat: 0, serverCapacityPercent: 0, researchPowerFlat: 0 },
    activeResearch: null,
  };
}

export function getResearchTreeDisplay(state: ResearchState, catalog: ResearchCatalog): readonly ResearchTreeDisplayItem[] {
  return Object.values(catalog.definitionsById).map((definition) => ({
    id: definition.id,
    label: definition.label ?? definition.id,
    ...(definition.description === undefined ? {} : { description: definition.description }),
    ...(definition.hideRewardsInUi === true ? { hideRewardsInUi: true } : {}),
    ...(definition.phase === undefined ? {} : { phase: definition.phase }),
    ...(definition.branch === undefined ? {} : { branch: definition.branch }),
    status: state.completedResearchIds.includes(definition.id)
      ? 'completed'
      : state.activeResearch?.researchId === definition.id
        ? 'active'
        : hasPrerequisites(state, definition) ? 'available' : 'locked',
    costContentId: definition.costContentId,
    cost: catalog.costs.amountsByContentId[definition.costContentId]!,
    requiredResearchPoints: definition.requiredResearchPoints,
    prerequisiteIds: definition.prerequisiteIds,
    rewards: definition.rewards,
  }));
}

export function startResearch(
  state: ResearchState,
  cash: CashState,
  catalog: ResearchCatalog,
  command: { readonly researchId: string; readonly date: GameDate; readonly confirmed?: boolean },
): ResearchStartResult {
  const definition = catalog.definitionsById[command.researchId];
  if (definition === undefined) return reject(state, cash, 'unknown-research');
  if (state.activeResearch !== null) return reject(state, cash, 'research-already-active');
  if (state.completedResearchIds.includes(definition.id)) return reject(state, cash, 'research-already-completed');
  if (!hasPrerequisites(state, definition)) return reject(state, cash, 'research-prerequisites-not-met');
  if (command.confirmed !== true) return { status: 'confirmation-required', state, cash };
  const expense = attemptContentExpense(cash, catalog.costs, { date: command.date, reason: CashChangeReason.Research, contentId: definition.costContentId });
  if (expense.status === 'rejected') return { ...expense, state };
  return { status: 'success', cash: expense.cash, state: { ...state, activeResearch: { researchId: definition.id, progress: 0 } } };
}

/** Data for the confirmation dialog; null means this node cannot be started now. */
export function getResearchStartConfirmationDisplay(
  state: ResearchState,
  catalog: ResearchCatalog,
  researchId: string,
  totalResearchPower: number,
  reservedForContracts: number,
): ResearchStartConfirmationDisplay | null {
  const definition = catalog.definitionsById[researchId];
  if (definition === undefined || state.activeResearch !== null || state.completedResearchIds.includes(researchId) || !hasPrerequisites(state, definition)) return null;
  const availableResearchPower = getAvailableResearchPower(totalResearchPower, reservedForContracts);
  return {
    researchId: definition.id,
    researchLabel: definition.label ?? definition.id,
    ...(definition.hideRewardsInUi === true ? { hideRewardsInUi: true } : {}),
    cost: catalog.costs.amountsByContentId[definition.costContentId]!,
    requiredResearchPoints: definition.requiredResearchPoints,
    availableResearchPower,
    estimatedGameHours: availableResearchPower > 0 ? Math.ceil(definition.requiredResearchPoints / availableResearchPower) : null,
    rewards: definition.rewards,
  };
}

/** Advances a running research by game time only. Unused power and excess completion progress are discarded. */
export function advanceResearch(
  state: ResearchState,
  catalog: ResearchCatalog,
  input: { readonly elapsedGameHours: number; readonly totalResearchPower: number; readonly reservedForContracts: number },
): ResearchState {
  if (state.activeResearch === null || !Number.isFinite(input.elapsedGameHours) || input.elapsedGameHours <= 0) return state;
  const definition = catalog.definitionsById[state.activeResearch.researchId];
  if (definition === undefined) throw new Error(`Unknown active research '${state.activeResearch.researchId}'.`);
  const availableResearchPower = getAvailableResearchPower(input.totalResearchPower, input.reservedForContracts);
  if (availableResearchPower <= 0) return state;
  const progress = Math.min(definition.requiredResearchPoints, state.activeResearch.progress + availableResearchPower * input.elapsedGameHours);
  if (progress < definition.requiredResearchPoints) return { ...state, activeResearch: { researchId: definition.id, progress } };
  return applyResearchRewards({ ...state, activeResearch: null, completedResearchIds: [...state.completedResearchIds, definition.id] }, definition);
}

/** Named domain command used by development tooling to finish the current research without advancing time. */
export function completeActiveResearchImmediately(
  state: ResearchState,
  catalog: ResearchCatalog,
): ImmediateResearchCompletionResult {
  if (state.activeResearch === null) return { status: 'rejected', reason: 'no-active-research', state };
  return completeResearchImmediately(state, catalog, state.activeResearch.researchId);
}

/** Development-only completion primitive; callers remain responsible for guarding access to it. */
export function completeResearchImmediately(
  state: ResearchState,
  catalog: ResearchCatalog,
  researchId: string,
): ImmediateResearchCompletionResult {
  const definition = catalog.definitionsById[researchId];
  if (definition === undefined) return { status: 'rejected', reason: 'unknown-research', state };
  if (state.completedResearchIds.includes(researchId)) {
    return { status: 'success', researchId, state: { ...state, activeResearch: null } };
  }
  return {
    status: 'success',
    researchId,
    state: applyResearchRewards({
      ...state,
      activeResearch: null,
      completedResearchIds: [...state.completedResearchIds, researchId],
    }, definition),
  };
}

/** Development-only batch completion primitive that preserves an excluded active research. */
export function completeAllResearchExceptImmediately(
  state: ResearchState,
  catalog: ResearchCatalog,
  excludedResearchIds: readonly string[],
): ResearchState {
  const excluded = new Set(excludedResearchIds);
  const excludedActiveResearch = state.activeResearch !== null && excluded.has(state.activeResearch.researchId)
    ? state.activeResearch
    : null;
  let nextState = state;

  for (const researchId of Object.keys(catalog.definitionsById)) {
    if (excluded.has(researchId)) continue;
    const result = completeResearchImmediately(nextState, catalog, researchId);
    if (result.status === 'success') nextState = result.state;
  }

  return excludedActiveResearch === null
    ? nextState
    : { ...nextState, activeResearch: excludedActiveResearch };
}

export function getResearchProgressDisplay(
  state: ResearchState,
  catalog: ResearchCatalog,
  totalResearchPower: number,
  reservedForContracts: number,
): { readonly researchId: string; readonly researchLabel: string; readonly progress: number; readonly requiredResearchPoints: number; readonly availableResearchPower: number; readonly estimatedRemainingGameHours: number | null } | null {
  if (state.activeResearch === null) return null;
  const definition = catalog.definitionsById[state.activeResearch.researchId];
  if (definition === undefined) throw new Error(`Unknown active research '${state.activeResearch.researchId}'.`);
  const availableResearchPower = getAvailableResearchPower(totalResearchPower, reservedForContracts);
  return {
    researchId: definition.id,
    researchLabel: definition.label ?? definition.id,
    progress: state.activeResearch.progress,
    requiredResearchPoints: definition.requiredResearchPoints,
    availableResearchPower,
    estimatedRemainingGameHours: availableResearchPower > 0 ? Math.ceil((definition.requiredResearchPoints - state.activeResearch.progress) / availableResearchPower) : null,
  };
}

function applyResearchRewards(state: ResearchState, definition: ResearchDefinition): ResearchState {
  let unlockedContentIds = state.unlockedContentIds;
  const enhancementsByContentId: Record<string, readonly string[]> = { ...state.enhancementsByContentId };
  let permanentBonuses = state.permanentBonuses;
  for (const reward of definition.rewards) {
    if (reward.type === 'unlock-content' && !unlockedContentIds.includes(reward.contentId)) unlockedContentIds = [...unlockedContentIds, reward.contentId];
    if (reward.type === 'enhance-content') {
      const existing = enhancementsByContentId[reward.contentId] ?? [];
      if (!existing.includes(reward.enhancementId)) enhancementsByContentId[reward.contentId] = [...existing, reward.enhancementId];
    }
    if (reward.type === 'increase-server-capacity') {
      permanentBonuses = reward.mode === 'flat'
        ? { ...permanentBonuses, serverCapacityPerDayFlat: permanentBonuses.serverCapacityPerDayFlat + reward.amount }
        : { ...permanentBonuses, serverCapacityPercent: permanentBonuses.serverCapacityPercent + reward.amount };
    }
    if (reward.type === 'increase-research-power') {
      permanentBonuses = { ...permanentBonuses, researchPowerFlat: permanentBonuses.researchPowerFlat + reward.amount };
    }
  }
  return {
    ...state,
    unlockedContentIds,
    enhancementsByContentId: Object.freeze(enhancementsByContentId),
    permanentBonuses: Object.freeze(permanentBonuses),
  };
}

function hasPrerequisites(state: ResearchState, definition: ResearchDefinition): boolean {
  return definition.prerequisiteIds.every((id) => state.completedResearchIds.includes(id));
}

function getAvailableResearchPower(totalResearchPower: number, reservedForContracts: number): number {
  if (!Number.isFinite(totalResearchPower) || !Number.isFinite(reservedForContracts) || totalResearchPower < 0 || reservedForContracts < 0) return 0;
  return Math.max(0, totalResearchPower - reservedForContracts);
}

function validateRewards(definition: ResearchDefinition): void {
  const keys = new Set<string>();
  for (const reward of definition.rewards) {
    let key: string;
    if (reward.type === 'unlock-content') {
      key = `${reward.type}:${reward.contentId}`;
      if (reward.contentId.trim() === '') throw new Error(`Invalid research reward '${definition.id}'.`);
    } else if (reward.type === 'enhance-content') {
      key = `${reward.type}:${reward.contentId}:${reward.enhancementId}`;
      if (reward.contentId.trim() === '' || reward.enhancementId.trim() === '') throw new Error(`Invalid research reward '${definition.id}'.`);
    } else if (reward.type === 'increase-server-capacity') {
      key = `${reward.type}:${reward.mode}`;
      if (!Number.isFinite(reward.amount) || reward.amount <= 0) throw new Error(`Invalid research reward '${definition.id}'.`);
    } else {
      key = reward.type;
      if (!Number.isFinite(reward.amount) || reward.amount <= 0) throw new Error(`Invalid research reward '${definition.id}'.`);
    }
    if (keys.has(key)) throw new Error(`Invalid research reward '${definition.id}'.`);
    keys.add(key);
  }
}

function validateNoPrerequisiteCycles(definitionsById: Readonly<Record<string, ResearchDefinition>>): void {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const visit = (id: string): void => {
    if (visiting.has(id)) throw new Error(`Cyclic research prerequisites '${id}'.`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const prerequisiteId of definitionsById[id].prerequisiteIds) visit(prerequisiteId);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of Object.keys(definitionsById)) visit(id);
}

function reject(state: ResearchState, cash: CashState, reason: string): ResearchStartResult {
  return { status: 'rejected', reason, state, cash };
}
