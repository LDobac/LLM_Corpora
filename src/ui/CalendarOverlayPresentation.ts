import type { LoanProductId } from '../game/domain/Economy';
import { isLeapYear, type GameDate, type GameDateTime } from '../game/domain/GameTime';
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

export interface CalendarOverlayInput {
  readonly currentDate: GameDate | GameDateTime;
  readonly displayedMonth?: CalendarMonth;
  readonly economy: {
    readonly nextMonthlyUpkeep: { readonly date: GameDate };
    readonly activeLoans: readonly {
      readonly productId: LoanProductId;
      readonly billingDay?: number;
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
  readonly loanProductsById?: Readonly<Partial<Record<LoanProductId, {
    readonly label: string;
    readonly termMonths?: number;
  }>>>;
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
  const zeroBasedMonth = month.year * 12 + month.month - 1 + offset;
  return {
    year: Math.floor(zeroBasedMonth / 12),
    month: positiveModulo(zeroBasedMonth, 12) + 1,
  };
}

/** Builds a compact viewed month without exposing mutable domain state. */
export function createCalendarOverlayPresentation(input: CalendarOverlayInput): CalendarOverlayPresentation {
  const { day } = input.currentDate;
  const { year, month } = input.displayedMonth ?? input.currentDate;
  validateCalendarMonth({ year, month });
  const monthLength = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > getDaysInMonth(input.currentDate.year, input.currentDate.month)) {
    throw new Error('Current game date is outside its calendar month.');
  }

  const firstDayWeekdayIndex = weekdayIndexForDate(year, month, 1);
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

  collectClosedLoanScheduleEvents(input, year, month, eventsByDay);
  collectHistoricalEvents(input, year, month, eventsByDay);
  collectPublicDemandEvents(input, year, month, eventsByDay);

  for (const loan of input.economy.activeLoans) {
    const product = input.loanProductsById?.[loan.productId];
    const billingDay = loan.billingDay ?? loan.nextInterestDate.day;
    const termMonths = product?.termMonths;
    const firstInterestMonthIndex = termMonths === undefined
      ? toMonthIndex(loan.nextInterestDate)
      : toMonthIndex(loan.maturityDate) - termMonths + 1;
    if (
      displayedMonthIndex >= firstInterestMonthIndex &&
      displayedMonthIndex <= toMonthIndex(loan.maturityDate)
    ) {
      addUniqueEvent(eventsByDay, Math.min(billingDay, getDaysInMonth(year, month)), {
        kind: 'loan-interest',
        label: loanEventLabel(input, loan.productId, '이자일'),
        loanProductId: loan.productId,
      });
    }
    if (!isInMonth(loan.maturityDate, year, month)) continue;
    addUniqueEvent(eventsByDay, loan.maturityDate.day, {
      kind: 'loan-maturity',
      label: loanEventLabel(input, loan.productId, '상환일'),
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
  const monthLength = getDaysInMonth(year, month);
  for (const event of input.publicDemandEvents ?? []) {
    const eventStart = dateTimeOrder(event.startedAt);
    const eventEnd = dateTimeOrder(event.endsAt);
    for (let day = 1; day <= monthLength; day += 1) {
      const dayStart = dateTimeOrder({ year, month, day, hour: 0 });
      const dayEnd = dayStart + 24;
      if (eventStart >= dayEnd || eventEnd <= dayStart) continue;
      addUniqueEvent(eventsByDay, day, {
        kind: 'public-demand-event',
        label: event.label,
        occurrenceId: event.occurrenceId,
      });
    }
  }
}

function collectClosedLoanScheduleEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
  eventsByDay: Map<number, CalendarEventPresentation[]>,
): void {
  const displayedMonthIndex = toMonthIndex({ year, month });
  const openedByProduct = new Map<LoanProductId, GameDate>();
  const history = [...(input.financeHistory ?? [])].sort((left, right) => dateOrder(left.date) - dateOrder(right.date));
  for (const summary of history) {
    for (const entry of summary.entries) {
      const productId = toLoanProductId(entry.contentId);
      if (productId === null) continue;
      if (entry.reason === CashChangeReason.LoanDisbursement) {
        openedByProduct.set(productId, summary.date);
        continue;
      }
      if (entry.reason !== CashChangeReason.LoanRepayment) continue;
      const openedDate = openedByProduct.get(productId);
      openedByProduct.delete(productId);
      if (openedDate === undefined) continue;
      const interestDay = Math.min(openedDate.day, getDaysInMonth(year, month));
      const firstInterestMonthIndex = toMonthIndex(openedDate) + 1;
      const repaymentMonthIndex = toMonthIndex(summary.date);
      const occursBeforeRepayment = displayedMonthIndex < repaymentMonthIndex
        || displayedMonthIndex === repaymentMonthIndex && interestDay <= summary.date.day;
      if (displayedMonthIndex < firstInterestMonthIndex || !occursBeforeRepayment) continue;
      addUniqueEvent(eventsByDay, interestDay, {
        kind: 'loan-interest',
        label: loanEventLabel(input, productId, '이자일'),
        loanProductId: productId,
      });
    }
  }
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
      const productId = toLoanProductId(entry.contentId);
      if (productId === null) continue;
      if (entry.reason === CashChangeReason.LoanInterest) {
        addUniqueEvent(eventsByDay, day.date.day, {
          kind: 'loan-interest',
          label: loanEventLabel(input, productId, '이자일'),
          loanProductId: productId,
        });
      }
      if (entry.reason === CashChangeReason.LoanRepayment) {
        addUniqueEvent(eventsByDay, day.date.day, {
          kind: 'loan-maturity',
          label: loanEventLabel(input, productId, '상환일'),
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
  suffix: '이자일' | '상환일',
): string {
  const productLabel = input.loanProductsById?.[productId]?.label.trim();
  return GAME_TEXT.calendar.loanEvent(productLabel, suffix);
}

function isInMonth(date: GameDate, year: number, month: number): boolean {
  return date.year === year && date.month === month;
}

function toLoanProductId(value: string | undefined): LoanProductId | null {
  return value === 'small' || value === 'medium' || value === 'large' ? value : null;
}

function firstFridayDay(year: number, month: number): number {
  return positiveModulo(WEEKDAY_INDEX.friday - weekdayIndexForDate(year, month, 1), DAYS_PER_WEEK) + 1;
}

function weekdayIndexForDate(year: number, month: number, day: number): number {
  const previousYear = year - 1;
  const daysBeforeYear = previousYear * 365
    + Math.floor(previousYear / 4)
    - Math.floor(previousYear / 100)
    + Math.floor(previousYear / 400);
  let daysBeforeMonth = 0;
  for (let priorMonth = 1; priorMonth < month; priorMonth += 1) {
    daysBeforeMonth += getDaysInMonth(year, priorMonth);
  }
  return positiveModulo(daysBeforeYear + daysBeforeMonth + day, DAYS_PER_WEEK);
}

function toMonthIndex(month: Pick<GameDate, 'year' | 'month'>): number {
  return month.year * 12 + month.month - 1;
}

function dateOrder(date: GameDate): number {
  return toMonthIndex(date) * 32 + date.day;
}

function dateTimeOrder(date: Pick<GameDateTime, 'year' | 'month' | 'day' | 'hour'>): number {
  const previousYear = date.year - 1;
  let days = previousYear * 365
    + Math.floor(previousYear / 4)
    - Math.floor(previousYear / 100)
    + Math.floor(previousYear / 400);
  for (let priorMonth = 1; priorMonth < date.month; priorMonth += 1) {
    days += getDaysInMonth(date.year, priorMonth);
  }
  return (days + date.day - 1) * 24 + date.hour;
}

function validateCalendarMonth(month: CalendarMonth): void {
  if (!Number.isInteger(month.year) || !Number.isInteger(month.month) || month.month < 1 || month.month > 12) {
    throw new Error('Calendar has an invalid viewed month.');
  }
}

function getDaysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('Current game date has an invalid calendar month.');
  }
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function positiveModulo(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}
