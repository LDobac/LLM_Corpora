import type { DailyCashSummary } from '../game/domain/Cash';
import { createDailyHistoryChart, type DailyHistoryChartPresentation } from './DailyHistoryPresentation';

export interface FinanceHistoryRowPresentation {
  readonly dateLabel: string;
  readonly incomeLabel: string;
  readonly expenseLabel: string;
  readonly netChangeLabel: string;
  readonly closingBalanceLabel: string;
}

export interface FinanceHistoryPresentation {
  readonly chart: DailyHistoryChartPresentation;
  readonly averageAbsoluteDailyChange: number;
  readonly largestAbsoluteDailyChange: number;
  readonly rows: readonly FinanceHistoryRowPresentation[];
}

export function createFinanceHistoryPresentation(history: readonly DailyCashSummary[]): FinanceHistoryPresentation {
  const absoluteChanges = history.map((day) => Math.abs(day.netChange));
  return {
    chart: createDailyHistoryChart(history.map((day) => ({ date: day.date, value: day.closingBalance, change: day.netChange }))),
    averageAbsoluteDailyChange: absoluteChanges.length === 0 ? 0 : absoluteChanges.reduce((total, value) => total + value, 0) / absoluteChanges.length,
    largestAbsoluteDailyChange: absoluteChanges.length === 0 ? 0 : Math.max(...absoluteChanges),
    rows: [...history].reverse().map((day) => ({
      dateLabel: `${day.date.year}. ${day.date.month}. ${day.date.day}.`,
      incomeLabel: signedCurrency(day.income),
      expenseLabel: day.expense === 0 ? '0 C' : `-${day.expense.toLocaleString()} C`,
      netChangeLabel: signedCurrency(day.netChange),
      closingBalanceLabel: `${day.closingBalance.toLocaleString()} C`,
    })),
  };
}

function signedCurrency(value: number): string {
  if (value === 0) return '0 C';
  return `${value > 0 ? '+' : ''}${value.toLocaleString()} C`;
}
