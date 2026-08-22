import { describe, expect, it } from 'vitest';
import type { GameDate } from '../game/domain/GameTime';
import { CashChangeReason } from '../game/domain/Cash';
import {
  createCalendarOverlayPresentation,
  moveCalendarMonth,
  toggleCalendarOverlay,
} from './CalendarOverlayPresentation';

const date = (
  year: number,
  month: number,
  day: number,
  weekday: GameDate['weekday'],
): GameDate => ({ year, month, day, weekday });

describe('calendar overlay presentation', () => {
  it('toggles the compact overlay from the same calendar control', () => {
    expect(toggleCalendarOverlay(false)).toBe(true);
    expect(toggleCalendarOverlay(true)).toBe(false);
  });

  it('moves the viewed month across year boundaries without changing game time', () => {
    expect(moveCalendarMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(moveCalendarMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
  });

  it('creates a stable Sunday-first current-month grid with boundary blanks', () => {
    const presentation = createCalendarOverlayPresentation({
      currentDate: { ...date(2026, 1, 3, 'saturday'), hour: 19 },
      economy: {
        nextMonthlyUpkeep: { date: date(2026, 2, 6, 'friday') },
        activeLoans: [],
      },
    });

    expect(presentation.titleLabel).toBe('2026년 1월');
    expect(presentation.weekdayLabels).toEqual(['일', '월', '화', '수', '목', '금', '토']);
    expect(presentation.weeks).toHaveLength(6);
    expect(presentation.weeks.every((week) => week.length === 7)).toBe(true);
    expect(presentation.weeks[0]?.slice(0, 4)).toEqual([null, null, null, null]);
    expect(presentation.weeks[0]?.[4]).toMatchObject({ day: 1, isToday: false });
    expect(presentation.weeks[0]?.[6]).toMatchObject({ day: 3, isToday: true });
    expect(presentation.weeks[4]?.[6]).toMatchObject({ day: 31, isToday: false });
    expect(presentation.weeks[5]).toEqual([null, null, null, null, null, null, null]);
  });

  it('uses Gregorian leap-year month lengths', () => {
    const leapFebruary = createCalendarOverlayPresentation({
      currentDate: date(2028, 2, 29, 'tuesday'),
      economy: {
        nextMonthlyUpkeep: { date: date(2028, 3, 3, 'friday') },
        activeLoans: [],
      },
    });
    const ordinaryFebruary = createCalendarOverlayPresentation({
      currentDate: date(2027, 2, 1, 'monday'),
      economy: {
        nextMonthlyUpkeep: { date: date(2027, 3, 5, 'friday') },
        activeLoans: [],
      },
    });

    expect(leapFebruary.weeks.flat().filter((cell) => cell !== null)).toHaveLength(29);
    expect(leapFebruary.weeks.flat().find((cell) => cell?.day === 29)).toMatchObject({
      day: 29,
      isToday: true,
    });
    expect(ordinaryFebruary.weeks.flat().filter((cell) => cell !== null)).toHaveLength(28);
  });

  it('renders a moved month while highlighting today only in the actual game month', () => {
    const presentation = createCalendarOverlayPresentation({
      currentDate: date(2026, 5, 20, 'wednesday'),
      displayedMonth: { year: 2026, month: 4 },
      economy: {
        nextMonthlyUpkeep: { date: date(2026, 6, 5, 'friday') },
        activeLoans: [],
      },
    });

    expect(presentation.titleLabel).toBe('2026년 4월');
    expect(presentation.weeks.flat().filter((cell) => cell !== null)).toHaveLength(30);
    expect(presentation.weeks.flat().some((cell) => cell?.isToday)).toBe(false);
    expect(presentation.weeks[0]?.[3]).toMatchObject({ day: 1 });
  });

  it('shows fixed-cost and active-loan schedules in previous, current, and future viewed months', () => {
    const input = {
      currentDate: date(2026, 5, 20, 'wednesday'),
      economy: {
        nextMonthlyUpkeep: { date: date(2026, 6, 5, 'friday') },
        activeLoans: [{
          productId: 'small' as const,
          billingDay: 31,
          nextInterestDate: date(2026, 5, 31, 'sunday'),
          maturityDate: date(2027, 1, 31, 'sunday'),
        }],
      },
      financeHistory: [{
        date: date(2026, 4, 3, 'friday'),
        entries: [{ reason: CashChangeReason.MonthlyUpkeep }],
      }],
      loanProductsById: {
        small: { label: '소액 대출', termMonths: 12 },
      },
    } as const;

    const previous = createCalendarOverlayPresentation({ ...input, displayedMonth: { year: 2026, month: 4 } });
    const current = createCalendarOverlayPresentation({ ...input, displayedMonth: { year: 2026, month: 5 } });
    const future = createCalendarOverlayPresentation({ ...input, displayedMonth: { year: 2026, month: 6 } });
    const maturity = createCalendarOverlayPresentation({ ...input, displayedMonth: { year: 2027, month: 1 } });

    expect(previous.weeks.flat().find((cell) => cell?.day === 3)?.events).toContainEqual({
      kind: 'monthly-upkeep',
      label: '고정비 납부일',
    });
    expect(previous.weeks.flat().find((cell) => cell?.day === 30)?.events).toContainEqual({
      kind: 'loan-interest',
      label: '소액 대출 이자일',
      loanProductId: 'small',
    });
    expect(current.weeks.flat().find((cell) => cell?.day === 31)?.events).toContainEqual({
      kind: 'loan-interest',
      label: '소액 대출 이자일',
      loanProductId: 'small',
    });
    expect(future.weeks.flat().find((cell) => cell?.day === 5)?.events).toContainEqual({
      kind: 'monthly-upkeep',
      label: '고정비 납부일',
    });
    expect(future.weeks.flat().find((cell) => cell?.day === 30)?.events).toContainEqual({
      kind: 'loan-interest',
      label: '소액 대출 이자일',
      loanProductId: 'small',
    });
    expect(maturity.weeks.flat().find((cell) => cell?.day === 31)?.events).toEqual([
      { kind: 'loan-interest', label: '소액 대출 이자일', loanProductId: 'small' },
      { kind: 'loan-maturity', label: '소액 대출 상환일', loanProductId: 'small' },
    ]);
  });

  it('marks every calendar day covered by a public demand event as soon as it occurs', () => {
    const publicDemandEvents = [{
      occurrenceId: 'public-demand-event-1',
      definitionId: 'viral-work-trend',
      label: 'AI 업무 활용 열풍',
      startedAt: { ...date(2026, 1, 31, 'saturday'), hour: 18 },
      endsAt: { ...date(2026, 2, 2, 'monday'), hour: 6 },
    }] as const;
    const january = createCalendarOverlayPresentation({
      currentDate: date(2026, 1, 31, 'saturday'),
      displayedMonth: { year: 2026, month: 1 },
      economy: { nextMonthlyUpkeep: { date: date(2026, 2, 6, 'friday') }, activeLoans: [] },
      publicDemandEvents,
    });
    const february = createCalendarOverlayPresentation({
      currentDate: date(2026, 1, 31, 'saturday'),
      displayedMonth: { year: 2026, month: 2 },
      economy: { nextMonthlyUpkeep: { date: date(2026, 2, 6, 'friday') }, activeLoans: [] },
      publicDemandEvents,
    });

    expect(january.weeks.flat().find((cell) => cell?.day === 31)?.events).toContainEqual({
      kind: 'public-demand-event',
      label: 'AI 업무 활용 열풍',
      occurrenceId: 'public-demand-event-1',
    });
    expect(february.weeks.flat().find((cell) => cell?.day === 1)?.events).toContainEqual(expect.objectContaining({
      kind: 'public-demand-event',
      occurrenceId: 'public-demand-event-1',
    }));
    expect(february.weeks.flat().find((cell) => cell?.day === 2)?.events).toContainEqual(expect.objectContaining({
      kind: 'public-demand-event',
      occurrenceId: 'public-demand-event-1',
    }));
    expect(february.weeks.flat().find((cell) => cell?.day === 3)?.events).not.toContainEqual(expect.objectContaining({
      kind: 'public-demand-event',
    }));
  });

  it('reconstructs past interest markers for a repaid loan even when unpaid interest left no cash entry', () => {
    const input = {
      currentDate: date(2026, 6, 1, 'monday'),
      displayedMonth: { year: 2026, month: 4 },
      economy: {
        nextMonthlyUpkeep: { date: date(2026, 6, 5, 'friday') },
        activeLoans: [],
      },
      financeHistory: [
        {
          date: date(2026, 1, 31, 'saturday'),
          entries: [{ reason: CashChangeReason.LoanDisbursement, contentId: 'small' }],
        },
        {
          date: date(2026, 5, 31, 'sunday'),
          entries: [{ reason: CashChangeReason.LoanRepayment, contentId: 'small' }],
        },
      ],
      loanProductsById: { small: { label: '소액 대출', termMonths: 12 } },
    } as const;

    const interestMonth = createCalendarOverlayPresentation(input);
    const repaymentMonth = createCalendarOverlayPresentation({
      ...input,
      displayedMonth: { year: 2026, month: 5 },
    });

    expect(interestMonth.weeks.flat().find((cell) => cell?.day === 30)?.events).toContainEqual({
      kind: 'loan-interest',
      label: '소액 대출 이자일',
      loanProductId: 'small',
    });
    expect(repaymentMonth.weeks.flat().find((cell) => cell?.day === 31)?.events).toEqual([
      { kind: 'loan-interest', label: '소액 대출 이자일', loanProductId: 'small' },
      { kind: 'loan-maturity', label: '소액 대출 상환일', loanProductId: 'small' },
    ]);
  });

  it('keeps every fixed-cost, interest, and maturity marker that shares a date', () => {
    const sharedDate = date(2026, 1, 6, 'tuesday');
    const presentation = createCalendarOverlayPresentation({
      currentDate: date(2026, 1, 3, 'saturday'),
      economy: {
        nextMonthlyUpkeep: { date: sharedDate },
        activeLoans: [
          {
            productId: 'small',
            nextInterestDate: sharedDate,
            maturityDate: sharedDate,
          },
          {
            productId: 'medium',
            nextInterestDate: date(2026, 2, 6, 'friday'),
            maturityDate: date(2027, 1, 6, 'wednesday'),
          },
        ],
      },
      loanProductsById: {
        small: { label: '소액 대출' },
        medium: { label: '중액 대출' },
      },
    });

    const eventDay = presentation.weeks.flat().find((cell) => cell?.day === 6);
    expect(eventDay?.events).toEqual([
      { kind: 'monthly-upkeep', label: '고정비 납부일' },
      { kind: 'loan-interest', label: '소액 대출 이자일', loanProductId: 'small' },
      { kind: 'loan-maturity', label: '소액 대출 상환일', loanProductId: 'small' },
    ]);
    expect(presentation.weeks.flat().filter((cell) => cell !== null && cell.events.length !== 0)).toHaveLength(1);
  });

  it('falls back to generic Korean loan event labels when product copy is absent', () => {
    const interestDate = date(2026, 1, 8, 'thursday');
    const maturityDate = date(2026, 1, 9, 'friday');
    const presentation = createCalendarOverlayPresentation({
      currentDate: date(2026, 1, 3, 'saturday'),
      economy: {
        nextMonthlyUpkeep: { date: date(2026, 2, 6, 'friday') },
        activeLoans: [{ productId: 'large', nextInterestDate: interestDate, maturityDate }],
      },
    });

    expect(presentation.weeks.flat().find((cell) => cell?.day === 8)?.events).toEqual([
      { kind: 'loan-interest', label: '대출 이자일', loanProductId: 'large' },
    ]);
    expect(presentation.weeks.flat().find((cell) => cell?.day === 9)?.events).toEqual([
      { kind: 'loan-maturity', label: '대출 상환일', loanProductId: 'large' },
    ]);
  });
});
