import {
  CashChangeReason,
  type DailyCashSummary,
} from '../game/domain/Cash';
import type { MonthlyScheduledPayment } from '../game/domain/Economy';
import type { GameDate } from '../game/domain/GameTime';

export interface CashStatusInteractionState {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
  /** Explicit disclosure state for touch and keyboard input. */
  readonly detailsExpanded: boolean;
}

export type CashStatusInteractionEvent =
  | { readonly type: 'hover-enter' | 'hover-leave'; readonly target: 'base' | 'details' }
  | { readonly type: 'toggle-details' | 'dismiss-details' };

export interface CashStatusBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CashStatusPointerTargets {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
}

export interface CashStatusPresentationInput {
  readonly cash: number;
  readonly currentDate: GameDate;
  readonly financeHistory: readonly DailyCashSummary[];
  readonly nextScheduledPayment: {
    readonly date: GameDate;
    readonly daysUntilDue: number;
    readonly amount: MonthlyScheduledPayment;
  };
  readonly interaction: CashStatusInteractionState;
}

export interface CashStatusTransactionRowPresentation {
  readonly reason: CashChangeReason;
  readonly label: string;
  readonly value: string;
}

const CASH_REASON_LABELS: Readonly<Record<CashChangeReason, string>> = {
  [CashChangeReason.GeneralCustomerRevenue]: '일반 고객 매출',
  [CashChangeReason.Research]: '연구',
  [CashChangeReason.Purchase]: '장비 구매',
  [CashChangeReason.Hiring]: '연구원 채용',
  [CashChangeReason.Campaign]: '홍보',
  [CashChangeReason.FacilityContract]: '시설 계약',
  [CashChangeReason.EquipmentSale]: '장비 판매',
  [CashChangeReason.ContractReward]: '기타 수입',
  [CashChangeReason.MonthlyUpkeep]: '정기 유지비',
  [CashChangeReason.LoanDisbursement]: '대출 실행',
  [CashChangeReason.LoanInterest]: '대출 이자',
  [CashChangeReason.LoanRepayment]: '대출 상환',
  [CashChangeReason.DeveloperCheat]: '개발 보정',
};

export function createCashStatusInteractionState(): CashStatusInteractionState {
  return { baseHovered: false, detailsHovered: false, detailsExpanded: false };
}

export function isCashStatusDetailsVisible(interaction: CashStatusInteractionState): boolean {
  return interaction.baseHovered || interaction.detailsHovered || interaction.detailsExpanded;
}

export function updateCashStatusInteractionState(
  state: CashStatusInteractionState,
  event: CashStatusInteractionEvent,
): CashStatusInteractionState {
  switch (event.type) {
    case 'hover-enter':
    case 'hover-leave': {
      const hovered = event.type === 'hover-enter';
      return event.target === 'base'
        ? { ...state, baseHovered: hovered }
        : { ...state, detailsHovered: hovered };
    }
    case 'toggle-details':
      return { ...state, detailsExpanded: !state.detailsExpanded };
    case 'dismiss-details':
      return createCashStatusInteractionState();
  }
}

export function getCashStatusPointerTargets(
  point: { readonly x: number; readonly y: number },
  bounds: { readonly base: CashStatusBounds; readonly details: CashStatusBounds },
  detailsVisible: boolean,
): CashStatusPointerTargets {
  const baseHovered = isPointInsideBounds(point, bounds.base);
  if (!detailsVisible || baseHovered) return { baseHovered, detailsHovered: false };
  const bridge = getVerticalBridge(bounds.base, bounds.details);
  return {
    baseHovered,
    detailsHovered: isPointInsideBounds(point, bounds.details)
      || (bridge !== null && isPointInsideBounds(point, bridge)),
  };
}

export function createCashStatusPresentation(input: CashStatusPresentationInput) {
  const current = input.financeHistory.find((summary) => isSameDate(summary.date, input.currentDate));
  const entries = current?.entries ?? [];
  const incomeRows = createTransactionRows(entries.filter((entry) => entry.amount > 0));
  const expenseRows = createTransactionRows(entries.filter((entry) => entry.amount < 0));
  const income = current?.income ?? 0;
  const expense = current?.expense ?? 0;
  const netChange = current?.netChange ?? 0;
  const upkeep = input.nextScheduledPayment;

  return {
    workspace: 'overview' as const,
    base: {
      label: '자금' as const,
      value: `${formatAmount(input.cash)} C`,
      accessibleLabel: `자금 ${formatAmount(input.cash)} C, 재정 열기`,
    },
    detailsVisible: isCashStatusDetailsVisible(input.interaction),
    title: '자금 흐름' as const,
    summary: {
      income: `${formatAmount(income)} C`,
      expense: `${formatAmount(expense)} C`,
      netChange: `${netChange > 0 ? '+' : ''}${formatAmount(netChange)} C`,
    },
    incomeRows,
    expenseRows,
    upkeep: {
      dateLabel: formatDate(upkeep.date),
      total: `${formatAmount(upkeep.amount.total)} C`,
      rows: [
        { id: 'facility-rent' as const, label: '시설 월세', value: `${formatAmount(upkeep.amount.facilityRent)} C` },
        { id: 'server-electricity' as const, label: '서버 전력비', value: `${formatAmount(upkeep.amount.serverElectricity)} C` },
        { id: 'researcher-salaries' as const, label: '연구원 급여', value: `${formatAmount(upkeep.amount.researcherSalaries)} C` },
        { id: 'loan-interest' as const, label: '대출 이자', value: `${formatAmount(upkeep.amount.loanInterest)} C` },
      ],
    },
  } as const;
}

function createTransactionRows(
  entries: readonly DailyCashSummary['entries'][number][],
): readonly CashStatusTransactionRowPresentation[] {
  const totals = new Map<CashChangeReason, number>();
  for (const entry of entries) totals.set(entry.reason, (totals.get(entry.reason) ?? 0) + entry.amount);
  return [...totals].map(([reason, amount]) => ({
    reason,
    label: CASH_REASON_LABELS[reason],
    value: `${amount > 0 ? '+' : ''}${formatAmount(amount)} C`,
  }));
}

function getVerticalBridge(first: CashStatusBounds, second: CashStatusBounds): CashStatusBounds | null {
  const upper = first.y <= second.y ? first : second;
  const lower = upper === first ? second : first;
  const upperBottom = upper.y + upper.height;
  const height = lower.y - upperBottom;
  const left = Math.max(first.x, second.x);
  const right = Math.min(first.x + first.width, second.x + second.width);
  return height < 0 || right < left ? null : { x: left, y: upperBottom, width: right - left, height };
}

function isPointInsideBounds(point: { readonly x: number; readonly y: number }, bounds: CashStatusBounds): boolean {
  return point.x >= bounds.x
    && point.x <= bounds.x + bounds.width
    && point.y >= bounds.y
    && point.y <= bounds.y + bounds.height;
}

function isSameDate(left: GameDate, right: GameDate): boolean {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}

function formatDate(date: GameDate): string {
  return `${date.year}.${String(date.month).padStart(2, '0')}.${String(date.day).padStart(2, '0')}`;
}
