import type { GameState } from './GameState';

export const SINGULARITY_RESEARCH_ID = 'singularity';

export type CompleteGameEndingResult =
  | { readonly status: 'success'; readonly state: GameState }
  | { readonly status: 'rejected'; readonly reason: 'ending-not-active'; readonly state: GameState };

/** Enters the canonical singularity ending state and stops all remaining game-time progress. */
export function startSingularityEnding(state: GameState): GameState {
  return {
    ...state,
    status: 'ending',
    endReason: 'singularity',
    time: { ...state.time, speed: 0, elapsedGameHourProgressNanoseconds: 0 },
  };
}

/** Named domain command invoked by the presentation layer after its ending animation finishes. */
export function completeGameEnding(state: GameState): CompleteGameEndingResult {
  if (state.status !== 'ending' || state.endReason !== 'singularity') {
    return { status: 'rejected', reason: 'ending-not-active', state };
  }
  return { status: 'success', state: { ...state, status: 'completed' } };
}
