import { describe, expect, it } from 'vitest';
import type { GameDate } from '../game/domain/GameTime';
import { createCalendarOverlayPresentation, toggleCalendarOverlay } from './CalendarOverlayPresentation';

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
