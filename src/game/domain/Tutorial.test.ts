import { describe, expect, it } from 'vitest';
import { INITIAL_GAME_CONTENT, INITIAL_TUTORIAL_DEFINITION } from '../content/InitialGameContent';
import { createInitialGameState } from './GameState';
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

    const started = beginTutorial(initial, INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT);

    expect(started.tutorial).toEqual({
      status: 'active',
      step: 'start-basic-research',
      resumeOnExit: true,
    });
    expect(started.time).toMatchObject({ speed: 0, lastRunningSpeed: 1 });
    expect(beginTutorial(started, INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT)).toBe(started);
  });

  it('allows only the intended command for the active step plus simulation and skipping', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT);

    expect(canDispatchDuringTutorial(started, { type: 'research/start', researchId: 'tutorial-basic' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(started, { type: 'research/start', researchId: 'data-foundations' }, INITIAL_TUTORIAL_DEFINITION)).toBe(false);
    expect(canDispatchDuringTutorial(started, { type: 'facility/contract' }, INITIAL_TUTORIAL_DEFINITION)).toBe(false);
    expect(canDispatchDuringTutorial(started, { type: 'simulation/advance-real-time' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(started, { type: 'tutorial/skip' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
  });

  it('allows normal gameplay commands while a tutorial condition is passively waiting', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT);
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
    expect(isTutorialPassiveWaitStep('resume-basic-research')).toBe(false);
    expect(canDispatchDuringTutorial(researchWait, { type: 'workforce/reroll' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
    expect(canDispatchDuringTutorial(serverWait, { type: 'campaign/start', campaignId: 'local-launch' }, INITIAL_TUTORIAL_DEFINITION)).toBe(true);
  });

  it('restores the last running speed when the tutorial is skipped', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT);

    const skipped = skipTutorial(started);

    expect(skipped.tutorial).toEqual({ status: 'skipped' });
    expect(skipped.time.speed).toBe(1);
  });

  it('moves from a successful basic research start to the explicit time-resume step', () => {
    const started = beginTutorial(createInitialGameState(), INITIAL_TUTORIAL_DEFINITION, INITIAL_GAME_CONTENT);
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
      INITIAL_GAME_CONTENT,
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
      INITIAL_GAME_CONTENT,
    );

    expect(advanced.tutorial).toMatchObject({ status: 'active', step: 'place-starter-model' });
    expect(advanced.time.speed).toBe(1);
  });
});

describe('createTutorialDefinition', () => {
  it('rejects invalid real-time delay, pressure ratio, duplicate slots, and researcher ranks', () => {
    expect(() => createTutorialDefinition({ ...INITIAL_TUTORIAL_DEFINITION, startDelayMilliseconds: -1 })).toThrow('Invalid tutorial start delay');
    expect(() => createTutorialDefinition({ ...INITIAL_TUTORIAL_DEFINITION, serverPressureThresholdRatio: 0 })).toThrow('Invalid tutorial server pressure threshold');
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
