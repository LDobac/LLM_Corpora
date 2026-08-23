import {
  getBankruptcyRecoveryLoanProductIds as getEconomyBankruptcyRecoveryLoanProductIds,
  recoverEconomyFromBankruptcy,
  type EconomyBankruptcyRecoveryResult,
  type LoanCatalog,
  type LoanProductId,
} from './Economy';
import { getCurrentGameDateTime } from './GameTime';
import type { GameState } from './GameState';

export type BankruptcyCommandResult =
  | { readonly status: 'success'; readonly state: GameState }
  | {
      readonly status: 'rejected';
      readonly reason:
        | 'game-not-active'
        | 'bankruptcy-not-pending'
        | Extract<EconomyBankruptcyRecoveryResult, { readonly status: 'rejected' }>['reason'];
      readonly state: GameState;
    };

/** Converts an already-recorded economic crisis into the paused player-decision state. */
export function enterBankruptcyPending(state: GameState): GameState {
  if (state.economy.bankruptcy === null) {
    throw new Error('Cannot enter bankruptcy pending without an economic crisis.');
  }
  return {
    ...state,
    status: 'bankruptcy-pending',
    endReason: null,
    time: { ...state.time, speed: 0, elapsedGameHourProgressNanoseconds: 0 },
  };
}

export function getBankruptcyRecoveryLoanProductIds(
  state: GameState,
  catalog: LoanCatalog,
): readonly LoanProductId[] {
  if (state.status !== 'bankruptcy-pending' || state.economy.bankruptcy === null) return [];
  return getEconomyBankruptcyRecoveryLoanProductIds(state.economy, state.cash, catalog);
}

/** Development-only crisis entry. Runtime ownership decides whether the cheat is enabled. */
export function startDeveloperBankruptcyCrisis(state: GameState): BankruptcyCommandResult {
  if (state.status !== 'active' || state.economy.bankruptcy !== null) {
    return reject(state, 'game-not-active');
  }
  const { hour: _hour, ...date } = getCurrentGameDateTime(state.time);
  return {
    status: 'success',
    state: enterBankruptcyPending({
      ...state,
      economy: {
        ...state.economy,
        bankruptcy: { reason: 'developer-cheat', date, amountDue: 0 },
      },
    }),
  };
}

export function recoverGameFromBankruptcy(
  state: GameState,
  catalog: LoanCatalog,
  productId: LoanProductId,
): BankruptcyCommandResult {
  if (state.status !== 'bankruptcy-pending' || state.economy.bankruptcy === null) {
    return reject(state, 'bankruptcy-not-pending');
  }
  const recovered = recoverEconomyFromBankruptcy(state.economy, state.cash, catalog, productId);
  if (recovered.status === 'rejected') return reject(state, recovered.reason);
  const next = {
    ...state,
    status: 'active' as const,
    endReason: null,
    economy: recovered.state,
    cash: recovered.cash,
    time: { ...state.time, speed: 0 as const, elapsedGameHourProgressNanoseconds: 0 },
  };
  return {
    status: 'success',
    state: recovered.state.bankruptcy === null ? next : enterBankruptcyPending(next),
  };
}

export function finalizeGameBankruptcy(state: GameState): BankruptcyCommandResult {
  if (state.status !== 'bankruptcy-pending' || state.economy.bankruptcy === null) {
    return reject(state, 'bankruptcy-not-pending');
  }
  return {
    status: 'success',
    state: {
      ...state,
      status: 'bankrupt',
      endReason: 'bankruptcy',
      time: { ...state.time, speed: 0, elapsedGameHourProgressNanoseconds: 0 },
    },
  };
}

function reject(
  state: GameState,
  reason: Extract<BankruptcyCommandResult, { readonly status: 'rejected' }>['reason'],
): BankruptcyCommandResult {
  return { status: 'rejected', reason, state };
}
