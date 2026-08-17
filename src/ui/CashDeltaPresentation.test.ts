import { describe, expect, it } from 'vitest';
import type { DailyCashSummary } from '../game/domain/Cash';
import type { GameDate } from '../game/domain/GameTime';
import { createCashDeltaPresentation } from './CashDeltaPresentation';

describe('cash delta presentation', () => {
  it('shows the current day gain as signed localized green subtext', () => {
    const currentDate = date(2026, 1, 4, 'sunday');
    const history = [
      summary(date(2026, 1, 3, 'saturday'), -50),
      summary(currentDate, 1_234),
    ];

    expect(createCashDeltaPresentation(history, currentDate)).toEqual({
      text: '+1,234 C',
      tone: 'positive',
    });
  });

  it('shows the current day loss as signed localized red subtext', () => {
    const currentDate = date(2026, 1, 4, 'sunday');

    expect(createCashDeltaPresentation([summary(currentDate, -50)], currentDate)).toEqual({
      text: '-50 C',
      tone: 'negative',
    });
  });

  it('keeps zero visible with the neutral default tone', () => {
    const currentDate = date(2026, 1, 4, 'sunday');

    expect(createCashDeltaPresentation([summary(currentDate, 0)], currentDate)).toEqual({
      text: '0 C',
      tone: 'neutral',
    });
  });

  it('uses only the current date history and does not carry a prior trend forward', () => {
    const currentDate = date(2026, 1, 4, 'sunday');

    expect(createCashDeltaPresentation([
      summary(date(2026, 1, 3, 'saturday'), 900),
    ], currentDate)).toEqual({
      text: '0 C',
      tone: 'neutral',
    });
  });
});

function summary(date: GameDate, netChange: number): DailyCashSummary {
  return {
    date,
    openingBalance: 1_500,
    income: Math.max(0, netChange),
    expense: Math.max(0, -netChange),
    netChange,
    closingBalance: 1_500 + netChange,
    entries: [],
  };
}

function date(
  year: number,
  month: number,
  day: number,
  weekday: GameDate['weekday'],
): GameDate {
  return { year, month, day, weekday };
}
