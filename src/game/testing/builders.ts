import type { DomainDependencies } from '../domain/DomainDependencies';
import { createInitialGameState, type GameState } from '../domain/GameState';

export function buildGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    ...createInitialGameState(),
    ...overrides,
  };
}

export interface FixedDomainDependenciesOptions {
  readonly now?: number;
  readonly randomValues?: readonly number[];
}

export function createFixedDomainDependencies(
  options: FixedDomainDependenciesOptions = {},
): DomainDependencies {
  const randomValues = options.randomValues ?? [0];

  if (randomValues.length === 0) {
    throw new Error('A fixed random source requires at least one random value.');
  }

  let randomIndex = 0;

  return {
    clock: {
      now: () => options.now ?? 0,
    },
    random: {
      next: () => {
        const value = randomValues[Math.min(randomIndex, randomValues.length - 1)];
        randomIndex += 1;
        return value;
      },
    },
  };
}
