/** Injectable boundary for every time-dependent domain rule. */
export interface GameClock {
  now(): number;
}

/** Injectable boundary for every random domain rule. */
export interface RandomSource {
  next(): number;
}

export interface DomainDependencies {
  readonly clock: GameClock;
  readonly random: RandomSource;
}
