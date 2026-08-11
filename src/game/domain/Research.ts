import { CashChangeReason, attemptContentExpense, type CashState } from './Cash';
import type { CostCatalog } from './CostCatalog';
import type { GameDate } from './GameTime';

export type ResearchReward =
  | { readonly type: 'unlock-content'; readonly contentId: string }
  | { readonly type: 'enhance-content'; readonly contentId: string; readonly enhancementId: string };

export interface ResearchDefinition {
  readonly id: string;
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
  readonly activeResearch: { readonly researchId: string; readonly progress: number } | null;
}

export type ResearchStartResult =
  | { readonly status: 'success'; readonly state: ResearchState; readonly cash: CashState }
  | { readonly status: 'confirmation-required'; readonly state: ResearchState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: string; readonly state: ResearchState; readonly cash: CashState };

export interface ResearchTreeDisplayItem {
  readonly id: string;
  readonly status: 'completed' | 'active' | 'available' | 'locked';
  readonly costContentId: string;
  readonly requiredResearchPoints: number;
  readonly prerequisiteIds: readonly string[];
  readonly rewards: readonly ResearchReward[];
}

export interface ResearchStartConfirmationDisplay {
  readonly researchId: string;
  readonly cost: number;
  readonly requiredResearchPoints: number;
  readonly availableResearchPower: number;
  readonly estimatedGameHours: number | null;
  readonly rewards: readonly ResearchReward[];
}

export function createResearchCatalog(definitions: readonly ResearchDefinition[], costs: CostCatalog): ResearchCatalog {
  const definitionsById: Record<string, ResearchDefinition> = {};
  for (const definition of definitions) {
    if (definition.id.trim() === '' || definitionsById[definition.id] !== undefined) throw new Error(`Invalid or duplicate research '${definition.id}'.`);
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
  return { completedResearchIds: [], unlockedContentIds: [], enhancementsByContentId: {}, activeResearch: null };
}

export function getResearchTreeDisplay(state: ResearchState, catalog: ResearchCatalog): readonly ResearchTreeDisplayItem[] {
  return Object.values(catalog.definitionsById).map((definition) => ({
    id: definition.id,
    status: state.completedResearchIds.includes(definition.id)
      ? 'completed'
      : state.activeResearch?.researchId === definition.id
        ? 'active'
        : hasPrerequisites(state, definition) ? 'available' : 'locked',
    costContentId: definition.costContentId,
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

export function getResearchProgressDisplay(
  state: ResearchState,
  catalog: ResearchCatalog,
  totalResearchPower: number,
  reservedForContracts: number,
): { readonly researchId: string; readonly progress: number; readonly requiredResearchPoints: number; readonly availableResearchPower: number; readonly estimatedRemainingGameHours: number | null } | null {
  if (state.activeResearch === null) return null;
  const definition = catalog.definitionsById[state.activeResearch.researchId];
  if (definition === undefined) throw new Error(`Unknown active research '${state.activeResearch.researchId}'.`);
  const availableResearchPower = getAvailableResearchPower(totalResearchPower, reservedForContracts);
  return {
    researchId: definition.id,
    progress: state.activeResearch.progress,
    requiredResearchPoints: definition.requiredResearchPoints,
    availableResearchPower,
    estimatedRemainingGameHours: availableResearchPower > 0 ? Math.ceil((definition.requiredResearchPoints - state.activeResearch.progress) / availableResearchPower) : null,
  };
}

function applyResearchRewards(state: ResearchState, definition: ResearchDefinition): ResearchState {
  let unlockedContentIds = state.unlockedContentIds;
  const enhancementsByContentId: Record<string, readonly string[]> = { ...state.enhancementsByContentId };
  for (const reward of definition.rewards) {
    if (reward.type === 'unlock-content' && !unlockedContentIds.includes(reward.contentId)) unlockedContentIds = [...unlockedContentIds, reward.contentId];
    if (reward.type === 'enhance-content') {
      const existing = enhancementsByContentId[reward.contentId] ?? [];
      if (!existing.includes(reward.enhancementId)) enhancementsByContentId[reward.contentId] = [...existing, reward.enhancementId];
    }
  }
  return { ...state, unlockedContentIds, enhancementsByContentId: Object.freeze(enhancementsByContentId) };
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
    const key = reward.type === 'unlock-content' ? `${reward.type}:${reward.contentId}` : `${reward.type}:${reward.contentId}:${reward.enhancementId}`;
    if (reward.contentId.trim() === '' || keys.has(key) || (reward.type === 'enhance-content' && reward.enhancementId.trim() === '')) throw new Error(`Invalid research reward '${definition.id}'.`);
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
