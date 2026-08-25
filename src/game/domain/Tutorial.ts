import type { GameState } from './GameState';
import { executeGameTimeCommand } from './GameTime';
import type { FacilityCatalog } from './Facilities';
import type { ResearchCatalog } from './Research';
import { isResearcherRank, type ResearcherRank, type WorkforceCatalog } from './Workforce';

export interface TutorialDefinition {
  readonly startDelayMilliseconds: number;
  readonly basicResearchId: string;
  readonly nextResearchId: string;
  readonly starterModelPlacements: readonly {
    readonly slotId: string;
    readonly blockId: string;
  }[];
  readonly serverDefinitionId: string;
  readonly starterRackDefinitionId: string;
  readonly researchSeatDefinitionId: string;
  readonly researcherRank: ResearcherRank;
}

export interface TutorialProgressionCatalogs {
  readonly researchCatalog: ResearchCatalog;
  readonly facilityCatalog: FacilityCatalog;
  readonly workforceCatalog: WorkforceCatalog;
}

export type TutorialStep =
  | 'start-basic-research'
  | 'resume-basic-research'
  | 'wait-basic-research'
  | 'place-starter-model'
  | 'apply-starter-model'
  | 'resume-customer-growth'
  | 'wait-server-pressure'
  | 'explain-server-shortage'
  | 'purchase-server'
  | 'install-server'
  | 'resume-next-research-funds'
  | 'wait-next-research-funds'
  | 'start-next-research'
  | 'explain-researcher-need'
  | 'resume-research-team-funds'
  | 'wait-research-team-funds'
  | 'start-research-seat-placement'
  | 'place-research-seat'
  | 'hire-researcher'
  | 'open-office-overview'
  | 'finish-office-explanation';

export function isTutorialPassiveWaitStep(step: TutorialStep): boolean {
  return step === 'wait-basic-research'
    || step === 'wait-server-pressure'
    || step === 'wait-next-research-funds'
    || step === 'wait-research-team-funds';
}

export type TutorialState =
  | { readonly status: 'pending' }
  | { readonly status: 'active'; readonly step: TutorialStep; readonly resumeOnExit: boolean }
  | { readonly status: 'skipped' | 'completed' | 'not-shown' };

export interface TutorialCommand {
  readonly type: string;
  readonly [key: string]: unknown;
}

export function createTutorialDefinition(input: TutorialDefinition): TutorialDefinition {
  if (!Number.isFinite(input.startDelayMilliseconds) || input.startDelayMilliseconds < 0) {
    throw new Error('Invalid tutorial start delay.');
  }
  if (input.basicResearchId.trim() === ''
    || input.nextResearchId.trim() === ''
    || input.serverDefinitionId.trim() === ''
    || input.starterRackDefinitionId.trim() === ''
    || input.researchSeatDefinitionId.trim() === '') {
    throw new Error('Invalid tutorial content identifier.');
  }
  const slotIds = new Set<string>();
  for (const placement of input.starterModelPlacements) {
    if (placement.slotId.trim() === '' || placement.blockId.trim() === '') {
      throw new Error('Invalid tutorial model placement.');
    }
    if (slotIds.has(placement.slotId)) throw new Error(`Duplicate tutorial model slot '${placement.slotId}'.`);
    slotIds.add(placement.slotId);
  }
  if (input.starterModelPlacements.length === 0) throw new Error('Tutorial model placements are required.');
  if (!isResearcherRank(input.researcherRank)) {
    throw new Error('Invalid tutorial researcher rank.');
  }
  return Object.freeze({
    ...input,
    starterModelPlacements: Object.freeze(input.starterModelPlacements.map((placement) => Object.freeze({ ...placement }))),
  });
}

export function beginTutorial(
  state: GameState,
  definition: TutorialDefinition,
  catalogs?: TutorialProgressionCatalogs,
): GameState {
  if (state.tutorial.status !== 'pending') return state;
  const resumeOnExit = state.time.speed !== 0;
  const paused = pause(state);
  return reconcileTutorialState({
    ...paused,
    tutorial: { status: 'active', step: 'start-basic-research', resumeOnExit },
  }, definition, catalogs);
}

export function skipTutorial(state: GameState): GameState {
  if (state.tutorial.status !== 'pending' && state.tutorial.status !== 'active') return state;
  const shouldResume = state.tutorial.status === 'active' && state.tutorial.resumeOnExit;
  return {
    ...state,
    tutorial: { status: 'skipped' },
    time: shouldResume && state.time.speed === 0
      ? executeGameTimeCommand(state.time, { type: 'time/toggle-pause' })
      : state.time,
  };
}

export function completeTutorial(state: GameState): GameState {
  if (state.tutorial.status !== 'active' || state.tutorial.step !== 'finish-office-explanation') return state;
  return {
    ...state,
    tutorial: { status: 'completed' },
    time: state.tutorial.resumeOnExit && state.time.speed === 0
      ? executeGameTimeCommand(state.time, { type: 'time/toggle-pause' })
      : state.time,
  };
}

export function canDispatchDuringTutorial(
  state: GameState,
  command: TutorialCommand,
  definition: TutorialDefinition,
): boolean {
  if (state.tutorial.status !== 'active') return true;
  if (command.type === 'simulation/advance-real-time' || command.type === 'tutorial/skip') return true;
  const step = state.tutorial.step;
  if (isTutorialPassiveWaitStep(step)) return true;
  if (step === 'start-basic-research') {
    return command.type === 'research/start' && command.researchId === definition.basicResearchId;
  }
  if (step === 'resume-basic-research' || step === 'resume-customer-growth') {
    return isTimeCommand(command);
  }
  if (step === 'resume-next-research-funds' || step === 'resume-research-team-funds') {
    return isTimeCommand(command);
  }
  if (step === 'place-starter-model') {
    const next = getNextMissingModelPlacement(state, definition);
    return command.type === 'model/place-block'
      && next !== null
      && command.slotId === next?.slotId
      && command.blockId === next.blockId;
  }
  if (step === 'apply-starter-model') return command.type === 'model/apply';
  if (step === 'explain-server-shortage') {
    return command.type === 'tutorial/acknowledge-server-shortage';
  }
  if (step === 'purchase-server') {
    if (command.definitionId !== definition.serverDefinitionId) return false;
    if (command.type === 'facility/purchase-item') return true;
    return command.type === 'server/purchase-and-install'
      && state.facilities.facilities.some((facility) => facility.placedItems.some((item) => (
        item.itemId === command.rackItemId && item.definitionId === definition.starterRackDefinitionId
      )));
  }
  if (step === 'install-server') {
    const serverItem = state.facilities.inventory.find((item) => item.id === command.serverItemId);
    return command.type === 'server/install'
      && serverItem?.definitionId === definition.serverDefinitionId
      && state.facilities.facilities.some((facility) => facility.placedItems.some((item) => (
        item.itemId === command.rackItemId && item.definitionId === definition.starterRackDefinitionId
      )));
  }
  if (step === 'start-next-research') {
    return command.type === 'research/start' && command.researchId === definition.nextResearchId;
  }
  if (step === 'explain-researcher-need') {
    return command.type === 'tutorial/acknowledge-researcher-need';
  }
  if (step === 'start-research-seat-placement') return command.type === 'tutorial/start-research-seat-placement';
  if (step === 'place-research-seat') {
    return command.type === 'facility/purchase-and-place-item'
      && command.definitionId === definition.researchSeatDefinitionId;
  }
  if (step === 'hire-researcher') {
    return command.type === 'workforce/hire-at-seat'
      && isPlacedResearchSeat(state, command.seatItemId, definition)
      && state.workforce.recruitment.candidates.some((candidate) => (
        candidate.id === command.candidateId && candidate.rank === definition.researcherRank
      ));
  }
  if (step === 'open-office-overview') return command.type === 'tutorial/open-office-overview';
  return command.type === 'tutorial/finish';
}

export function advanceTutorialAfterAcceptedCommand(
  previousState: GameState,
  nextState: GameState,
  command: TutorialCommand,
  definition: TutorialDefinition,
  catalogs?: TutorialProgressionCatalogs,
): GameState {
  if (previousState.tutorial.status !== 'active') return nextState;
  if (nextState.tutorial.status !== 'active') return nextState;
  const tutorial = previousState.tutorial;
  let state: GameState = { ...nextState, tutorial };

  switch (tutorial.step) {
    case 'start-basic-research':
      if (nextState.research.activeResearch?.researchId === definition.basicResearchId) {
        state = withStep(state, 'resume-basic-research', true);
      }
      break;
    case 'resume-basic-research':
      if (nextState.time.speed !== 0) state = withStep(state, 'wait-basic-research', false);
      break;
    case 'wait-basic-research':
      if (nextState.research.completedResearchIds.includes(definition.basicResearchId)) {
        state = withStep(state, 'place-starter-model', false);
      }
      break;
    case 'place-starter-model':
      if (getNextMissingModelPlacement(nextState, definition) === null) {
        state = withStep(state, 'apply-starter-model', true);
      }
      break;
    case 'apply-starter-model':
      if (nextState.modelGraph.service !== null) state = withStep(state, 'resume-customer-growth', true);
      break;
    case 'resume-customer-growth':
      if (nextState.time.speed !== 0) state = withStep(state, 'wait-server-pressure', false);
      break;
    case 'wait-server-pressure':
      if (hasInstalledTutorialServer(nextState, definition)) {
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition, requireProgressionCatalogs(catalogs)), true);
      } else if (hasUnprocessedCustomerDemand(nextState)) {
        state = withStep(state, 'explain-server-shortage', true);
      }
      break;
    case 'explain-server-shortage':
      if (command.type === 'tutorial/acknowledge-server-shortage') {
        if (hasInstalledTutorialServer(nextState, definition)) {
          state = withStep(state, getNextStepAfterInstalledServer(nextState, definition, requireProgressionCatalogs(catalogs)), true);
        } else {
          state = withStep(
            state,
            hasTutorialServerInInventory(nextState, definition) ? 'install-server' : 'purchase-server',
            true,
          );
        }
      }
      break;
    case 'purchase-server':
      if (hasInstalledTutorialServer(nextState, definition)) {
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition, requireProgressionCatalogs(catalogs)), true);
      } else if (hasTutorialServerInInventory(nextState, definition)) {
        state = withStep(state, 'install-server', true);
      }
      break;
    case 'install-server':
      if (hasInstalledTutorialServer(nextState, definition)) {
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition, requireProgressionCatalogs(catalogs)), true);
      }
      break;
    case 'resume-next-research-funds':
      if (nextState.time.speed !== 0) state = withStep(state, 'wait-next-research-funds', false);
      break;
    case 'wait-next-research-funds':
      if (hasStartedNextResearch(nextState, definition)) {
        state = withStep(state, getNextStepAfterStartedNextResearch(nextState, definition), true);
      } else if (canStartNextResearch(nextState, definition, requireProgressionCatalogs(catalogs))) {
        state = withStep(state, 'start-next-research', true);
      }
      break;
    case 'start-next-research':
      if (hasStartedNextResearch(nextState, definition)) {
        state = withStep(state, getNextStepAfterStartedNextResearch(nextState, definition), true);
      }
      break;
    case 'explain-researcher-need':
      if (command.type === 'tutorial/acknowledge-researcher-need') {
        state = withStep(
          state,
          getNextStepAfterResearcherExplanation(nextState, definition, requireProgressionCatalogs(catalogs)),
          true,
        );
      }
      break;
    case 'resume-research-team-funds':
      if (nextState.time.speed !== 0) state = withStep(state, 'wait-research-team-funds', false);
      break;
    case 'wait-research-team-funds':
      if (hasResearchTeamFunds(nextState, definition, requireProgressionCatalogs(catalogs))) {
        state = withStep(state, getNextStepAfterResearchTeamFunds(nextState, definition), true);
      }
      break;
    case 'start-research-seat-placement':
      if (command.type === 'tutorial/start-research-seat-placement') state = withStep(state, 'place-research-seat', true);
      break;
    case 'place-research-seat':
      if (hasPlacedResearchSeat(nextState, definition)) {
        state = withStep(state, getNextStepAfterResearchSeat(nextState, definition), true);
      }
      break;
    case 'hire-researcher':
      if (hasAssignedTutorialResearcher(nextState, definition)) state = withStep(state, 'open-office-overview', true);
      break;
    case 'open-office-overview':
      if (command.type === 'tutorial/open-office-overview') state = withStep(state, 'finish-office-explanation', true);
      break;
    case 'finish-office-explanation':
      break;
  }
  return state;
}

function reconcileTutorialState(
  state: GameState,
  definition: TutorialDefinition,
  catalogs?: TutorialProgressionCatalogs,
): GameState {
  if (state.research.completedResearchIds.includes(definition.basicResearchId)) {
    if (state.modelGraph.service !== null) {
      if (hasInstalledTutorialServer(state, definition)) {
        return withStep(
          state,
          catalogs === undefined
            ? getNextStepAfterInstalledServerWithoutFundingReconciliation(state, definition)
            : getNextStepAfterInstalledServer(state, definition, catalogs),
          true,
        );
      }
      if (hasUnprocessedCustomerDemand(state)) return withStep(state, 'explain-server-shortage', true);
      return withStep(state, 'resume-customer-growth', true);
    }
    if (getNextMissingModelPlacement(state, definition) === null) return withStep(state, 'apply-starter-model', true);
    return withStep(state, 'place-starter-model', true);
  }
  if (state.research.activeResearch?.researchId === definition.basicResearchId) return withStep(state, 'resume-basic-research', true);
  return state;
}

function withStep(state: GameState, step: TutorialStep, shouldPause: boolean): GameState {
  if (state.tutorial.status !== 'active') return state;
  return {
    ...state,
    tutorial: { ...state.tutorial, step },
    time: shouldPause ? executeGameTimeCommand(state.time, { type: 'time/pause' }) : state.time,
  };
}

function pause(state: GameState): GameState {
  return { ...state, time: executeGameTimeCommand(state.time, { type: 'time/pause' }) };
}

function isTimeCommand(command: TutorialCommand): boolean {
  return command.type === 'time/pause' || command.type === 'time/toggle-pause' || command.type === 'time/set-speed';
}

export function getNextMissingModelPlacement(
  state: GameState,
  definition: TutorialDefinition,
): TutorialDefinition['starterModelPlacements'][number] | null {
  return definition.starterModelPlacements.find((placement) => !state.modelGraph.editing.installations.some((installed) => (
    installed.slotId === placement.slotId && installed.blockId === placement.blockId
  ))) ?? null;
}

function hasUnprocessedCustomerDemand(state: GameState): boolean {
  return state.customers.lastUnprocessedRequestsPerDay > 0;
}

function hasTutorialServerInInventory(state: GameState, definition: TutorialDefinition): boolean {
  return state.facilities.inventory.some((item) => item.definitionId === definition.serverDefinitionId);
}

function hasInstalledTutorialServer(state: GameState, definition: TutorialDefinition): boolean {
  return state.servers.installedServers.some((item) => item.definitionId === definition.serverDefinitionId);
}

function isPlacedResearchSeat(state: GameState, itemId: unknown, definition: TutorialDefinition): boolean {
  return typeof itemId === 'string' && state.facilities.facilities.some((facility) => facility.placedItems.some((item) => (
    item.itemId === itemId && item.definitionId === definition.researchSeatDefinitionId
  )));
}

function hasPlacedResearchSeat(state: GameState, definition: TutorialDefinition): boolean {
  return state.facilities.facilities.some((facility) => facility.placedItems.some((item) => (
    item.definitionId === definition.researchSeatDefinitionId
  )));
}

function hasAssignedTutorialResearcher(state: GameState, definition: TutorialDefinition): boolean {
  return state.workforce.researchers.some((researcher) => (
    researcher.rank === definition.researcherRank
    && researcher.assignment !== null
    && isPlacedResearchSeat(state, researcher.assignment.seatItemId, definition)
  ));
}

function getNextStepAfterInstalledServer(
  state: GameState,
  definition: TutorialDefinition,
  catalogs: TutorialProgressionCatalogs,
): TutorialStep {
  if (hasStartedNextResearch(state, definition)) return getNextStepAfterStartedNextResearch(state, definition);
  return canStartNextResearch(state, definition, catalogs)
    ? 'start-next-research'
    : 'resume-next-research-funds';
}

function getNextStepAfterInstalledServerWithoutFundingReconciliation(
  state: GameState,
  definition: TutorialDefinition,
): TutorialStep {
  if (hasStartedNextResearch(state, definition)) return getNextStepAfterStartedNextResearch(state, definition);
  return 'resume-next-research-funds';
}

function getNextStepAfterStartedNextResearch(state: GameState, definition: TutorialDefinition): TutorialStep {
  return hasAssignedTutorialResearcher(state, definition) ? 'open-office-overview' : 'explain-researcher-need';
}

function getNextStepAfterResearcherExplanation(
  state: GameState,
  definition: TutorialDefinition,
  catalogs: TutorialProgressionCatalogs,
): TutorialStep {
  if (!hasResearchTeamFunds(state, definition, catalogs)) return 'resume-research-team-funds';
  return getNextStepAfterResearchTeamFunds(state, definition);
}

function getNextStepAfterResearchTeamFunds(state: GameState, definition: TutorialDefinition): TutorialStep {
  if (hasAssignedTutorialResearcher(state, definition)) return 'open-office-overview';
  return hasPlacedResearchSeat(state, definition) ? 'hire-researcher' : 'start-research-seat-placement';
}

function getNextStepAfterResearchSeat(state: GameState, definition: TutorialDefinition): TutorialStep {
  if (hasAssignedTutorialResearcher(state, definition)) return 'open-office-overview';
  return 'hire-researcher';
}

function hasStartedNextResearch(state: GameState, definition: TutorialDefinition): boolean {
  return state.research.activeResearch?.researchId === definition.nextResearchId
    || state.research.completedResearchIds.includes(definition.nextResearchId);
}

function hasNextResearchFunds(
  state: GameState,
  definition: TutorialDefinition,
  catalogs: TutorialProgressionCatalogs,
): boolean {
  const research = catalogs.researchCatalog.definitionsById[definition.nextResearchId];
  if (research === undefined) throw new Error(`Unknown tutorial next research '${definition.nextResearchId}'.`);
  return state.cash.current >= requireCost(catalogs.researchCatalog.costs, research.costContentId);
}

function canStartNextResearch(
  state: GameState,
  definition: TutorialDefinition,
  catalogs: TutorialProgressionCatalogs,
): boolean {
  return state.research.activeResearch === null && hasNextResearchFunds(state, definition, catalogs);
}

function hasResearchTeamFunds(
  state: GameState,
  definition: TutorialDefinition,
  catalogs: TutorialProgressionCatalogs,
): boolean {
  if (hasAssignedTutorialResearcher(state, definition)) return true;
  const rank = catalogs.workforceCatalog.ranksByRank[definition.researcherRank];
  if (rank === undefined) throw new Error(`Unknown tutorial researcher rank '${definition.researcherRank}'.`);
  let requiredCash = requireCost(catalogs.workforceCatalog.costs, rank.hiringCostContentId);
  if (!hasPlacedResearchSeat(state, definition)) {
    const seat = catalogs.facilityCatalog.inventoryItemsById[definition.researchSeatDefinitionId];
    if (seat?.purchaseCostContentId === undefined) {
      throw new Error(`Tutorial research seat '${definition.researchSeatDefinitionId}' is not purchasable.`);
    }
    requiredCash += requireCost(catalogs.facilityCatalog.costs, seat.purchaseCostContentId);
  }
  return state.cash.current >= requiredCash;
}

function requireCost(catalog: { readonly amountsByContentId: Readonly<Record<string, number>> }, contentId: string): number {
  const amount = catalog.amountsByContentId[contentId];
  if (amount === undefined) throw new Error(`Missing tutorial cost '${contentId}'.`);
  return amount;
}

function requireProgressionCatalogs(
  catalogs: TutorialProgressionCatalogs | undefined,
): TutorialProgressionCatalogs {
  if (catalogs === undefined) throw new Error('Tutorial progression catalogs are required after server installation.');
  return catalogs;
}
