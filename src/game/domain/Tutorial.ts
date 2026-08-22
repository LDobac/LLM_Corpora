import type { GameContent } from '../content/GameContent';
import { getCompanyContractReservation } from './CompanyContracts';
import { getGeneralCustomerServerDemandPerDay } from './CustomerOperations';
import type { GameState } from './GameState';
import { executeGameTimeCommand, getCurrentGameDateTime } from './GameTime';
import { getCurrentDemandMultiplier } from './DemandEvents';
import { getServiceModelPerformance } from './ModelGraph';
import { getCompanyServerCapacityPerDay } from './ServerOperations';
import type { ResearcherRank } from './Workforce';

export interface TutorialDefinition {
  readonly startDelayMilliseconds: number;
  readonly serverPressureThresholdRatio: number;
  readonly basicResearchId: string;
  readonly starterModelPlacements: readonly {
    readonly slotId: string;
    readonly blockId: string;
  }[];
  readonly serverDefinitionId: string;
  readonly starterRackDefinitionId: string;
  readonly researchSeatDefinitionId: string;
  readonly researcherRank: ResearcherRank;
}

export type TutorialStep =
  | 'start-basic-research'
  | 'resume-basic-research'
  | 'wait-basic-research'
  | 'place-starter-model'
  | 'apply-starter-model'
  | 'resume-customer-growth'
  | 'wait-server-pressure'
  | 'purchase-server'
  | 'install-server'
  | 'start-research-seat-placement'
  | 'place-research-seat'
  | 'hire-researcher'
  | 'assign-researcher'
  | 'open-office-overview'
  | 'finish-office-explanation';

export function isTutorialPassiveWaitStep(step: TutorialStep): boolean {
  return step === 'wait-basic-research' || step === 'wait-server-pressure';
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
  if (!Number.isFinite(input.serverPressureThresholdRatio)
    || input.serverPressureThresholdRatio <= 0
    || input.serverPressureThresholdRatio > 1) {
    throw new Error('Invalid tutorial server pressure threshold.');
  }
  if (input.basicResearchId.trim() === ''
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
  if (!Number.isInteger(input.researcherRank) || input.researcherRank < 1 || input.researcherRank > 5) {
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
  content: GameContent,
): GameState {
  if (state.tutorial.status !== 'pending') return state;
  const resumeOnExit = state.time.speed !== 0;
  const paused = pause(state);
  return reconcileTutorialState({
    ...paused,
    tutorial: { status: 'active', step: 'start-basic-research', resumeOnExit },
  }, definition, content);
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
  if (step === 'place-starter-model') {
    const next = getNextMissingModelPlacement(state, definition);
    return command.type === 'model/place-block'
      && next !== null
      && command.slotId === next?.slotId
      && command.blockId === next.blockId;
  }
  if (step === 'apply-starter-model') return command.type === 'model/apply';
  if (step === 'purchase-server') {
    return command.type === 'facility/purchase-item' && command.definitionId === definition.serverDefinitionId;
  }
  if (step === 'install-server') {
    const serverItem = state.facilities.inventory.find((item) => item.id === command.serverItemId);
    return command.type === 'server/install'
      && serverItem?.definitionId === definition.serverDefinitionId
      && state.facilities.facilities.some((facility) => facility.placedItems.some((item) => (
        item.itemId === command.rackItemId && item.definitionId === definition.starterRackDefinitionId
      )));
  }
  if (step === 'start-research-seat-placement') return command.type === 'tutorial/start-research-seat-placement';
  if (step === 'place-research-seat') {
    return command.type === 'facility/purchase-and-place-item'
      && command.definitionId === definition.researchSeatDefinitionId;
  }
  if (step === 'hire-researcher') {
    return command.type === 'workforce/hire'
      && state.workforce.recruitment.candidates.some((candidate) => (
        candidate.id === command.candidateId && candidate.rank === definition.researcherRank
      ));
  }
  if (step === 'assign-researcher') {
    const researcher = state.workforce.researchers.find((item) => item.id === command.researcherId);
    return command.type === 'workforce/assign-seat'
      && researcher?.rank === definition.researcherRank
      && isPlacedResearchSeat(state, command.seatItemId, definition);
  }
  if (step === 'open-office-overview') return command.type === 'tutorial/open-office-overview';
  return command.type === 'tutorial/finish';
}

export function advanceTutorialAfterAcceptedCommand(
  previousState: GameState,
  nextState: GameState,
  command: TutorialCommand,
  definition: TutorialDefinition,
  content: GameContent,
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
        state = withStep(state, 'place-starter-model', true);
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
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition), true);
      } else if (hasTutorialServerInInventory(nextState, definition)) {
        state = withStep(state, 'install-server', true);
      } else if (hasReachedServerPressure(nextState, definition, content)) {
        state = withStep(state, 'purchase-server', true);
      }
      break;
    case 'purchase-server':
      if (hasInstalledTutorialServer(nextState, definition)) {
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition), true);
      } else if (hasTutorialServerInInventory(nextState, definition)) {
        state = withStep(state, 'install-server', true);
      }
      break;
    case 'install-server':
      if (hasInstalledTutorialServer(nextState, definition)) {
        state = withStep(state, getNextStepAfterInstalledServer(nextState, definition), true);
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
      if (hasHiredTutorialResearcher(nextState, definition)) {
        state = withStep(state, getNextStepAfterResearchSeat(nextState, definition), true);
      }
      break;
    case 'assign-researcher':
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

function reconcileTutorialState(state: GameState, definition: TutorialDefinition, content: GameContent): GameState {
  if (state.research.completedResearchIds.includes(definition.basicResearchId)) {
    if (state.modelGraph.service !== null) {
      if (hasReachedServerPressure(state, definition, content)) return withStep(state, 'purchase-server', true);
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

export function hasReachedServerPressure(
  state: GameState,
  definition: TutorialDefinition,
  content: GameContent,
): boolean {
  const serviceModel = getServiceModelPerformance(state.modelGraph, content.modelBlockCatalog);
  const dateTime = getCurrentGameDateTime(state.time);
  const demand = getGeneralCustomerServerDemandPerDay(
    state.customers,
    content.customerCatalog,
    content.modelOperationsCatalog,
    serviceModel,
    getCurrentDemandMultiplier(state.demandEvents, content.demandEventCatalog, dateTime.hour),
  );
  const capacity = getCompanyServerCapacityPerDay(state.servers, content.serverCatalog, state.research.permanentBonuses);
  const reserved = getCompanyContractReservation(state.companyContracts, content.companyContractCatalog).serverCapacityPerDay;
  const available = Math.max(0, capacity - reserved);
  return available > 0 && demand / available >= definition.serverPressureThresholdRatio;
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

function hasHiredTutorialResearcher(state: GameState, definition: TutorialDefinition): boolean {
  return state.workforce.researchers.some((researcher) => researcher.rank === definition.researcherRank);
}

function hasAssignedTutorialResearcher(state: GameState, definition: TutorialDefinition): boolean {
  return state.workforce.researchers.some((researcher) => (
    researcher.rank === definition.researcherRank
    && researcher.assignment !== null
    && isPlacedResearchSeat(state, researcher.assignment.seatItemId, definition)
  ));
}

function getNextStepAfterInstalledServer(state: GameState, definition: TutorialDefinition): TutorialStep {
  return hasPlacedResearchSeat(state, definition)
    ? getNextStepAfterResearchSeat(state, definition)
    : 'start-research-seat-placement';
}

function getNextStepAfterResearchSeat(state: GameState, definition: TutorialDefinition): TutorialStep {
  if (hasAssignedTutorialResearcher(state, definition)) return 'open-office-overview';
  if (hasHiredTutorialResearcher(state, definition)) return 'assign-researcher';
  return 'hire-researcher';
}
