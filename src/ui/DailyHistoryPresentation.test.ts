import { describe, expect, it } from 'vitest';
import { createDailyHistoryChart } from './DailyHistoryPresentation';

describe('daily history presentation', () => {
  it('normalizes dates, values, and signed changes for any daily numeric metric', () => {
    const chart = createDailyHistoryChart([
      { date: { year: 2026, month: 1, day: 3, weekday: 'saturday' }, value: 1_500, change: 0 },
      { date: { year: 2026, month: 1, day: 4, weekday: 'sunday' }, value: 1_400, change: -100 },
      { date: { year: 2026, month: 1, day: 5, weekday: 'monday' }, value: 1_480, change: 80 },
    ]);

    expect(chart.points.map((point) => point.dateLabel)).toEqual(['1/3', '1/4', '1/5']);
    expect(chart.points.map((point) => point.xRatio)).toEqual([0, 0.5, 1]);
    expect(chart.points.map((point) => point.valueRatio)).toEqual([1, 0, 0.8]);
    expect(chart.points.map((point) => point.changeRatio)).toEqual([0, -1, 0.8]);
    expect(chart).toMatchObject({ minimumValue: 1_400, maximumValue: 1_500, maximumAbsoluteChange: 100 });
  });

  it('shows a stable single-point history without dividing by zero', () => {
    const chart = createDailyHistoryChart([
      { date: { year: 2026, month: 1, day: 3, weekday: 'saturday' }, value: 1_500, change: 0 },
    ]);

    expect(chart.points).toEqual([expect.objectContaining({ xRatio: 0.5, valueRatio: 0.5, changeRatio: 0 })]);
    expect(chart).toMatchObject({ minimumValue: 1_500, maximumValue: 1_500, maximumAbsoluteChange: 0 });
  });

  it('limits dense histories to the most recent requested number of days', () => {
    const chart = createDailyHistoryChart(Array.from({ length: 20 }, (_, index) => ({
      date: { year: 2026, month: 1, day: index + 1, weekday: 'monday' as const },
      value: index,
      change: 1,
    })), 14);

    expect(chart.points).toHaveLength(14);
    expect(chart.points[0]?.dateLabel).toBe('1/7');
    expect(chart.points.at(-1)?.dateLabel).toBe('1/20');
  });
});
