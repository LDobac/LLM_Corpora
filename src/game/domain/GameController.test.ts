import { describe, expect, it } from 'vitest';
import { createGameController, type DomainCommand } from './GameController';
import { createInitialGameState, type GameState } from './GameState';
import { createFixedDomainDependencies } from '../testing/builders';

interface EndGameCommand extends DomainCommand {
  readonly type: 'test/end-game';
}

interface SpendAfterGameOverCommand extends DomainCommand {
  readonly type: 'test/spend-after-game-over';
}

type EndingCommand =
  | { readonly type: 'ending/complete' }
  | { readonly type: 'test/spend-after-game-over' };

describe('createGameController', () => {
  it('changes state only through a registered named domain command', () => {
    const dependencies = createFixedDomainDependencies({ now: 100, randomValues: [0.25] });
    const controller = createGameController<GameState, EndGameCommand>(
      createInitialGameState(),
      {
        'test/end-game': (state, _command, domainDependencies) => {
          expect(domainDependencies.clock.now()).toBe(100);
          expect(domainDependencies.random.next()).toBe(0.25);
          return { accepted: true, state: { ...state, status: 'bankrupt' } };
        },
      },
      dependencies,
    );

    expect(controller).not.toHaveProperty('getState');
    expect(controller.getDisplayModel()).toEqual({ status: 'active' });
    expect(controller.dispatch({ type: 'test/end-game' })).toEqual({ accepted: true });
    expect(controller.getDisplayModel()).toEqual({ status: 'bankrupt' });
  });

  it('does not dispatch any game command after bankruptcy', () => {
    let handlerCalls = 0;
    const controller = createGameController<GameState, SpendAfterGameOverCommand>(
      { ...createInitialGameState(), status: 'bankrupt' },
      { 'test/spend-after-game-over': (state) => { handlerCalls += 1; return { accepted: true, state }; } },
      createFixedDomainDependencies({ now: 100, randomValues: [0.25] }),
    );

    expect(controller.dispatch({ type: 'test/spend-after-game-over' })).toEqual({ accepted: false, reason: 'game-over' });
    expect(handlerCalls).toBe(0);
  });

  it('allows only the explicitly permitted ending completion command while ending and blocks everything after completion', () => {
    let spendCalls = 0;
    const initial = { ...createInitialGameState(), status: 'ending' as const, endReason: 'singularity' as const };
    const controller = createGameController<GameState, EndingCommand>(
      initial,
      {
        'ending/complete': (state) => ({ accepted: true, state: { ...state, status: 'completed' } }),
        'test/spend-after-game-over': (state) => { spendCalls += 1; return { accepted: true, state }; },
      },
      createFixedDomainDependencies({ now: 100 }),
      undefined,
      { canDispatchWhileInactive: (state, command) => state.status === 'ending' && command.type === 'ending/complete' },
    );

    expect(controller.dispatch({ type: 'test/spend-after-game-over' })).toEqual({ accepted: false, reason: 'game-over' });
    expect(controller.dispatch({ type: 'ending/complete' })).toEqual({ accepted: true });
    expect(controller.getDisplayModel()).toEqual({ status: 'completed' });
    expect(controller.dispatch({ type: 'ending/complete' })).toEqual({ accepted: false, reason: 'game-over' });
    expect(spendCalls).toBe(0);
  });
});
