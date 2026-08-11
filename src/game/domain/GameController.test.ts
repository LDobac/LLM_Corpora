import { describe, expect, it } from 'vitest';
import { createGameController, type DomainCommand } from './GameController';
import { createInitialGameState, type GameState } from './GameState';
import { createFixedDomainDependencies } from '../testing/builders';

interface EndGameCommand extends DomainCommand {
  readonly type: 'test/end-game';
}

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
});
