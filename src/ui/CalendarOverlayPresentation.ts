import { isLoanProductId, LOAN_PRODUCT_IDS, type LoanProductId } from '../game/domain/Economy';
import {
  GAME_HOURS_PER_DAY,
  GAME_MONTHS_PER_YEAR,
  getGameDateOrdinal,
  getGameDateTimeOrdinalHours,
  getGameDaysInMonth,
  getGameWeekday,
  type GameDate,
  type GameDateTime,
} from '../game/domain/GameTime';
import { CashChangeReason } from '../game/domain/Cash';
import { GAME_TEXT } from '../game/content/GameText';

export const CALENDAR_WEEKDAY_LABELS = GAME_TEXT.calendar.weekdays;

const CALENDAR_WEEK_COUNT = 6;
const DAYS_PER_WEEK = 7;
const WEEKDAY_INDEX: Readonly<Record<GameDate['weekday'], number>> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export type CalendarEventKind = 'monthly-upkeep' | 'loan-interest' | 'loan-maturity' | 'public-demand-event';

export type CalendarEventPresentation =
  | {
    readonly kind: 'monthly-upkeep';
    readonly label: string;
  }
  | {
    readonly kind: 'loan-interest' | 'loan-maturity';
    readonly label: string;
    readonly loanProductId: LoanProductId;
  }
  | {
    readonly kind: 'public-demand-event';
    readonly label: string;
    readonly occurrenceId: string;
  };

export interface CalendarDayPresentation {
  readonly day: number;
  readonly isToday: boolean;
  readonly events: readonly CalendarEventPresentation[];
}

export interface CalendarOverlayPresentation {
  readonly titleLabel: string;
  readonly weekdayLabels: typeof CALENDAR_WEEKDAY_LABELS;
  /** Six Sunday-first rows keep the compact overlay size stable between months. */
  readonly weeks: readonly (readonly (CalendarDayPresentation | null)[])[];
}

export interface CalendarMonth {
  readonly year: number;
  readonly month: number;
}

export type CalendarLoanProductsById = Readonly<Record<LoanProductId, {
  readonly label: string;
}>>;

export interface CalendarOverlayInput {
  readonly currentDate: GameDate | GameDateTime;
  readonly displayedMonth?: CalendarMonth;
  readonly economy: {
    readonly nextMonthlyUpkeep: { readonly date: GameDate };
    readonly activeLoans: readonly {
      readonly productId: LoanProductId;
      readonly interestAccrualStartDate: GameDate;
      readonly nextInterestDate: GameDate;
      readonly maturityDate: GameDate;
    }[];
  };
  readonly financeHistory?: readonly {
    readonly date: GameDate;
    readonly entries: readonly {
      readonly reason: CashChangeReason;
      readonly contentId?: string;
    }[];
  }[];
  readonly loanProductsById: CalendarLoanProductsById;
  readonly publicDemandEvents?: readonly {
    readonly occurrenceId: string;
    readonly definitionId: string;
    readonly label: string;
    readonly startedAt: GameDateTime;
    readonly endsAt: GameDateTime;
  }[];
}

export function toggleCalendarOverlay(open: boolean): boolean {
  return !open;
}

export function moveCalendarMonth(month: CalendarMonth, offset: number): CalendarMonth {
  validateCalendarMonth(month);
  if (!Number.isInteger(offset)) throw new Error('Calendar month offset must be an integer.');
  const zeroBasedMonth = month.year * GAME_MONTHS_PER_YEAR + month.month - 1 + offset;
  return {
    year: Math.floor(zeroBasedMonth / GAME_MONTHS_PER_YEAR),
    month: positiveModulo(zeroBasedMonth, GAME_MONTHS_PER_YEAR) + 1,
  };
}

export function createCalendarLoanProductsById(
  products: readonly { readonly id: string; readonly label: string }[],
): CalendarLoanProductsById {
  const result: Partial<Record<LoanProductId, { readonly label: string }>> = {};
  for (const product of products) {
    if (!isLoanProductId(product.id)) throw new Error(`Calendar received unknown loan product '${product.id}'.`);
    if (result[product.id] !== undefined) throw new Error(`Calendar received duplicate loan product '${product.id}'.`);
    result[product.id] = Object.freeze({ label: product.label });
  }
  validateLoanProductsById(result as CalendarLoanProductsById);
  return Object.freeze(result as CalendarLoanProductsById);
}

/** Builds a compact viewed month without exposing mutable domain state. */
export function createCalendarOverlayPresentation(input: CalendarOverlayInput): CalendarOverlayPresentation {
  validateLoanProductsById(input.loanProductsById);
  validateLoanReferences(input);
  const { day } = input.currentDate;
  const { year, month } = input.displayedMonth ?? input.currentDate;
  validateCalendarMonth({ year, month });
  const monthLength = getGameDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > getGameDaysInMonth(input.currentDate.year, input.currentDate.month)) {
    throw new Error('Current game date is outside its calendar month.');
  }

  const firstDayWeekdayIndex = WEEKDAY_INDEX[getGameWeekday(year, month, 1)];
  const eventsByDay = collectDisplayedMonthEvents(input, year, month);
  const cells: (CalendarDayPresentation | null)[] = Array.from(
    { length: CALENDAR_WEEK_COUNT * DAYS_PER_WEEK },
    () => null,
  );

  for (let monthDay = 1; monthDay <= monthLength; monthDay += 1) {
    cells[firstDayWeekdayIndex + monthDay - 1] = {
      day: monthDay,
      isToday: year === input.currentDate.year && month === input.currentDate.month && monthDay === day,
      events: eventsByDay.get(monthDay) ?? [],
    };
  }

  const weeks = Array.from({ length: CALENDAR_WEEK_COUNT }, (_, weekIndex) =>
    cells.slice(weekIndex * DAYS_PER_WEEK, (weekIndex + 1) * DAYS_PER_WEEK),
  );
  return {
    titleLabel: GAME_TEXT.calendar.title(year, month),
    weekdayLabels: CALENDAR_WEEKDAY_LABELS,
    weeks,
  };
}

function collectDisplayedMonthEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
): ReadonlyMap<number, readonly CalendarEventPresentation[]> {
  const eventsByDay = new Map<number, CalendarEventPresentation[]>();
  const displayedMonthIndex = toMonthIndex({ year, month });
  const nextUpkeepMonthIndex = toMonthIndex(input.economy.nextMonthlyUpkeep.date);
  if (displayedMonthIndex >= nextUpkeepMonthIndex) {
    const upkeepDay = displayedMonthIndex === nextUpkeepMonthIndex
      ? input.economy.nextMonthlyUpkeep.date.day
      : firstFridayDay(year, month);
    addUniqueEvent(eventsByDay, upkeepDay, {
      kind: 'monthly-upkeep',
      label: GAME_TEXT.calendar.monthlyUpkeep,
    });
  }

  collectLoanScheduleHistoryEvents(input, year, month, eventsByDay);
  collectHistoricalEvents(input, year, month, eventsByDay);
  collectPublicDemandEvents(input, year, month, eventsByDay);

  for (const loan of input.economy.activeLoans) {
    addScheduledLoanInterestEvent(
      input,
      loan.productId,
      loan.interestAccrualStartDate,
      loan.maturityDate,
      year,
      month,
      eventsByDay,
    );
    if (!isInMonth(loan.maturityDate, year, month)) continue;
    addUniqueEvent(eventsByDay, loan.maturityDate.day, {
      kind: 'loan-maturity',
      label: loanEventLabel(input, loan.productId, 'loan-maturity'),
      loanProductId: loan.productId,
    });
  }
  return eventsByDay;
}

function collectPublicDemandEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
  eventsByDay: Map<number, CalendarEventPresentation[]>,
): void {
  const monthLength = getGameDaysInMonth(year, month);
  for (const event of input.publicDemandEvents ?? []) {
    const eventStart = dateTimeOrder(event.startedAt);
    const eventEnd = dateTimeOrder(event.endsAt);
    for (let day = 1; day <= monthLength; day += 1) {
      const dayStart = dateTimeOrder({ year, month, day, hour: 0 });
      const dayEnd = dayStart + GAME_HOURS_PER_DAY;
      if (eventStart >= dayEnd || eventEnd <= dayStart) continue;
      addUniqueEvent(eventsByDay, day, {
        kind: 'public-demand-event',
        label: event.label,
        occurrenceId: event.occurrenceId,
      });
    }
  }
}

function collectLoanScheduleHistoryEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
  eventsByDay: Map<number, CalendarEventPresentation[]>,
): void {
  const openedByProduct = new Map<LoanProductId, GameDate>();
  const history = [...(input.financeHistory ?? [])].sort((left, right) => dateOrder(left.date) - dateOrder(right.date));
  for (const summary of history) {
    for (const entry of summary.entries) {
      if (entry.reason !== CashChangeReason.LoanDisbursement && entry.reason !== CashChangeReason.LoanRepayment) continue;
      const productId = requireLoanProductId(entry.contentId, `Loan ledger entry '${entry.reason}'`);
      if (entry.reason === CashChangeReason.LoanDisbursement) {
        openedByProduct.set(productId, summary.date);
        continue;
      }
      const openedDate = openedByProduct.get(productId);
      openedByProduct.delete(productId);
      if (openedDate === undefined) throw new Error(`Loan repayment '${productId}' has no matching disbursement.`);
      addScheduledLoanInterestEvent(input, productId, openedDate, summary.date, year, month, eventsByDay);
    }
  }

  for (const [productId, openedDate] of openedByProduct) {
    const activeLoan = input.economy.activeLoans.find((loan) => loan.productId === productId);
    if (activeLoan === undefined) throw new Error(`Loan disbursement '${productId}' has no repayment or active loan.`);
    addScheduledLoanInterestEvent(
      input,
      productId,
      openedDate,
      activeLoan.maturityDate,
      year,
      month,
      eventsByDay,
    );
  }
}

function addScheduledLoanInterestEvent(
  input: CalendarOverlayInput,
  productId: LoanProductId,
  accrualStartDate: GameDate,
  scheduleEndDate: GameDate,
  year: number,
  month: number,
  eventsByDay: Map<number, CalendarEventPresentation[]>,
): void {
  const interestDay = firstFridayDay(year, month);
  const scheduledDate = { year, month, day: interestDay };
  if (!isAfter(scheduledDate, accrualStartDate) || isAfter(scheduledDate, scheduleEndDate)) return;
  addUniqueEvent(eventsByDay, interestDay, {
    kind: 'loan-interest',
    label: loanEventLabel(input, productId, 'loan-interest'),
    loanProductId: productId,
  });
}

function collectHistoricalEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
  eventsByDay: Map<number, CalendarEventPresentation[]>,
): void {
  for (const day of input.financeHistory ?? []) {
    if (!isInMonth(day.date, year, month)) continue;
    for (const entry of day.entries) {
      if (entry.reason === CashChangeReason.MonthlyUpkeep) {
        addUniqueEvent(eventsByDay, day.date.day, {
          kind: 'monthly-upkeep',
          label: GAME_TEXT.calendar.monthlyUpkeep,
        });
        continue;
      }
      if (entry.reason !== CashChangeReason.LoanInterest && entry.reason !== CashChangeReason.LoanRepayment) continue;
      const productId = requireLoanProductId(entry.contentId, `Loan ledger entry '${entry.reason}'`);
      if (entry.reason === CashChangeReason.LoanInterest) {
        addUniqueEvent(eventsByDay, day.date.day, {
          kind: 'loan-interest',
          label: loanEventLabel(input, productId, 'loan-interest'),
          loanProductId: productId,
        });
      }
      if (entry.reason === CashChangeReason.LoanRepayment) {
        addUniqueEvent(eventsByDay, day.date.day, {
          kind: 'loan-maturity',
          label: loanEventLabel(input, productId, 'loan-maturity'),
          loanProductId: productId,
        });
      }
    }
  }
}

function addUniqueEvent(
  eventsByDay: Map<number, CalendarEventPresentation[]>,
  day: number,
  event: CalendarEventPresentation,
): void {
  const events = eventsByDay.get(day) ?? [];
  if (events.some((candidate) => eventKey(candidate) === eventKey(event))) return;
  events.push(event);
  eventsByDay.set(day, events);
}

function eventKey(event: CalendarEventPresentation): string {
  if (event.kind === 'monthly-upkeep') return event.kind;
  if (event.kind === 'public-demand-event') return `${event.kind}:${event.occurrenceId}`;
  return `${event.kind}:${event.loanProductId}`;
}

function loanEventLabel(
  input: CalendarOverlayInput,
  productId: LoanProductId,
  kind: Extract<CalendarEventKind, 'loan-interest' | 'loan-maturity'>,
): string {
  const product = input.loanProductsById[productId];
  if (product === undefined || product.label.trim() === '') {
    throw new Error(`Calendar loan product '${productId}' requires a nonblank label.`);
  }
  return kind === 'loan-interest'
    ? GAME_TEXT.calendar.loanInterestEvent(product.label)
    : GAME_TEXT.calendar.loanMaturityEvent(product.label);
}

function isInMonth(date: GameDate, year: number, month: number): boolean {
  return date.year === year && date.month === month;
}

function validateLoanProductsById(products: CalendarLoanProductsById | undefined): void {
  for (const productId of LOAN_PRODUCT_IDS) {
    const label = products?.[productId]?.label;
    if (typeof label !== 'string' || label.trim() === '') {
      throw new Error(`Calendar loan product '${productId}' requires a nonblank label.`);
    }
  }
}

function validateLoanReferences(input: CalendarOverlayInput): void {
  for (const loan of input.economy.activeLoans) {
    requireLoanProductId(loan.productId, 'Active loan');
  }
  for (const day of input.financeHistory ?? []) {
    for (const entry of day.entries) {
      if (!isLoanLedgerReason(entry.reason)) continue;
      requireLoanProductId(entry.contentId, `Loan ledger entry '${entry.reason}'`);
    }
  }
}

function isLoanLedgerReason(reason: CashChangeReason): boolean {
  return reason === CashChangeReason.LoanDisbursement
    || reason === CashChangeReason.LoanInterest
    || reason === CashChangeReason.LoanRepayment;
}

function requireLoanProductId(value: unknown, referenceLabel: string): LoanProductId {
  if (!isLoanProductId(value)) {
    throw new Error(`${referenceLabel} references unknown product '${String(value)}'.`);
  }
  return value;
}

function firstFridayDay(year: number, month: number): number {
  return positiveModulo(WEEKDAY_INDEX.friday - WEEKDAY_INDEX[getGameWeekday(year, month, 1)], DAYS_PER_WEEK) + 1;
}

function toMonthIndex(month: Pick<GameDate, 'year' | 'month'>): number {
  return month.year * GAME_MONTHS_PER_YEAR + month.month - 1;
}

function dateOrder(date: Pick<GameDate, 'year' | 'month' | 'day'>): number {
  return getGameDateOrdinal(date);
}

function isAfter(
  left: Pick<GameDate, 'year' | 'month' | 'day'>,
  right: Pick<GameDate, 'year' | 'month' | 'day'>,
): boolean {
  return dateOrder(left) > dateOrder(right);
}

function dateTimeOrder(date: Pick<GameDateTime, 'year' | 'month' | 'day' | 'hour'>): number {
  return getGameDateTimeOrdinalHours(date);
}

function validateCalendarMonth(month: CalendarMonth): void {
  if (!Number.isInteger(month.year) || !Number.isInteger(month.month) || month.month < 1 || month.month > GAME_MONTHS_PER_YEAR) {
    throw new Error('Calendar has an invalid viewed month.');
  }
}

function positiveModulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}
