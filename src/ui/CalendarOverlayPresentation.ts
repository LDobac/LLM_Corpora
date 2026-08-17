import type { LoanProductId } from '../game/domain/Economy';
import { isLeapYear, type GameDate, type GameDateTime } from '../game/domain/GameTime';

export const CALENDAR_WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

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

export type CalendarEventKind = 'monthly-upkeep' | 'loan-interest' | 'loan-maturity';

export type CalendarEventPresentation =
  | {
    readonly kind: 'monthly-upkeep';
    readonly label: string;
  }
  | {
    readonly kind: 'loan-interest' | 'loan-maturity';
    readonly label: string;
    readonly loanProductId: LoanProductId;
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

export interface CalendarOverlayInput {
  readonly currentDate: GameDate | GameDateTime;
  readonly economy: {
    readonly nextMonthlyUpkeep: { readonly date: GameDate };
    readonly activeLoans: readonly {
      readonly productId: LoanProductId;
      readonly nextInterestDate: GameDate;
      readonly maturityDate: GameDate;
    }[];
  };
  readonly loanProductsById?: Readonly<Partial<Record<LoanProductId, { readonly label: string }>>>;
}

export function toggleCalendarOverlay(open: boolean): boolean {
  return !open;
}

/** Builds the current game month's compact calendar without exposing mutable domain state. */
export function createCalendarOverlayPresentation(input: CalendarOverlayInput): CalendarOverlayPresentation {
  const { year, month, day, weekday } = input.currentDate;
  const monthLength = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > monthLength) {
    throw new Error('Current game date is outside its calendar month.');
  }

  const firstDayWeekdayIndex = positiveModulo(WEEKDAY_INDEX[weekday] - (day - 1), DAYS_PER_WEEK);
  const eventsByDay = collectCurrentMonthEvents(input, year, month);
  const cells: (CalendarDayPresentation | null)[] = Array.from(
    { length: CALENDAR_WEEK_COUNT * DAYS_PER_WEEK },
    () => null,
  );

  for (let monthDay = 1; monthDay <= monthLength; monthDay += 1) {
    cells[firstDayWeekdayIndex + monthDay - 1] = {
      day: monthDay,
      isToday: monthDay === day,
      events: eventsByDay.get(monthDay) ?? [],
    };
  }

  const weeks = Array.from({ length: CALENDAR_WEEK_COUNT }, (_, weekIndex) =>
    cells.slice(weekIndex * DAYS_PER_WEEK, (weekIndex + 1) * DAYS_PER_WEEK),
  );
  return {
    titleLabel: `${year}년 ${month}월`,
    weekdayLabels: CALENDAR_WEEKDAY_LABELS,
    weeks,
  };
}

function collectCurrentMonthEvents(
  input: CalendarOverlayInput,
  year: number,
  month: number,
): ReadonlyMap<number, readonly CalendarEventPresentation[]> {
  const eventsByDay = new Map<number, CalendarEventPresentation[]>();
  const upkeepDate = input.economy.nextMonthlyUpkeep.date;
  if (isInMonth(upkeepDate, year, month)) {
    addEvent(eventsByDay, upkeepDate.day, { kind: 'monthly-upkeep', label: '고정비 납부일' });
  }

  for (const loan of input.economy.activeLoans) {
    if (!isInMonth(loan.nextInterestDate, year, month)) continue;
    addEvent(eventsByDay, loan.nextInterestDate.day, {
      kind: 'loan-interest',
      label: loanEventLabel(input, loan.productId, '이자일'),
      loanProductId: loan.productId,
    });
  }
  for (const loan of input.economy.activeLoans) {
    if (!isInMonth(loan.maturityDate, year, month)) continue;
    addEvent(eventsByDay, loan.maturityDate.day, {
      kind: 'loan-maturity',
      label: loanEventLabel(input, loan.productId, '상환일'),
      loanProductId: loan.productId,
    });
  }
  return eventsByDay;
}

function addEvent(
  eventsByDay: Map<number, CalendarEventPresentation[]>,
  day: number,
  event: CalendarEventPresentation,
): void {
  const events = eventsByDay.get(day) ?? [];
  events.push(event);
  eventsByDay.set(day, events);
}

function loanEventLabel(
  input: CalendarOverlayInput,
  productId: LoanProductId,
  suffix: '이자일' | '상환일',
): string {
  const productLabel = input.loanProductsById?.[productId]?.label.trim();
  return productLabel === undefined || productLabel === '' ? `대출 ${suffix}` : `${productLabel} ${suffix}`;
}

function isInMonth(date: GameDate, year: number, month: number): boolean {
  return date.year === year && date.month === month;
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
