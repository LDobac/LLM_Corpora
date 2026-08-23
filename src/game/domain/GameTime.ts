export const REAL_MILLISECONDS_PER_GAME_DAY_AT_SPEED_ONE = 30_000;
export const GAME_HOURS_PER_DAY = 24;
export const GAME_HOURS_PER_SIMULATION_TICK = 1;
const NANOSECONDS_PER_MILLISECOND = 1_000_000;
const REAL_NANOSECONDS_PER_GAME_HOUR_AT_SPEED_ONE =
  (REAL_MILLISECONDS_PER_GAME_DAY_AT_SPEED_ONE * NANOSECONDS_PER_MILLISECOND) / GAME_HOURS_PER_DAY;

const START_DATE = { year: 2026, month: 1, day: 3 } as const;
export const GAME_MONTHS_PER_YEAR = 12;
const FIRST_DAY_OF_MONTH = 1;
const FIRST_FRIDAY_LATEST_DAY = 7;
const FEBRUARY_MONTH = 2;
const FEBRUARY_COMMON_YEAR_DAYS = 28;
const FEBRUARY_LEAP_YEAR_DAYS = 29;
const THIRTY_DAY_MONTHS: ReadonlySet<number> = new Set([4, 6, 9, 11]);
const THIRTY_DAY_MONTH_LENGTH = 30;
const THIRTY_ONE_DAY_MONTH_LENGTH = 31;

export const STANDARD_RUNNING_GAME_SPEEDS = [1, 2, 3] as const;
export const DEVELOPER_RUNNING_GAME_SPEEDS = [10, 20, 30] as const;
export const DEFAULT_RUNNING_GAME_SPEED = STANDARD_RUNNING_GAME_SPEEDS[0];

export type StandardRunningGameSpeed = typeof STANDARD_RUNNING_GAME_SPEEDS[number];
export type DeveloperRunningGameSpeed = typeof DEVELOPER_RUNNING_GAME_SPEEDS[number];
export type GameSpeed = 0 | StandardRunningGameSpeed | DeveloperRunningGameSpeed;
export type RunningGameSpeed = Exclude<GameSpeed, 0>;
export type Weekday =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

const WEEKDAYS: readonly Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export interface GameDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly weekday: Weekday;
}

export interface GameDateTime extends GameDate {
  readonly hour: number;
}

export interface GameTimeState {
  readonly speed: GameSpeed;
  readonly lastRunningSpeed: RunningGameSpeed;
  readonly elapsedGameHours: number;
  readonly elapsedGameHourProgressNanoseconds: number;
}

export type GameTimeCommand =
  | { readonly type: 'time/pause' }
  | { readonly type: 'time/toggle-pause' }
  | { readonly type: 'time/set-speed'; readonly speed: RunningGameSpeed };

export type GameTimeEvent =
  | {
      readonly type: 'simulation-tick';
      readonly dateTime: GameDateTime;
      readonly elapsedGameHours: typeof GAME_HOURS_PER_SIMULATION_TICK;
    }
  | { readonly type: 'day-passed'; readonly date: GameDate }
  | { readonly type: 'monthly-upkeep'; readonly date: GameDate };

export interface GameTimeAdvanceResult {
  readonly time: GameTimeState;
  readonly events: readonly GameTimeEvent[];
}

export function createInitialGameTime(speed: GameSpeed = DEFAULT_RUNNING_GAME_SPEED): GameTimeState {
  return {
    speed,
    lastRunningSpeed: speed === 0 ? DEFAULT_RUNNING_GAME_SPEED : speed,
    elapsedGameHours: 0,
    elapsedGameHourProgressNanoseconds: 0,
  };
}

export function executeGameTimeCommand(
  time: GameTimeState,
  command: GameTimeCommand,
): GameTimeState {
  if (command.type === 'time/pause') {
    return { ...time, speed: 0 };
  }
  if (command.type === 'time/toggle-pause') {
    return { ...time, speed: time.speed === 0 ? time.lastRunningSpeed : 0 };
  }
  return {
    ...time,
    speed: command.speed,
    lastRunningSpeed: command.speed,
  };
}

export function advanceGameTime(
  time: GameTimeState,
  elapsedRealMilliseconds: number,
): GameTimeAdvanceResult {
  if (time.speed === 0 || elapsedRealMilliseconds <= 0) {
    return { time, events: [] };
  }

  const additionalProgressNanoseconds =
    Math.round(elapsedRealMilliseconds * NANOSECONDS_PER_MILLISECOND) * time.speed;
  const totalProgressNanoseconds =
    time.elapsedGameHourProgressNanoseconds + additionalProgressNanoseconds;
  const advancedGameHours = Math.floor(
    totalProgressNanoseconds / REAL_NANOSECONDS_PER_GAME_HOUR_AT_SPEED_ONE,
  );
  const elapsedGameHours = time.elapsedGameHours + advancedGameHours;
  const events = collectEvents(time.elapsedGameHours, elapsedGameHours);

  return {
    time: {
      ...time,
      elapsedGameHours,
      elapsedGameHourProgressNanoseconds:
        totalProgressNanoseconds % REAL_NANOSECONDS_PER_GAME_HOUR_AT_SPEED_ONE,
    },
    events,
  };
}

export function getCurrentGameDateTime(time: GameTimeState): GameDateTime {
  return getDateTimeAtElapsedHour(Math.floor(time.elapsedGameHours));
}

export function getNextMonthlyUpkeepDate(time: GameTimeState): GameDate {
  let date = dateAtElapsedDay(Math.floor(time.elapsedGameHours / GAME_HOURS_PER_DAY));

  if (isFirstFriday(date)) {
    date = addGameDays(date, 1);
  }

  while (!isFirstFriday(date)) {
    date = addGameDays(date, 1);
  }

  return date;
}

export function isLeapYear(year: number): boolean {
  return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);
}

/** Shared calendar rule for the monthly settlement day. */
export function isFirstFriday(date: GameDate): boolean {
  return date.weekday === 'friday' && date.day <= FIRST_FRIDAY_LATEST_DAY;
}

/** Advances a game-calendar date without browser dates or timezone state. */
export function addGameDays(date: GameDate, days: number): GameDate {
  if (!Number.isInteger(days)) throw new Error('Game-day offset must be an integer.');
  let next = date;
  const direction = Math.sign(days);

  for (let index = 0; index < Math.abs(days); index += 1) {
    const weekdayIndex = WEEKDAYS.indexOf(next.weekday);
    if (weekdayIndex === -1) throw new Error('Invalid game weekday.');

    if (direction > 0) {
      const followingDay = next.day + 1;
      const monthRolled = followingDay > getGameDaysInMonth(next.year, next.month);
      const yearRolled = monthRolled && next.month === GAME_MONTHS_PER_YEAR;
      next = {
        year: yearRolled ? next.year + 1 : next.year,
        month: monthRolled ? (yearRolled ? FIRST_DAY_OF_MONTH : next.month + 1) : next.month,
        day: monthRolled ? FIRST_DAY_OF_MONTH : followingDay,
        weekday: WEEKDAYS[(weekdayIndex + 1) % WEEKDAYS.length]!,
      };
    } else {
      const monthRolled = next.day === FIRST_DAY_OF_MONTH;
      const yearRolled = monthRolled && next.month === FIRST_DAY_OF_MONTH;
      const month = monthRolled
        ? (yearRolled ? GAME_MONTHS_PER_YEAR : next.month - 1)
        : next.month;
      const year = yearRolled ? next.year - 1 : next.year;
      next = {
        year,
        month,
        day: monthRolled ? getGameDaysInMonth(year, month) : next.day - 1,
        weekday: WEEKDAYS[(weekdayIndex + WEEKDAYS.length - 1) % WEEKDAYS.length]!,
      };
    }
  }

  return next;
}

/** Advances a date-time by whole game hours using the shared game calendar. */
export function addGameHours(dateTime: GameDateTime, gameHours: number): GameDateTime {
  if (!Number.isInteger(gameHours)) throw new Error('Game-hour offset must be an integer.');
  const totalHours = dateTime.hour + gameHours;
  const elapsedDays = Math.floor(totalHours / GAME_HOURS_PER_DAY);
  const hour = ((totalHours % GAME_HOURS_PER_DAY) + GAME_HOURS_PER_DAY) % GAME_HOURS_PER_DAY;
  return { ...addGameDays(dateTime, elapsedDays), hour };
}

export function getGameDaysInMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < FIRST_DAY_OF_MONTH || month > GAME_MONTHS_PER_YEAR) {
    throw new Error('Invalid game-calendar month.');
  }
  if (month === FEBRUARY_MONTH) {
    return isLeapYear(year) ? FEBRUARY_LEAP_YEAR_DAYS : FEBRUARY_COMMON_YEAR_DAYS;
  }
  return THIRTY_DAY_MONTHS.has(month) ? THIRTY_DAY_MONTH_LENGTH : THIRTY_ONE_DAY_MONTH_LENGTH;
}

/** Zero-based Gregorian day ordinal used for comparisons and calendar projections. */
export function getGameDateOrdinal(date: Pick<GameDate, 'year' | 'month' | 'day'>): number {
  if (!Number.isInteger(date.year) || date.year < 1) throw new Error('Invalid game-calendar year.');
  const monthLength = getGameDaysInMonth(date.year, date.month);
  if (!Number.isInteger(date.day) || date.day < FIRST_DAY_OF_MONTH || date.day > monthLength) {
    throw new Error('Invalid game-calendar day.');
  }
  const previousYear = date.year - 1;
  let days = previousYear * 365
    + Math.floor(previousYear / 4)
    - Math.floor(previousYear / 100)
    + Math.floor(previousYear / 400);
  for (let priorMonth = FIRST_DAY_OF_MONTH; priorMonth < date.month; priorMonth += 1) {
    days += getGameDaysInMonth(date.year, priorMonth);
  }
  return days + date.day - FIRST_DAY_OF_MONTH;
}

export function getGameDateTimeOrdinalHours(
  dateTime: Pick<GameDateTime, 'year' | 'month' | 'day' | 'hour'>,
): number {
  if (!Number.isInteger(dateTime.hour) || dateTime.hour < 0 || dateTime.hour >= GAME_HOURS_PER_DAY) {
    throw new Error('Invalid game-calendar hour.');
  }
  return getGameDateOrdinal(dateTime) * GAME_HOURS_PER_DAY + dateTime.hour;
}

export function getGameWeekday(year: number, month: number, day: number): Weekday {
  const ordinal = getGameDateOrdinal({ year, month, day });
  return WEEKDAYS[(ordinal + 1) % WEEKDAYS.length]!;
}

function collectEvents(
  previousElapsedGameHours: number,
  nextElapsedGameHours: number,
): readonly GameTimeEvent[] {
  const events: GameTimeEvent[] = [];
  const firstElapsedHour = Math.floor(previousElapsedGameHours) + 1;
  const finalElapsedHour = Math.floor(nextElapsedGameHours);

  for (let elapsedHour = firstElapsedHour; elapsedHour <= finalElapsedHour; elapsedHour += 1) {
    const dateTime = getDateTimeAtElapsedHour(elapsedHour);
    if (elapsedHour % GAME_HOURS_PER_SIMULATION_TICK === 0) {
      events.push({
        type: 'simulation-tick',
        dateTime,
        elapsedGameHours: GAME_HOURS_PER_SIMULATION_TICK,
      });
    }

    if (dateTime.hour === 0) {
      const { hour: _hour, ...date } = dateTime;
      events.push({ type: 'day-passed', date });

      if (isFirstFriday(date)) {
        events.push({ type: 'monthly-upkeep', date });
      }
    }
  }

  return events;
}

function getDateTimeAtElapsedHour(elapsedHour: number): GameDateTime {
  const elapsedDays = Math.floor(elapsedHour / GAME_HOURS_PER_DAY);
  return {
    ...dateAtElapsedDay(elapsedDays),
    hour: elapsedHour % GAME_HOURS_PER_DAY,
  };
}

function dateAtElapsedDay(elapsedDays: number): GameDate {
  return addGameDays(
    {
      ...START_DATE,
      weekday: getGameWeekday(START_DATE.year, START_DATE.month, START_DATE.day),
    },
    elapsedDays,
  );
}
