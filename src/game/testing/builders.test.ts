import { describe, expect, it } from 'vitest';
import { buildGameState, createFixedDomainDependencies } from './builders';

describe('game test builders', () => {
  it('creates deterministic state, time, and random dependencies', () => {
    const dependencies = createFixedDomainDependencies({ now: 42, randomValues: [0.1, 0.9] });

    expect(buildGameState({ status: 'bankrupt' })).toMatchObject({
      status: 'bankrupt',
      cash: { current: 1_100 },
    });
    expect(dependencies.clock.now()).toBe(42);
    expect(dependencies.random.next()).toBe(0.1);
    expect(dependencies.random.next()).toBe(0.9);
  });

  it('rejects an empty deterministic random sequence', () => {
    expect(() => createFixedDomainDependencies({ randomValues: [] })).toThrow(
      'at least one random value',
    );
  });
});
