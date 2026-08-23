import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createLoanCatalog, settleEconomyForDate } from './Economy';
import { executeGameTimeCommand } from './GameTime';
import { createInitialGameState } from './GameState';
import {
  enterBankruptcyPending,
  finalizeGameBankruptcy,
  getBankruptcyRecoveryLoanProductIds,
  recoverGameFromBankruptcy,
  startDeveloperBankruptcyCrisis,
} from './Bankruptcy';

const catalog = createLoanCatalog([
  { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
  { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
  { id: 'large', label: 'Large', principal: 300, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
]);
const crisisDate = { year: 2026, month: 2, day: 6, weekday: 'friday' } as const;

describe('bankruptcy crisis resolution', () => {
  it('enters a serializable pending state while stopping time and preserving the last running speed', () => {
    const initial = createInitialGameState();
    const running = {
      ...initial,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 3 }),
      economy: {
        ...initial.economy,
        bankruptcy: {
          reason: 'monthly-upkeep' as const,
          date: crisisDate,
          amountDue: 120,
        },
      },
    };

    expect(enterBankruptcyPending(running)).toMatchObject({
      status: 'bankruptcy-pending',
      endReason: null,
      time: { speed: 0, lastRunningSpeed: 3, elapsedGameHourProgressNanoseconds: 0 },
      economy: { bankruptcy: { reason: 'monthly-upkeep', amountDue: 120 } },
    });
  });

  it('recovers to an active but paused game after borrowing and paying the obligation', () => {
    const initial = createInitialGameState();
    const settled = settleEconomyForDate(initial.economy, createCashState(50), catalog, {
      date: crisisDate,
      monthlyUpkeep: { facilityRent: 120, serverElectricity: 0, researcherSalaries: 0, total: 120 },
      isMonthlyUpkeepDate: true,
    });
    const pending = enterBankruptcyPending({
      ...initial,
      cash: settled.cash,
      economy: settled.state,
      time: executeGameTimeCommand(initial.time, { type: 'time/set-speed', speed: 2 }),
    });

    expect(getBankruptcyRecoveryLoanProductIds(pending, catalog)).toEqual(['small', 'medium', 'large']);
    const recovered = recoverGameFromBankruptcy(pending, catalog, 'small');

    expect(recovered).toMatchObject({
      status: 'success',
      state: {
        status: 'active',
        endReason: null,
        cash: { current: 30 },
        time: { speed: 0, lastRunningSpeed: 2 },
        economy: { bankruptcy: null, activeLoans: [{ productId: 'small' }] },
      },
    });
  });

  it('finalizes only a pending crisis as terminal bankruptcy', () => {
    const initial = createInitialGameState();
    const pending = enterBankruptcyPending({
      ...initial,
      economy: {
        ...initial.economy,
        bankruptcy: { reason: 'developer-cheat', date: crisisDate, amountDue: 0 },
      },
    });

    expect(finalizeGameBankruptcy(pending)).toMatchObject({
      status: 'success',
      state: { status: 'bankrupt', endReason: 'bankruptcy', time: { speed: 0 } },
    });
    expect(finalizeGameBankruptcy(initial)).toMatchObject({
      status: 'rejected', reason: 'bankruptcy-not-pending', state: initial,
    });
  });

  it('creates a zero-obligation developer crisis and still requires a real inactive loan to recover', () => {
    const initial = createInitialGameState();
    const started = startDeveloperBankruptcyCrisis(initial);
    if (started.status !== 'success') throw new Error(`developer crisis failed: ${started.reason}`);

    expect(started.state).toMatchObject({
      status: 'bankruptcy-pending',
      endReason: null,
      time: { speed: 0, lastRunningSpeed: 1 },
      economy: {
        bankruptcy: {
          reason: 'developer-cheat',
          date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
          amountDue: 0,
        },
      },
    });
    expect(getBankruptcyRecoveryLoanProductIds(started.state, catalog)).toEqual(['small', 'medium', 'large']);

    const recovered = recoverGameFromBankruptcy(started.state, catalog, 'small');
    expect(recovered).toMatchObject({
      status: 'success',
      state: {
        status: 'active',
        cash: { current: 1_600 },
        economy: { bankruptcy: null, activeLoans: [{ productId: 'small', principal: 100 }] },
      },
    });
  });
});
