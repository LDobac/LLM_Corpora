import { describe, expect, it } from 'vitest';
import { UI_LAYER_DEPTH } from './UiLayerDepth';
import {
  FIXED_COST_WARNING_NOTIFICATION_MOTION,
  FIXED_COST_WARNING_NOTIFICATION_TIMING,
  createFixedCostWarningSession,
  getFixedCostWarningNotificationExitDelay,
  getFixedCostWarningNotificationLayout,
  updateFixedCostWarningSession,
  type FixedCostWarningSnapshot,
} from './FixedCostWarningNotificationPresentation';

describe('fixed-cost warning notification presentation', () => {
  const snapshot = (
    daysUntilDue: number,
    cash = 599,
    scheduledPaymentTotal = 600,
    paymentDate = { year: 2026, month: 9, day: 4 },
  ): FixedCostWarningSnapshot => ({
    paymentDate,
    daysUntilDue,
    cash,
    scheduledPaymentTotal,
  });

  it('shows one D-7 warning with the scheduled total and shortfall when an insufficient cycle crosses D-7', () => {
    const session = createFixedCostWarningSession(snapshot(8));

    const transition = updateFixedCostWarningSession(session, snapshot(7));

    expect(transition.playSound).toBe(false);
    expect(transition.notifications).toEqual([{
      id: 'fixed-cost:2026-09-04:d-7',
      kind: 'fixed-cost-warning',
      paymentDateKey: '2026-09-04',
      thresholdDays: 7,
      title: '고정비 결제 D-7 경고',
      message: 'D-7 기준 예정 총액 600 C · 부족액 1 C',
      scheduledPaymentTotal: 600,
      shortfall: 1,
      durationMs: 3_000,
      dismissible: true,
      blocking: false,
    }]);

    const repeated = updateFixedCostWarningSession(transition.session, snapshot(7));
    expect(repeated.notifications).toEqual([]);
    expect(repeated.playSound).toBe(false);
  });

  it('plays the warning once when flashing first starts between thresholds without replaying after recovery', () => {
    const atSeven = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8, 600)),
      snapshot(7, 600),
    );
    expect(atSeven.notifications).toEqual([]);
    expect(atSeven.playSound).toBe(false);

    const shortAtSix = updateFixedCostWarningSession(atSeven.session, snapshot(6, 599));
    expect(shortAtSix.notifications).toEqual([]);
    expect(shortAtSix.playSound).toBe(true);

    const recovered = updateFixedCostWarningSession(shortAtSix.session, snapshot(5, 600));
    const shortAgain = updateFixedCostWarningSession(recovered.session, snapshot(4, 599));
    expect(recovered.playSound).toBe(false);
    expect(shortAgain.playSound).toBe(false);
  });

  it('queues D-3 once for its own display cue even when the cycle warning already sounded', () => {
    const atSeven = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8)),
      snapshot(7),
    );
    const atFour = updateFixedCostWarningSession(atSeven.session, snapshot(4));

    const atThree = updateFixedCostWarningSession(atFour.session, snapshot(3));

    expect(atThree.playSound).toBe(false);
    expect(atThree.notifications).toEqual([expect.objectContaining({
      id: 'fixed-cost:2026-09-04:d-3',
      thresholdDays: 3,
      title: '고정비 결제 D-3 경고',
      message: 'D-3 기준 예정 총액 600 C · 부족액 1 C',
    })]);
    expect(updateFixedCostWarningSession(atThree.session, snapshot(2))).toMatchObject({
      playSound: false,
      notifications: [],
    });
  });

  it('merges the first flashing sound and D-3 popup sound into one cue', () => {
    const atFour = createFixedCostWarningSession(snapshot(4, 600));

    const atThree = updateFixedCostWarningSession(atFour, snapshot(3, 599));

    expect(atThree.playSound).toBe(false);
    expect(atThree.notifications.map((notification) => notification.thresholdDays)).toEqual([3]);
    expect(updateFixedCostWarningSession(atThree.session, snapshot(3, 599)).playSound).toBe(false);
  });

  it('treats exact coverage as safe at both notification thresholds', () => {
    const atSeven = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8, 600)),
      snapshot(7, 600),
    );
    const atThree = updateFixedCostWarningSession(
      updateFixedCostWarningSession(atSeven.session, snapshot(4, 600)).session,
      snapshot(3, 600),
    );

    expect(atSeven).toMatchObject({ playSound: false, notifications: [] });
    expect(atThree).toMatchObject({ playSound: false, notifications: [] });
  });

  it('does not replay reached thresholds or an active flashing cue when a scene initializes', () => {
    const loadedAtFive = createFixedCostWarningSession(snapshot(5));

    const sameSnapshot = updateFixedCostWarningSession(loadedAtFive, snapshot(5));
    const nextDay = updateFixedCostWarningSession(sameSnapshot.session, snapshot(4));

    expect(sameSnapshot).toMatchObject({ playSound: false, notifications: [] });
    expect(nextDay).toMatchObject({ playSound: false, notifications: [] });

    const atThree = updateFixedCostWarningSession(nextDay.session, snapshot(3));
    expect(atThree.notifications[0]?.thresholdDays).toBe(3);
    expect(atThree.playSound).toBe(false);
  });

  it('resets on a new payment date without treating its initial snapshot as a crossed boundary', () => {
    const firstCycle = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8)),
      snapshot(7),
    );
    const nextPaymentDate = { year: 2026, month: 10, day: 2 };

    const reset = updateFixedCostWarningSession(
      firstCycle.session,
      snapshot(6, 599, 600, nextPaymentDate),
    );

    expect(reset).toMatchObject({ playSound: false, notifications: [] });
    expect(reset.session).toMatchObject({
      paymentDateKey: '2026-10-02',
      previousDaysUntilDue: 6,
      warningSoundPlayed: true,
      crossedThresholdDays: [7],
    });
  });

  it('queues every crossed insufficient threshold in chronological order after a multi-day jump', () => {
    const jumped = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8)),
      snapshot(2),
    );
    expect(jumped.notifications.map((notification) => notification.thresholdDays)).toEqual([7, 3]);
    expect(jumped.session.crossedThresholdDays).toEqual([7, 3]);
    expect(jumped.playSound).toBe(false);

    const repeated = updateFixedCostWarningSession(jumped.session, snapshot(2));
    expect(repeated.notifications).toEqual([]);
    expect(repeated.playSound).toBe(false);
  });

  it('ignores crossed thresholds on late post-due updates', () => {
    const postDue = updateFixedCostWarningSession(
      createFixedCostWarningSession(snapshot(8)),
      snapshot(-1),
    );

    expect(postDue.notifications).toEqual([]);
    expect(postDue.playSound).toBe(false);
  });

  it('places a dismissible three-second notice in the upper-center second notification slot', () => {
    expect(FIXED_COST_WARNING_NOTIFICATION_TIMING).toEqual({ durationMs: 3_000 });
    expect(getFixedCostWarningNotificationLayout(1_280)).toEqual({
      centerX: 640,
      top: 154,
      width: 400,
      height: 72,
      depth: UI_LAYER_DEPTH.fixedCostWarningNotification,
    });
  });

  it('uses brief slide-and-scale motion and derives a non-negative exit delay', () => {
    expect(FIXED_COST_WARNING_NOTIFICATION_MOTION).toEqual({
      enterDurationMs: 160,
      exitDurationMs: 140,
      enterOffsetY: -10,
      enterScale: 0.96,
      exitOffsetY: -8,
      exitScale: 0.97,
    });
    expect(getFixedCostWarningNotificationExitDelay(3_000)).toBe(2_860);
    expect(getFixedCostWarningNotificationExitDelay(100)).toBe(0);
  });
});
