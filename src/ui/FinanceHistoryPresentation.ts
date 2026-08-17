import { CashChangeReason, type DailyCashSummary } from '../game/domain/Cash';
import { createDailyHistoryChart, type DailyHistoryChartPresentation } from './DailyHistoryPresentation';

export interface FinanceHistoryRowPresentation {
  readonly dateLabel: string;
  readonly incomeLabel: string;
  readonly expenseLabel: string;
  readonly netChangeLabel: string;
  readonly closingBalanceLabel: string;
  readonly reasonLabels: readonly string[];
}

export interface FinanceHistoryPresentation {
  readonly chart: DailyHistoryChartPresentation;
  readonly averageAbsoluteDailyChange: number;
  readonly largestAbsoluteDailyChange: number;
  readonly rows: readonly FinanceHistoryRowPresentation[];
}

const CASH_CHANGE_REASON_LABELS: Readonly<Record<CashChangeReason, string>> = {
  [CashChangeReason.GeneralCustomerRevenue]: '일반 고객 매출',
  [CashChangeReason.Research]: '연구',
  [CashChangeReason.Purchase]: '장비 구매',
  [CashChangeReason.Hiring]: '연구원 고용',
  [CashChangeReason.Campaign]: '프로모션',
  [CashChangeReason.FacilityContract]: '시설 계약',
  [CashChangeReason.EquipmentSale]: '장비 판매',
  [CashChangeReason.ContractReward]: '기업 계약 보상',
  [CashChangeReason.MonthlyUpkeep]: '정기 유지비',
  [CashChangeReason.LoanDisbursement]: '대출 실행',
  [CashChangeReason.LoanInterest]: '대출 이자',
  [CashChangeReason.LoanRepayment]: '대출 상환',
  [CashChangeReason.DeveloperCheat]: '개발 도구',
};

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
      reasonLabels: [...new Set(day.entries.map((entry) => getCashChangeReasonLabel(entry.reason)))],
    })),
  };
}

export function getCashChangeReasonLabel(reason: CashChangeReason): string {
  return CASH_CHANGE_REASON_LABELS[reason];
}

function signedCurrency(value: number): string {
  if (value === 0) return '0 C';
  return `${value > 0 ? '+' : ''}${value.toLocaleString()} C`;
}
