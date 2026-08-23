import { describe, expect, it } from 'vitest';
import { CashChangeReason, type DailyCashSummary } from '../game/domain/Cash';
import type { GameDate } from '../game/domain/GameTime';
import {
  createCashStatusInteractionState,
  createCashStatusPresentation,
  getCashStatusPointerTargets,
  isCashStatusDetailsVisible,
  updateCashStatusInteractionState,
} from './CashStatusPresentation';

describe('cash status presentation', () => {
  it('opens finance overview and reveals details from hover or explicit expansion', () => {
    expect(createCashStatusPresentation(input()).workspace).toBe('overview');
    expect(isCashStatusDetailsVisible(createCashStatusInteractionState())).toBe(false);
    expect(isCashStatusDetailsVisible({ baseHovered: true, detailsHovered: false, detailsExpanded: false })).toBe(true);
    expect(isCashStatusDetailsVisible({ baseHovered: false, detailsHovered: true, detailsExpanded: false })).toBe(true);
    expect(isCashStatusDetailsVisible({ baseHovered: false, detailsHovered: false, detailsExpanded: true })).toBe(true);

    const expanded = updateCashStatusInteractionState(
      createCashStatusInteractionState(),
      { type: 'toggle-details' },
    );
    expect(expanded.detailsExpanded).toBe(true);
    expect(updateCashStatusInteractionState(expanded, { type: 'dismiss-details' }))
      .toEqual(createCashStatusInteractionState());
  });

  it('groups current-day income and expense and includes loan interest in the next scheduled payment', () => {
    const currentDate = date(2026, 1, 4, 'sunday');
    const presentation = createCashStatusPresentation(input({
      currentDate,
      financeHistory: [
        summary(date(2026, 1, 3, 'saturday'), [
          entry(date(2026, 1, 3, 'saturday'), 900, CashChangeReason.GeneralCustomerRevenue),
        ]),
        summary(currentDate, [
          entry(currentDate, 1_200, CashChangeReason.GeneralCustomerRevenue),
          entry(currentDate, 300, CashChangeReason.ContractReward),
          entry(currentDate, -100, CashChangeReason.Research),
          entry(currentDate, -250, CashChangeReason.Purchase),
          entry(currentDate, -50, CashChangeReason.Purchase),
          entry(currentDate, -25, CashChangeReason.Campaign),
        ]),
      ],
      nextScheduledPayment: {
        date: date(2026, 2, 6, 'friday'),
        daysUntilDue: 33,
        amount: {
          facilityRent: 100,
          serverElectricity: 60,
          researcherSalaries: 320,
          loanInterest: 12.5,
          total: 492.5,
        },
      },
    }));

    expect(presentation.summary).toEqual({
      income: '1,500 C',
      expense: '425 C',
      netChange: '+1,075 C',
    });
    expect(presentation.incomeRows).toEqual([
      { reason: CashChangeReason.GeneralCustomerRevenue, label: '일반 고객 매출', value: '+1,200 C' },
      { reason: CashChangeReason.ContractReward, label: '기타 수입', value: '+300 C' },
    ]);
    expect(presentation.expenseRows).toEqual([
      { reason: CashChangeReason.Research, label: '연구', value: '-100 C' },
      { reason: CashChangeReason.Purchase, label: '장비 구매', value: '-300 C' },
      { reason: CashChangeReason.Campaign, label: '홍보', value: '-25 C' },
    ]);
    expect(presentation.upkeep).toEqual({
      dateLabel: '2026.02.06',
      total: '492.5 C',
      rows: [
        { id: 'facility-rent', label: '시설 월세', value: '100 C' },
        { id: 'server-electricity', label: '서버 전력비', value: '60 C' },
        { id: 'researcher-salaries', label: '연구원 급여', value: '320 C' },
        { id: 'loan-interest', label: '대출 이자', value: '12.5 C' },
      ],
    });
  });

  it('shows stable empty rows when there are no current-day transactions', () => {
    const presentation = createCashStatusPresentation(input());

    expect(presentation.summary).toEqual({ income: '0 C', expense: '0 C', netChange: '0 C' });
    expect(presentation.incomeRows).toEqual([]);
    expect(presentation.expenseRows).toEqual([]);
  });

  it('keeps the hover open across only the horizontal bridge to the details panel', () => {
    const bounds = {
      base: { x: 826, y: 10, width: 212, height: 60 },
      details: { x: 564, y: 76, width: 544, height: 190 },
    };

    expect(getCashStatusPointerTargets({ x: 900, y: 73 }, bounds, true)).toEqual({
      baseHovered: false,
      detailsHovered: true,
    });
    expect(getCashStatusPointerTargets({ x: 700, y: 73 }, bounds, true).detailsHovered).toBe(false);
    expect(getCashStatusPointerTargets({ x: 700, y: 100 }, bounds, true).detailsHovered).toBe(true);
    expect(getCashStatusPointerTargets({ x: 900, y: 73 }, bounds, false).detailsHovered).toBe(false);
  });
});

function input(overrides: Partial<Parameters<typeof createCashStatusPresentation>[0]> = {}) {
  return {
    cash: 1_500,
    currentDate: date(2026, 1, 4, 'sunday'),
    financeHistory: [summary(date(2026, 1, 4, 'sunday'), [])],
    nextScheduledPayment: {
      date: date(2026, 2, 6, 'friday'),
      daysUntilDue: 33,
      amount: {
        facilityRent: 0,
        serverElectricity: 0,
        researcherSalaries: 0,
        loanInterest: 0,
        total: 0,
      },
    },
    interaction: createCashStatusInteractionState(),
    ...overrides,
  };
}

function summary(dateValue: GameDate, entries: DailyCashSummary['entries']): DailyCashSummary {
  const income = entries.reduce((total, item) => total + Math.max(0, item.amount), 0);
  const expense = entries.reduce((total, item) => total + Math.max(0, -item.amount), 0);
  return {
    date: dateValue,
    openingBalance: 1_500,
    income,
    expense,
    netChange: income - expense,
    closingBalance: 1_500 + income - expense,
    entries,
  };
}

function entry(dateValue: GameDate, amount: number, reason: CashChangeReason) {
  return { date: dateValue, amount, balanceAfter: 1_500 + amount, reason };
}

function date(year: number, month: number, day: number, weekday: GameDate['weekday']): GameDate {
  return { year, month, day, weekday };
}
