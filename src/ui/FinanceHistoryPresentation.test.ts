import { describe, expect, it } from 'vitest';
import { CashChangeReason, type DailyCashSummary } from '../game/domain/Cash';
import { createFinanceHistoryPresentation } from './FinanceHistoryPresentation';

describe('finance history presentation', () => {
  it('creates chart points, volatility metrics, and newest-first daily cash-flow rows without transaction reasons', () => {
    const days: readonly DailyCashSummary[] = [
      {
        date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
        openingBalance: 1_500, income: 0, expense: 100, netChange: -100, closingBalance: 1_400,
        entries: [{ date: { year: 2026, month: 1, day: 3, weekday: 'saturday' }, amount: -100, balanceAfter: 1_400, reason: CashChangeReason.Research, contentId: 'research/tutorial-basic' }],
      },
      {
        date: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
        openingBalance: 1_400, income: 100, expense: 20, netChange: 80, closingBalance: 1_480,
        entries: [
          { date: { year: 2026, month: 1, day: 4, weekday: 'sunday' }, amount: 100, balanceAfter: 1_500, reason: CashChangeReason.GeneralCustomerRevenue, contentId: 'general-customers' },
          { date: { year: 2026, month: 1, day: 4, weekday: 'sunday' }, amount: -20, balanceAfter: 1_480, reason: CashChangeReason.Campaign, contentId: 'campaign/tutorial' },
        ],
      },
    ];

    const result = createFinanceHistoryPresentation(days);

    expect(result.chart.points.map((point) => point.value)).toEqual([1_400, 1_480]);
    expect(result.averageAbsoluteDailyChange).toBe(90);
    expect(result.largestAbsoluteDailyChange).toBe(100);
    expect(result.rows.map((row) => row.dateLabel)).toEqual(['2026. 1. 4.', '2026. 1. 3.']);
    expect(result.rows[0]).toEqual({
      dateLabel: '2026. 1. 4.',
      incomeLabel: '+100 C',
      expenseLabel: '-20 C',
      netChangeLabel: '+80 C',
      closingBalanceLabel: '1,480 C',
    });
  });
});
