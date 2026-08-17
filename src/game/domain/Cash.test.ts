import { describe, expect, it } from 'vitest';
import {
  CashChangeReason,
  type CashExpense,
  type CashIncome,
  attemptCashExpense,
  attemptContentExpense,
  createCashState,
  getDailyCashSummaries,
  recordCashIncome,
} from './Cash';
import { INITIAL_COST_CATALOG } from '../content/InitialGameContent';

const FIRST_GAME_DAY = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

function assertCashReasonTypeBoundaries(): void {
  const invalidIncome: CashIncome = {
    date: FIRST_GAME_DAY,
    amount: 100,
    // @ts-expect-error Research is an expense, not a cash income reason.
    reason: CashChangeReason.Research,
  };
  const invalidExpense: CashExpense = {
    date: FIRST_GAME_DAY,
    amount: 100,
    // @ts-expect-error General customer revenue is an income, not an expense reason.
    reason: CashChangeReason.GeneralCustomerRevenue,
  };

  void invalidIncome;
  void invalidExpense;
}

void assertCashReasonTypeBoundaries;

describe('cash history', () => {
  it('aggregates same-day changes only when their reason and content match', () => {
    const openingCash = createCashState(1_500);
    const firstRevenue = recordCashIncome(openingCash, {
      date: FIRST_GAME_DAY,
      amount: 36,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'general-customer-service',
    });
    const moreRevenue = recordCashIncome(firstRevenue, {
      date: FIRST_GAME_DAY,
      amount: 24,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'general-customer-service',
    });
    const differentContent = recordCashIncome(moreRevenue, {
      date: FIRST_GAME_DAY,
      amount: 12,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'different-general-customer-service',
    });
    const nextDayRevenue = recordCashIncome(differentContent, {
      date: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
      amount: 15,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'general-customer-service',
    });

    expect(nextDayRevenue).toEqual({
      current: 1_587,
      history: [
        {
          date: FIRST_GAME_DAY,
          amount: 60,
          balanceAfter: 1_560,
          reason: CashChangeReason.GeneralCustomerRevenue,
          contentId: 'general-customer-service',
        },
        {
          date: FIRST_GAME_DAY,
          amount: 12,
          balanceAfter: 1_572,
          reason: CashChangeReason.GeneralCustomerRevenue,
          contentId: 'different-general-customer-service',
        },
        {
          date: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
          amount: 15,
          balanceAfter: 1_587,
          reason: CashChangeReason.GeneralCustomerRevenue,
          contentId: 'general-customer-service',
        },
      ],
    });
  });

  it('projects chronological daily opening, income, expense, net change, and closing balances', () => {
    const dayFour = { year: 2026, month: 1, day: 4, weekday: 'sunday' } as const;
    const income = recordCashIncome(createCashState(1_500), {
      date: dayFour,
      amount: 80,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'general-customers',
    });
    const expense = attemptCashExpense(income, {
      date: FIRST_GAME_DAY,
      amount: 100,
      reason: CashChangeReason.Research,
      contentId: 'research/tutorial-basic',
    });
    if (expense.status !== 'success') throw new Error('expected expense to succeed');

    expect(getDailyCashSummaries(expense.cash, dayFour)).toEqual([
      expect.objectContaining({
        date: FIRST_GAME_DAY,
        openingBalance: 1_500,
        income: 0,
        expense: 100,
        netChange: -100,
        closingBalance: 1_400,
      }),
      expect.objectContaining({
        date: dayFour,
        openingBalance: 1_400,
        income: 80,
        expense: 0,
        netChange: 80,
        closingBalance: 1_480,
      }),
    ]);
  });

  it('keeps the current day visible as a flat point before the first transaction', () => {
    expect(getDailyCashSummaries(createCashState(1_500), FIRST_GAME_DAY)).toEqual([{
      date: FIRST_GAME_DAY,
      openingBalance: 1_500,
      income: 0,
      expense: 0,
      netChange: 0,
      closingBalance: 1_500,
      entries: [],
    }]);
  });
});

describe('attemptContentExpense', () => {
  it('deducts the full catalog cost and records a successful expense', () => {
    const result = attemptContentExpense(createCashState(1_500), INITIAL_COST_CATALOG, {
      date: FIRST_GAME_DAY,
      reason: CashChangeReason.Research,
      contentId: 'research/tutorial-basic',
    });

    expect(result).toEqual({
      status: 'success',
      cash: {
        current: 1_400,
        history: [
          {
            date: FIRST_GAME_DAY,
            amount: -100,
            balanceAfter: 1_400,
            reason: CashChangeReason.Research,
            contentId: 'research/tutorial-basic',
          },
        ],
      },
    });
  });

  it('rejects the entire expense without changing cash or its history when funds are insufficient', () => {
    const cash = createCashState(599);

    const result = attemptContentExpense(cash, INITIAL_COST_CATALOG, {
      date: FIRST_GAME_DAY,
      reason: CashChangeReason.Research,
      contentId: 'research/general-first',
    });

    expect(result).toEqual({ status: 'rejected', reason: 'insufficient-cash', cash });
    expect(result.cash).toBe(cash);
  });

  it('uses the same affordability boundary for expenses whose amount is not content-defined', () => {
    const cash = createCashState(50);

    const result = attemptCashExpense(cash, {
      date: FIRST_GAME_DAY,
      amount: 100,
      reason: CashChangeReason.Purchase,
      contentId: 'server-rack',
    });

    expect(result).toEqual({ status: 'rejected', reason: 'insufficient-cash', cash });
    expect(result.cash).toBe(cash);
  });

  it('keeps same-day changes separate when their reasons differ', () => {
    const income = recordCashIncome(createCashState(1_500), {
      date: FIRST_GAME_DAY,
      amount: 30,
      reason: CashChangeReason.GeneralCustomerRevenue,
      contentId: 'shared-content-id',
    });
    const result = attemptCashExpense(income, {
      date: FIRST_GAME_DAY,
      amount: 10,
      reason: CashChangeReason.Purchase,
      contentId: 'shared-content-id',
    });

    expect(result).toEqual({
      status: 'success',
      cash: expect.objectContaining({
        current: 1_520,
        history: [
          expect.objectContaining({
            amount: 30,
            reason: CashChangeReason.GeneralCustomerRevenue,
          }),
          expect.objectContaining({ amount: -10, reason: CashChangeReason.Purchase }),
        ],
      }),
    });
  });
});
