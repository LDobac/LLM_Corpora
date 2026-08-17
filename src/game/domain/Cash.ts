import type { GameDate } from './GameTime';
import { getContentCost, type CostCatalog } from './CostCatalog';

export enum CashChangeReason {
  GeneralCustomerRevenue = 'general-customer-revenue',
  Research = 'research',
  Purchase = 'purchase',
  Hiring = 'hiring',
  Campaign = 'campaign',
  FacilityContract = 'facility-contract',
  EquipmentSale = 'equipment-sale',
  ContractReward = 'contract-reward',
  MonthlyUpkeep = 'monthly-upkeep',
  LoanDisbursement = 'loan-disbursement',
  LoanInterest = 'loan-interest',
  LoanRepayment = 'loan-repayment',
  DeveloperCheat = 'developer-cheat',
}

export type CashIncomeReason =
  | CashChangeReason.GeneralCustomerRevenue
  | CashChangeReason.EquipmentSale
  | CashChangeReason.ContractReward
  | CashChangeReason.LoanDisbursement
  | CashChangeReason.DeveloperCheat;

export type CashExpenseReason =
  | CashChangeReason.Research
  | CashChangeReason.Purchase
  | CashChangeReason.Hiring
  | CashChangeReason.Campaign
  | CashChangeReason.FacilityContract
  | CashChangeReason.MonthlyUpkeep
  | CashChangeReason.LoanInterest
  | CashChangeReason.LoanRepayment;

export type CashChangeDetails = Readonly<Record<string, string | number | boolean>>;

export interface DailyCashHistoryEntry {
  readonly date: GameDate;
  readonly amount: number;
  readonly balanceAfter: number;
  readonly reason: CashChangeReason;
  readonly contentId?: string;
  readonly details?: CashChangeDetails;
}

export interface CashState {
  readonly current: number;
  readonly history: readonly DailyCashHistoryEntry[];
}

export interface DailyCashSummary {
  readonly date: GameDate;
  readonly openingBalance: number;
  readonly income: number;
  /** Positive expense magnitude for display and comparison. */
  readonly expense: number;
  readonly netChange: number;
  readonly closingBalance: number;
  readonly entries: readonly DailyCashHistoryEntry[];
}

interface CashChange {
  readonly date: GameDate;
  readonly amount: number;
  readonly reason: CashChangeReason;
  readonly contentId?: string;
  readonly details?: CashChangeDetails;
}

export interface ContentExpense {
  readonly date: GameDate;
  readonly reason: CashExpenseReason;
  readonly contentId: string;
  readonly details?: CashChangeDetails;
}

export interface CashIncome {
  readonly date: GameDate;
  readonly amount: number;
  readonly reason: CashIncomeReason;
  readonly contentId?: string;
  readonly details?: CashChangeDetails;
}

export interface CashExpense {
  readonly date: GameDate;
  readonly amount: number;
  readonly reason: CashExpenseReason;
  readonly contentId?: string;
  readonly details?: CashChangeDetails;
}

export type CashExpenseResult =
  | { readonly status: 'success'; readonly cash: CashState }
  | {
      readonly status: 'rejected';
      readonly reason: 'insufficient-cash';
      readonly cash: CashState;
    };

export type ContentExpenseResult =
  | CashExpenseResult
  | {
      readonly status: 'rejected';
      readonly reason: 'unknown-content-cost';
      readonly cash: CashState;
    };

export function createCashState(current: number): CashState {
  if (!Number.isFinite(current) || current < 0) {
    throw new Error('Cash must be a non-negative finite number.');
  }

  return { current, history: [] };
}

/**
 * Groups transaction evidence into chronological daily balance summaries.
 * The current date is always present so a new company has a stable first point.
 */
export function getDailyCashSummaries(cash: CashState, currentDate: GameDate): readonly DailyCashSummary[] {
  const grouped = new Map<string, { date: GameDate; entries: DailyCashHistoryEntry[] }>();
  for (const entry of cash.history) {
    const key = dateKey(entry.date);
    const group = grouped.get(key) ?? { date: entry.date, entries: [] };
    group.entries.push(entry);
    grouped.set(key, group);
  }
  const currentDateKey = dateKey(currentDate);
  if (!grouped.has(currentDateKey)) grouped.set(currentDateKey, { date: currentDate, entries: [] });

  const openingCash = cash.current - cash.history.reduce((total, entry) => total + entry.amount, 0);
  let runningBalance = openingCash;
  return [...grouped.values()]
    .sort((left, right) => dateOrder(left.date) - dateOrder(right.date))
    .map((group) => {
      const income = group.entries.reduce((total, entry) => total + Math.max(0, entry.amount), 0);
      const expense = group.entries.reduce((total, entry) => total + Math.max(0, -entry.amount), 0);
      const netChange = income - expense;
      const openingBalance = runningBalance;
      runningBalance += netChange;
      return {
        date: group.date,
        openingBalance,
        income,
        expense,
        netChange,
        closingBalance: runningBalance,
        entries: group.entries,
      };
    });
}

/**
 * Stores one indefinitely retained history entry per date, reason, and content.
 * Repeated changes with the same key are added to that entry's daily total.
 */
/** Records successful income only; player-initiated expenses use attemptCashExpense. */
export function recordCashIncome(cash: CashState, income: CashIncome): CashState {
  if (!Number.isFinite(income.amount) || income.amount <= 0) {
    throw new Error('Cash income must be a positive finite number.');
  }

  return recordCashChange(cash, income);
}

/** The mandatory affordability boundary for every player-initiated expense. */
export function attemptCashExpense(
  cash: CashState,
  expense: CashExpense,
): CashExpenseResult {
  if (!Number.isFinite(expense.amount) || expense.amount <= 0) {
    throw new Error('Cash expense must be a positive finite number.');
  }
  if (cash.current < expense.amount) {
    return { status: 'rejected', reason: 'insufficient-cash', cash };
  }

  return {
    status: 'success',
    cash: recordCashChange(cash, { ...expense, amount: -expense.amount }),
  };
}

function recordCashChange(cash: CashState, change: CashChange): CashState {
  if (!Number.isFinite(change.amount)) {
    throw new Error('Cash change must be finite.');
  }
  if (change.amount === 0) {
    return cash;
  }

  const current = cash.current + change.amount;
  const matchingEntryIndex = cash.history.findIndex(
    (entry) =>
      isSameDate(entry.date, change.date) &&
      entry.reason === change.reason &&
      entry.contentId === change.contentId,
  );

  if (matchingEntryIndex === -1) {
    return {
      current,
      history: [
        ...cash.history,
        {
          date: change.date,
          amount: change.amount,
          balanceAfter: current,
          reason: change.reason,
          ...(change.contentId === undefined ? {} : { contentId: change.contentId }),
          ...(change.details === undefined ? {} : { details: change.details }),
        },
      ],
    };
  }

  return {
    current,
    history: cash.history.map((entry, index) =>
      index === matchingEntryIndex
        ? {
            ...entry,
            amount: entry.amount + change.amount,
            balanceAfter: current,
            ...(change.details === undefined ? {} : { details: change.details }),
          }
        : entry,
    ),
  };
}

export function attemptContentExpense(
  cash: CashState,
  catalog: CostCatalog,
  expense: ContentExpense,
): ContentExpenseResult {
  const cost = getContentCost(catalog, expense.contentId);

  if (cost === undefined) {
    return { status: 'rejected', reason: 'unknown-content-cost', cash };
  }
  return attemptCashExpense(cash, { ...expense, amount: cost });
}

function isSameDate(left: GameDate, right: GameDate): boolean {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}

function dateKey(date: GameDate): string {
  return `${date.year}-${date.month}-${date.day}`;
}

function dateOrder(date: GameDate): number {
  return date.year * 10_000 + date.month * 100 + date.day;
}
