import type { GameDate } from '../game/domain/GameTime';

export const DEFAULT_DAILY_HISTORY_POINT_LIMIT = 14;

export interface DailyNumericHistoryPoint {
  readonly date: GameDate;
  readonly value: number;
  readonly change: number;
}

export interface DailyHistoryChartPoint extends DailyNumericHistoryPoint {
  readonly dateLabel: string;
  readonly xRatio: number;
  /** 0 is the chart bottom and 1 is the chart top. */
  readonly valueRatio: number;
  /** Signed ratio around the zero axis in the inclusive range -1..1. */
  readonly changeRatio: number;
}

export interface DailyHistoryChartPresentation {
  readonly points: readonly DailyHistoryChartPoint[];
  readonly minimumValue: number;
  readonly maximumValue: number;
  readonly maximumAbsoluteChange: number;
}

/** Domain-agnostic daily chart normalization shared by finance and future metric histories. */
export function createDailyHistoryChart(
  history: readonly DailyNumericHistoryPoint[],
  pointLimit = DEFAULT_DAILY_HISTORY_POINT_LIMIT,
): DailyHistoryChartPresentation {
  if (!Number.isInteger(pointLimit) || pointLimit <= 0) throw new Error('Daily history point limit must be a positive integer.');
  const visible = history.slice(-pointLimit);
  const values = visible.map((point) => point.value);
  const minimumValue = values.length === 0 ? 0 : Math.min(...values);
  const maximumValue = values.length === 0 ? 0 : Math.max(...values);
  const valueRange = maximumValue - minimumValue;
  const maximumAbsoluteChange = visible.reduce((maximum, point) => Math.max(maximum, Math.abs(point.change)), 0);
  return {
    minimumValue,
    maximumValue,
    maximumAbsoluteChange,
    points: visible.map((point, index) => ({
      ...point,
      dateLabel: `${point.date.month}/${point.date.day}`,
      xRatio: visible.length <= 1 ? 0.5 : index / (visible.length - 1),
      valueRatio: valueRange === 0 ? 0.5 : (point.value - minimumValue) / valueRange,
      changeRatio: maximumAbsoluteChange === 0 ? 0 : point.change / maximumAbsoluteChange,
    })),
  };
}
