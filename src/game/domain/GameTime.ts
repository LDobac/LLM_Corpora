export const REAL_MILLISECONDS_PER_GAME_DAY_AT_SPEED_ONE = 30_000;
export const GAME_HOURS_PER_DAY = 24;
export const GAME_HOURS_PER_SIMULATION_TICK = 1;
const REAL_NANOSECONDS_PER_GAME_HOUR_AT_SPEED_ONE =
  (REAL_MILLISECONDS_PER_GAME_DAY_AT_SPEED_ONE * 1_000_000) / GAME_HOURS_PER_DAY;

const START_DATE = { year: 2026, month: 1, day: 3 } as const;
const START_WEEKDAY_INDEX = 6;

export const STANDARD_RUNNING_GAME_SPEEDS = [1, 2, 3] as const;
export const DEVELOPER_RUNNING_GAME_SPEEDS = [10, 20, 30] as const;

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
  | { readonly type: 'simulation-tick'; readonly dateTime: GameDateTime }
  | { readonly type: 'day-passed'; readonly date: GameDate }
  | { readonly type: 'monthly-upkeep'; readonly date: GameDate };

export interface GameTimeAdvanceResult {
  readonly time: GameTimeState;
  readonly events: readonly GameTimeEvent[];
}

export function createInitialGameTime(speed: GameSpeed = 1): GameTimeState {
  return {
    speed,
    lastRunningSpeed: speed === 0 ? 1 : speed,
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
    Math.round(elapsedRealMilliseconds * 1_000_000) * time.speed;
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
    date = addDays(date, 1);
  }

  while (!isFirstFriday(date)) {
    date = addDays(date, 1);
  }

  return date;
}

export function isLeapYear(year: number): boolean {
  return year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);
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
    events.push({ type: 'simulation-tick', dateTime });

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
  return addDays(
    {
      ...START_DATE,
      weekday: weekdayForElapsedDays(0),
    },
    elapsedDays,
  );
}

function addDays(date: GameDate, days: number): GameDate {
  let { year, month, day } = date;

  for (let index = 0; index < days; index += 1) {
    day += 1;
    if (day > daysInMonth(year, month)) {
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }

  const elapsedDays = daysBetweenStartAnd({ year, month, day });
  return { year, month, day, weekday: weekdayForElapsedDays(elapsedDays) };
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function daysBetweenStartAnd(target: { year: number; month: number; day: number }): number {
  let total = 0;

  for (let year = START_DATE.year; year < target.year; year += 1) {
    total += isLeapYear(year) ? 366 : 365;
  }

  for (let month = 1; month < target.month; month += 1) {
    total += daysInMonth(target.year, month);
  }

  return total + target.day - START_DATE.day;
}

function weekdayForElapsedDays(elapsedDays: number): Weekday {
  const weekdays: readonly Weekday[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return weekdays[(START_WEEKDAY_INDEX + elapsedDays) % weekdays.length] ?? 'saturday';
}

function isFirstFriday(date: GameDate): boolean {
  return date.weekday === 'friday' && date.day <= 7;
}
