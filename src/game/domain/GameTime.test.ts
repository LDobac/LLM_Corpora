import { describe, expect, it } from 'vitest';
import {
  advanceGameTime,
  createInitialGameTime,
  executeGameTimeCommand,
  getCurrentGameDateTime,
  getNextMonthlyUpkeepDate,
  isLeapYear,
} from './GameTime';

describe('game time commands', () => {
  it('starts at one-times speed and remembers each selected running speed while paused', () => {
    const time = createInitialGameTime();

    expect(executeGameTimeCommand(time, { type: 'time/pause' })).toEqual({
      speed: 0,
      lastRunningSpeed: 1,
      elapsedGameHours: 0,
      elapsedGameHourProgressNanoseconds: 0,
    });
    expect(executeGameTimeCommand(time, { type: 'time/set-speed', speed: 1 })).toEqual({
      speed: 1,
      lastRunningSpeed: 1,
      elapsedGameHours: 0,
      elapsedGameHourProgressNanoseconds: 0,
    });
    expect(executeGameTimeCommand(time, { type: 'time/set-speed', speed: 2 })).toEqual({
      speed: 2,
      lastRunningSpeed: 2,
      elapsedGameHours: 0,
      elapsedGameHourProgressNanoseconds: 0,
    });
    expect(executeGameTimeCommand(time, { type: 'time/set-speed', speed: 3 })).toEqual({
      speed: 3,
      lastRunningSpeed: 3,
      elapsedGameHours: 0,
      elapsedGameHourProgressNanoseconds: 0,
    });
  });

  it('toggles between pause and the last selected running speed', () => {
    const speedThree = executeGameTimeCommand(createInitialGameTime(), { type: 'time/set-speed', speed: 3 });
    const paused = executeGameTimeCommand(speedThree, { type: 'time/toggle-pause' });

    expect(paused).toMatchObject({ speed: 0, lastRunningSpeed: 3 });
    expect(executeGameTimeCommand(paused, { type: 'time/toggle-pause' }))
      .toMatchObject({ speed: 3, lastRunningSpeed: 3 });
  });

  it.each([10, 20, 30] as const)(
    'remembers the %d-times developer speed while paused',
    (speed) => {
      const accelerated = executeGameTimeCommand(createInitialGameTime(), {
        type: 'time/set-speed',
        speed,
      });
      const paused = executeGameTimeCommand(accelerated, { type: 'time/toggle-pause' });

      expect(paused).toMatchObject({ speed: 0, lastRunningSpeed: speed });
      expect(executeGameTimeCommand(paused, { type: 'time/toggle-pause' }))
        .toMatchObject({ speed, lastRunningSpeed: speed });
    },
  );
});

describe('advanceGameTime', () => {
  it('keeps calendar time and ticks stopped while paused', () => {
    const result = advanceGameTime(createInitialGameTime(0), 60_000);

    expect(result).toEqual({
      time: { speed: 0, lastRunningSpeed: 1, elapsedGameHours: 0, elapsedGameHourProgressNanoseconds: 0 },
      events: [],
    });
  });

  it('advances one game day and emits each hourly tick independently of rendering', () => {
    const runningTime = executeGameTimeCommand(createInitialGameTime(), {
      type: 'time/set-speed',
      speed: 1,
    });

    const result = advanceGameTime(runningTime, 30_000);

    expect(result.time).toEqual({
      speed: 1,
      lastRunningSpeed: 1,
      elapsedGameHours: 24,
      elapsedGameHourProgressNanoseconds: 0,
    });
    expect(getCurrentGameDateTime(result.time)).toEqual({
      year: 2026,
      month: 1,
      day: 4,
      hour: 0,
      weekday: 'sunday',
    });
    expect(result.events.filter((event) => event.type === 'simulation-tick')).toHaveLength(24);
    expect(result.events).toContainEqual({
      type: 'day-passed',
      date: { year: 2026, month: 1, day: 4, weekday: 'sunday' },
    });
  });

  it('produces the same elapsed game time and events at different speeds', () => {
    const oneSpeed = advanceGameTime(
      executeGameTimeCommand(createInitialGameTime(), { type: 'time/set-speed', speed: 1 }),
      30_000,
    );
    const threeSpeed = advanceGameTime(
      executeGameTimeCommand(createInitialGameTime(), { type: 'time/set-speed', speed: 3 }),
      10_000,
    );

    expect(threeSpeed.time.elapsedGameHours).toBe(oneSpeed.time.elapsedGameHours);
    expect(threeSpeed.events).toEqual(oneSpeed.events);
  });

  it.each([10, 20, 30] as const)(
    'advances simulation time at the %d-times developer speed',
    (speed) => {
      const oneSpeed = advanceGameTime(
        executeGameTimeCommand(createInitialGameTime(), { type: 'time/set-speed', speed: 1 }),
        30_000,
      );
      const accelerated = advanceGameTime(
        executeGameTimeCommand(createInitialGameTime(), { type: 'time/set-speed', speed }),
        30_000 / speed,
      );

      expect(accelerated.time.elapsedGameHours).toBe(oneSpeed.time.elapsedGameHours);
      expect(accelerated.events).toEqual(oneSpeed.events);
    },
  );

  it('produces the same domain result when a day is split across render frames', () => {
    const runningTime = executeGameTimeCommand(createInitialGameTime(), {
      type: 'time/set-speed',
      speed: 1,
    });
    const oneFrame = advanceGameTime(runningTime, 30_000);
    let splitAcrossFrames = runningTime;
    const splitEvents = [];

    for (let frame = 0; frame < 300; frame += 1) {
      const result = advanceGameTime(splitAcrossFrames, 100);
      splitAcrossFrames = result.time;
      splitEvents.push(...result.events);
    }

    expect(splitAcrossFrames).toEqual(oneFrame.time);
    expect(splitEvents).toEqual(oneFrame.events);
  });

  it('does not create an early tick when fractional frame durations are split', () => {
    const runningTime = executeGameTimeCommand(createInitialGameTime(), {
      type: 'time/set-speed',
      speed: 1,
    });
    const oneFrame = advanceGameTime(runningTime, 1_249.995);
    let splitAcrossFrames = runningTime;
    const splitEvents = [];

    for (let frame = 0; frame < 75; frame += 1) {
      const result = advanceGameTime(splitAcrossFrames, 16.6666);
      splitAcrossFrames = result.time;
      splitEvents.push(...result.events);
    }

    expect(oneFrame.events).toEqual([]);
    expect(splitAcrossFrames).toEqual(oneFrame.time);
    expect(splitEvents).toEqual(oneFrame.events);
  });

  it('emits the monthly upkeep event once on the first Friday', () => {
    const runningTime = executeGameTimeCommand(createInitialGameTime(), {
      type: 'time/set-speed',
      speed: 1,
    });
    const beforeFirstFriday = advanceGameTime(runningTime, 34 * 30_000);
    const nextHour = advanceGameTime(beforeFirstFriday.time, 1_250);

    expect(getNextMonthlyUpkeepDate(createInitialGameTime())).toEqual({
      year: 2026,
      month: 2,
      day: 6,
      weekday: 'friday',
    });
    expect(beforeFirstFriday.events.filter((event) => event.type === 'monthly-upkeep')).toEqual([
      {
        type: 'monthly-upkeep',
        date: { year: 2026, month: 2, day: 6, weekday: 'friday' },
      },
    ]);
    expect(nextHour.events.filter((event) => event.type === 'monthly-upkeep')).toEqual([]);
    expect(getNextMonthlyUpkeepDate(nextHour.time)).toEqual({
      year: 2026,
      month: 3,
      day: 6,
      weekday: 'friday',
    });
  });
});

describe('fixed game calendar', () => {
  it('uses Gregorian leap-year rules without the browser date or timezone', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2100)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });

  it('transitions through real month, leap-year, and century-year boundaries', () => {
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 28 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2026,
      month: 1,
      day: 31,
      weekday: 'saturday',
    });
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 29 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2026,
      month: 2,
      day: 1,
      weekday: 'sunday',
    });
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 787 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2028,
      month: 2,
      day: 29,
      weekday: 'tuesday',
    });
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 788 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2028,
      month: 3,
      day: 1,
      weekday: 'wednesday',
    });
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 27_084 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2100,
      month: 2,
      day: 28,
      weekday: 'sunday',
    });
    expect(
      getCurrentGameDateTime({
        speed: 0,
        lastRunningSpeed: 1,
        elapsedGameHours: 27_085 * 24,
        elapsedGameHourProgressNanoseconds: 0,
      }),
    ).toMatchObject({
      year: 2100,
      month: 3,
      day: 1,
      weekday: 'monday',
    });
  });
});
