import { describe, expect, it } from 'vitest';
import { INITIAL_GAME_CONTENT, INITIAL_TUTORIAL_DEFINITION } from '../content/InitialGameContent';
import { createCashState } from './Cash';
import { createInitialGameState, type GameState } from './GameState';
import {
  advanceTutorialAfterAcceptedCommand,
  beginTutorial,
  canDispatchDuringTutorial,
  createTutorialDefinition,
  isTutorialPassiveWaitStep,
  skipTutorial,
} from './Tutorial';

describe('tutorial progression', () => {
  it('starts only a pending tutorial and pauses the running game while preserving its resume intent', () => {
    const initial = createInitialGameState();

    const started = beginTutorial(initial, INITIAL_TUTORIAL_DEFINITION);

    expect(started.tutorial).toEqual({
      status: 'active',
      step: 'start-basic-research',
      resumeOnExit: true,
    });
    expect(started.time).toMatchObject({ speed: 0, lastRunningSpeed: 1 });
    expect(beginTutorial(started, INITIAL_TUTORIAL_DEFINITION)).toBe(started);
  });

  it('allows only the intended command for the active step plus simulation and skipping', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION);

    expect(canDispatchDuringTutorial(started, { type: 'research/start', researchId: 'tutorial-basic' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(started, { type: 'research/start', researchId: 'data-foundations' }, INITIAL_TUTORIAL_DEFINITION)).toBe(false);
    expect(canDispatchDuringTutorial(started, { type: 'facility/contract' }, INITIAL_TUTORIAL_DEFINITION)).toBe(false);
    expect(canDispatchDuringTutorial(started, { type: 'simulation/advance-real-time' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(started, { type: 'tutorial/skip' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
  });

  it('allows normal gameplay commands while a tutorial condition is passively waiting', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION);
    const researchWait = {
      ...started,
      tutorial: { status: 'active', step: 'wait-basic-research', resumeOnExit: true } as const,
    };
    const serverWait = {
      ...started,
      tutorial: { status: 'active', step: 'wait-server-pressure', resumeOnExit: true } as const,
    };

    expect(isTutorialPassiveWaitStep('wait-basic-research')).toBe(true);
    expect(isTutorialPassiveWaitStep('wait-server-pressure')).toBe(true);
    expect(isTutorialPassiveWaitStep('wait-next-research-funds')).toBe(true);
    expect(isTutorialPassiveWaitStep('wait-research-team-funds')).toBe(true);
    expect(isTutorialPassiveWaitStep('resume-basic-research')).toBe(false);
    expect(canDispatchDuringTutorial(researchWait, { type: 'workforce/reroll' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(serverWait, { type: 'campaign/start', campaignId: 'local-launch' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
  });

  it('restores the last running speed when the tutorial is skipped', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION);

    const skipped = skipTutorial(started);

    expect(skipped.tutorial).toEqual({ status: 'skipped' });
    expect(skipped.time.speed).toBe(1);
  });

  it('moves from a successful basic research start to the explicit time-resume step', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION);
    const nextState = {
      ...started,
      research: {
        ...started.research,
        activeResearch: { researchId: 'tutorial-basic', progress: 0 },
      },
    };

    const advanced = advanceTutorialAfterAcceptedCommand(
      started,
      nextState,
      { type: 'research/start', researchId: 'tutorial-basic', confirmed: true },
      INITIAL_TUTORIAL_DEFINITION,
    );

    expect(advanced.tutorial).toMatchObject({ status: 'active', step: 'resume-basic-research' });
    expect(advanced.time.speed).toBe(0);
  });

  it('keeps time running when the basic research completion opens the starter-block unlock flow', () => {
    const initial = createInitialGameState();
    const waiting = {
      ...initial,
      tutorial: { status: 'active', step: 'wait-basic-research', resumeOnExit: true } as const,
      research: {
        ...initial.research,
        activeResearch: { researchId: INITIAL_TUTORIAL_DEFINITION.basicResearchId, progress: 23 },
      },
    };
    const completed = {
      ...waiting,
      research: {
        ...waiting.research,
        activeResearch: null,
        completedResearchIds: [INITIAL_TUTORIAL_DEFINITION.basicResearchId],
      },
    };

    const advanced = advanceTutorialAfterAcceptedCommand(
      waiting,
      completed,
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
    );

    expect(advanced.tutorial).toMatchObject({ status: 'active', step: 'place-starter-model' });
    expect(advanced.time.speed).toBe(1);
  });

  it('waits until requests are actually unprocessed, then pauses to explain the shortage', () => {
    const fullyProcessed = createServerPressureTutorialState(0);
    const withUnprocessedRequests = createServerPressureTutorialState(0.01);
    const simulationCommand = { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 } as const;

    const afterFullyProcessed = advanceTutorialAfterAcceptedCommand(
      fullyProcessed,
      fullyProcessed,
      simulationCommand,
      INITIAL_TUTORIAL_DEFINITION,
    );
    const afterUnprocessedRequests = advanceTutorialAfterAcceptedCommand(
      withUnprocessedRequests,
      withUnprocessedRequests,
      simulationCommand,
      INITIAL_TUTORIAL_DEFINITION,
    );

    expect(afterFullyProcessed).toMatchObject({
      time: { speed: 1 },
      tutorial: { status: 'active', step: 'wait-server-pressure' },
    });
    expect(afterUnprocessedRequests).toMatchObject({
      time: { speed: 0 },
      tutorial: { status: 'active', step: 'explain-server-shortage' },
    });
  });

  it('does not prompt an unexplained install when the tutorial server was purchased early', () => {
    const purchasedEarly = withTutorialServerInInventory(createServerPressureTutorialState(0));
    const shortageAfterPurchase = withTutorialServerInInventory(createServerPressureTutorialState(0.01));
    const simulationCommand = { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 } as const;

    expect(advanceTutorialAfterAcceptedCommand(
      purchasedEarly,
      purchasedEarly,
      simulationCommand,
      INITIAL_TUTORIAL_DEFINITION,
    )).toMatchObject({
      time: { speed: 1 },
      tutorial: { status: 'active', step: 'wait-server-pressure' },
    });

    const explaining = advanceTutorialAfterAcceptedCommand(
      shortageAfterPurchase,
      shortageAfterPurchase,
      simulationCommand,
      INITIAL_TUTORIAL_DEFINITION,
    );
    expect(explaining).toMatchObject({
      time: { speed: 0 },
      tutorial: { status: 'active', step: 'explain-server-shortage' },
    });
    expect(advanceTutorialAfterAcceptedCommand(
      explaining,
      explaining,
      { type: 'tutorial/acknowledge-server-shortage' },
      INITIAL_TUTORIAL_DEFINITION,
    ).tutorial).toMatchObject({ status: 'active', step: 'install-server' });
  });

  it('advances the shortage explanation only through its named acknowledgement command', () => {
    const explaining = {
      ...createServerPressureTutorialState(0.01),
      tutorial: {
        status: 'active',
        step: 'explain-server-shortage',
        resumeOnExit: true,
      },
    } as unknown as GameState;
    const unrelatedCommand = { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 } as const;
    const acknowledgeCommand = { type: 'tutorial/acknowledge-server-shortage' } as const;

    expect(canDispatchDuringTutorial(explaining, acknowledgeCommand, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(
      explaining,
      { type: 'facility/purchase-item', definitionId: INITIAL_TUTORIAL_DEFINITION.serverDefinitionId },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(false);
    expect(advanceTutorialAfterAcceptedCommand(
      explaining,
      explaining,
      unrelatedCommand,
      INITIAL_TUTORIAL_DEFINITION,
    ).tutorial).toMatchObject({ step: 'explain-server-shortage' });
    expect(advanceTutorialAfterAcceptedCommand(
      explaining,
      explaining,
      acknowledgeCommand,
      INITIAL_TUTORIAL_DEFINITION,
    )).toMatchObject({
      time: { speed: 0 },
      tutorial: { status: 'active', step: 'purchase-server' },
    });
  });

  it('waits for an affordable next research after installing the server instead of immediately selling a research seat', () => {
    const installed = createPostServerTutorialState(100, 'install-server');
    const afterInstall = advanceTutorialAfterAcceptedCommand(
      installed,
      installed,
      { type: 'server/install' },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );

    expect(afterInstall).toMatchObject({
      cash: { current: 100 },
      time: { speed: 0 },
      tutorial: { status: 'active', step: 'resume-next-research-funds' },
    });
    expect(canDispatchDuringTutorial(
      afterInstall,
      { type: 'tutorial/start-research-seat-placement' },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(false);

    const running = advanceTutorialAfterAcceptedCommand(
      afterInstall,
      { ...afterInstall, time: { ...afterInstall.time, speed: 1 } },
      { type: 'time/set-speed', speed: 1 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(running.tutorial).toMatchObject({ step: 'wait-next-research-funds' });

    const stillShort = advanceTutorialAfterAcceptedCommand(
      running,
      { ...running, cash: createCashState(599) },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(stillShort).toMatchObject({
      time: { speed: 1 },
      tutorial: { step: 'wait-next-research-funds' },
    });

    const funded = advanceTutorialAfterAcceptedCommand(
      stillShort,
      { ...stillShort, cash: createCashState(600) },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(funded).toMatchObject({
      time: { speed: 0 },
      tutorial: { step: 'start-next-research' },
    });
  });

  it('starts the configured post-basic research before explaining why a researcher and seat are needed', () => {
    const ready = createPostServerTutorialState(600, 'start-next-research');

    expect(canDispatchDuringTutorial(
      ready,
      { type: 'research/start', researchId: INITIAL_TUTORIAL_DEFINITION.nextResearchId },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(true);
    expect(canDispatchDuringTutorial(
      ready,
      { type: 'research/start', researchId: INITIAL_TUTORIAL_DEFINITION.basicResearchId },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(false);

    const researchStarted = {
      ...ready,
      cash: createCashState(0),
      research: {
        ...ready.research,
        activeResearch: { researchId: INITIAL_TUTORIAL_DEFINITION.nextResearchId, progress: 0 },
      },
    };
    const explaining = advanceTutorialAfterAcceptedCommand(
      ready,
      researchStarted,
      { type: 'research/start', researchId: INITIAL_TUTORIAL_DEFINITION.nextResearchId, confirmed: true },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );

    expect(explaining).toMatchObject({
      time: { speed: 0 },
      tutorial: { step: 'explain-researcher-need' },
    });
    expect(canDispatchDuringTutorial(
      explaining,
      { type: 'tutorial/acknowledge-researcher-need' },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(true);
    expect(canDispatchDuringTutorial(
      explaining,
      { type: 'tutorial/start-research-seat-placement' },
      INITIAL_TUTORIAL_DEFINITION,
    )).toBe(false);
  });

  it('keeps waiting while another research is active instead of pausing into an impossible start step', () => {
    const waiting = createPostServerTutorialState(600, 'wait-next-research-funds');
    const busy = {
      ...waiting,
      research: {
        ...waiting.research,
        activeResearch: { researchId: 'other-post-basic-research', progress: 1 },
      },
    };

    const stillWaiting = advanceTutorialAfterAcceptedCommand(
      waiting,
      busy,
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(stillWaiting).toMatchObject({
      time: { speed: 1 },
      tutorial: { step: 'wait-next-research-funds' },
    });

    const available = advanceTutorialAfterAcceptedCommand(
      stillWaiting,
      { ...stillWaiting, research: { ...stillWaiting.research, activeResearch: null } },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(available).toMatchObject({
      time: { speed: 0 },
      tutorial: { step: 'start-next-research' },
    });
  });

  it('waits for the data-defined seat and rank-one hiring costs before guiding either remaining purchase', () => {
    const explaining = createPostServerTutorialState(0, 'explain-researcher-need');
    const resumeFunding = advanceTutorialAfterAcceptedCommand(
      explaining,
      explaining,
      { type: 'tutorial/acknowledge-researcher-need' },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(resumeFunding.tutorial).toMatchObject({ step: 'resume-research-team-funds' });

    const waiting = advanceTutorialAfterAcceptedCommand(
      resumeFunding,
      { ...resumeFunding, time: { ...resumeFunding.time, speed: 1 } },
      { type: 'time/set-speed', speed: 1 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(waiting.tutorial).toMatchObject({ step: 'wait-research-team-funds' });

    const stillShort = advanceTutorialAfterAcceptedCommand(
      waiting,
      { ...waiting, cash: createCashState(449) },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(stillShort.tutorial).toMatchObject({ step: 'wait-research-team-funds' });

    const funded = advanceTutorialAfterAcceptedCommand(
      stillShort,
      { ...stillShort, cash: createCashState(450) },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(funded).toMatchObject({
      time: { speed: 0 },
      tutorial: { step: 'start-research-seat-placement' },
    });

    const withSeat = createPostServerTutorialState(149, 'wait-research-team-funds', true);
    const seatStillShort = advanceTutorialAfterAcceptedCommand(
      withSeat,
      withSeat,
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(seatStillShort.tutorial).toMatchObject({ step: 'wait-research-team-funds' });

    const hireFunded = advanceTutorialAfterAcceptedCommand(
      seatStillShort,
      { ...seatStillShort, cash: createCashState(150) },
      { type: 'simulation/advance-real-time', elapsedRealMilliseconds: 1_000 },
      INITIAL_TUTORIAL_DEFINITION,
      INITIAL_GAME_CONTENT,
    );
    expect(hireFunded.tutorial).toMatchObject({ step: 'hire-researcher' });
  });
});

describe('createTutorialDefinition', () => {
  it('rejects invalid real-time delay, duplicate slots, and researcher ranks', () => {
    expect(() => createTutorialDefinition({ ...INITIAL_TUTORIAL_DEFINITION, startDelayMilliseconds: -1 })).toThrow('Invalid tutorial start delay');
    expect(() => createTutorialDefinition({ ...INITIAL_TUTORIAL_DEFINITION, nextResearchId: '   ' })).toThrow('Invalid tutorial content identifier');
    expect(() => createTutorialDefinition({
      ...INITIAL_TUTORIAL_DEFINITION,
      starterModelPlacements: [
        INITIAL_TUTORIAL_DEFINITION.starterModelPlacements[0]!,
        INITIAL_TUTORIAL_DEFINITION.starterModelPlacements[0]!,
      ],
    })).toThrow('Duplicate tutorial model slot');
    expect(() => createTutorialDefinition({ ...INITIAL_TUTORIAL_DEFINITION, researcherRank: 6 as never })).toThrow('Invalid tutorial researcher rank');
  });
});

function createServerPressureTutorialState(unprocessedRequestsPerDay: number): GameState {
  const initial = createInitialGameState();
  return {
    ...initial,
    tutorial: { status: 'active', step: 'wait-server-pressure', resumeOnExit: true } as const,
    customers: {
      ...initial.customers,
      lastUnprocessedRequestsPerDay: unprocessedRequestsPerDay,
    },
  };
}

function withTutorialServerInInventory(state: GameState): GameState {
  return {
    ...state,
    facilities: {
      ...state.facilities,
      inventory: [{ id: 'tutorial-server', definitionId: INITIAL_TUTORIAL_DEFINITION.serverDefinitionId }],
    },
  };
}

function createPostServerTutorialState(
  cash: number,
  step: string,
  withResearchSeat = false,
): GameState {
  const initial = createInitialGameState();
  return {
    ...initial,
    cash: createCashState(cash),
    time: { ...initial.time, speed: step.startsWith('wait-') ? 1 : 0 },
    tutorial: { status: 'active', step, resumeOnExit: true },
    research: {
      ...initial.research,
      completedResearchIds: [INITIAL_TUTORIAL_DEFINITION.basicResearchId],
    },
    facilities: withResearchSeat
      ? {
          ...initial.facilities,
          facilities: initial.facilities.facilities.map((facility) => facility.id === 'home'
            ? {
                ...facility,
                placedItems: [...facility.placedItems, {
                  itemId: 'tutorial-seat',
                  definitionId: INITIAL_TUTORIAL_DEFINITION.researchSeatDefinitionId,
                  origin: { x: 3, y: 0 },
                  orientation: 'o000' as const,
                  placementPolicy: 'player-managed' as const,
                }],
              }
            : facility),
        }
      : initial.facilities,
    servers: {
      ...initial.servers,
      installedServers: [{
        serverItemId: 'tutorial-server',
        rackItemId: 'home-compact-rack',
        definitionId: INITIAL_TUTORIAL_DEFINITION.serverDefinitionId,
        startU: 1,
      }],
    },
  } as unknown as GameState;
}
