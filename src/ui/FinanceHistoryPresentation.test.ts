import { describe, expect, it } from 'vitest';
import { CashChangeReason, type DailyCashSummary } from '../game/domain/Cash';
import { createFinanceHistoryPresentation, getCashChangeReasonLabel } from './FinanceHistoryPresentation';

describe('finance history presentation', () => {
  it('creates chart points, volatility metrics, and newest-first daily evidence rows', () => {
    const days: readonly DailyCashSummary[] = [
      {
        date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
        openingBalance: 1_500, income: 0, expense: 100, netChange: -100, closingBalance: 1_400,
        entries: [{ date: { year: 2026, month: 1, day: 3, weekday: 'saturday' }, amount: -100, balanceAfter: 1_400, reason: CashChangeReason.Research, contentId: 'research/tutorial-basic' }],
      },
      {
        date: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
        openingBalance: 1_400, income: 80, expense: 0, netChange: 80, closingBalance: 1_480,
        entries: [{ date: { year: 2026, month: 1, day: 4, weekday: 'sunday' }, amount: 80, balanceAfter: 1_480, reason: CashChangeReason.GeneralCustomerRevenue, contentId: 'general-customers' }],
      },
    ];

    const result = createFinanceHistoryPresentation(days);

    expect(result.chart.points.map((point) => point.value)).toEqual([1_400, 1_480]);
    expect(result.averageAbsoluteDailyChange).toBe(90);
    expect(result.largestAbsoluteDailyChange).toBe(100);
    expect(result.rows.map((row) => row.dateLabel)).toEqual(['2026. 1. 4.', '2026. 1. 3.']);
    expect(result.rows[0]).toMatchObject({ incomeLabel: '+80 C', expenseLabel: '0 C', netChangeLabel: '+80 C', closingBalanceLabel: '1,480 C', reasonLabels: ['일반 고객 매출'] });
  });

  it('localizes every cash reason before it reaches player-facing history', () => {
    expect(Object.values(CashChangeReason).map(getCashChangeReasonLabel)).toEqual([
      '일반 고객 매출', '연구', '장비 구매', '연구원 고용', '프로모션', '시설 계약', '장비 판매', '기업 계약 보상',
      '정기 유지비', '대출 실행', '대출 이자', '대출 상환', '개발 도구',
    ]);
  });
});
