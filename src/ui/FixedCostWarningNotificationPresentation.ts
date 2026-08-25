import type { GameDate } from '../game/domain/GameTime';
import { GAME_TEXT } from '../game/content/GameText';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

export const FIXED_COST_WARNING_THRESHOLD_DAYS = [7, 3] as const;
export type FixedCostWarningThresholdDays = typeof FIXED_COST_WARNING_THRESHOLD_DAYS[number];

export const FIXED_COST_WARNING_NOTIFICATION_TIMING = {
  durationMs: 3_000,
} as const;

export const FIXED_COST_WARNING_NOTIFICATION_MOTION = {
  enterDurationMs: 160,
  exitDurationMs: 140,
  enterOffsetY: -10,
  enterScale: 0.96,
  exitOffsetY: -8,
  exitScale: 0.97,
} as const;

export const FIXED_COST_WARNING_NOTIFICATION_LAYOUT = {
  top: 154,
  width: 400,
  height: 72,
  depth: UI_LAYER_DEPTH.fixedCostWarningNotification,
} as const;

export interface FixedCostWarningSnapshot {
  readonly paymentDate: Pick<GameDate, 'year' | 'month' | 'day'>;
  readonly daysUntilDue: number;
  readonly cash: number;
  readonly scheduledPaymentTotal: number;
}

export interface FixedCostWarningSession {
  readonly paymentDateKey: string;
  readonly previousDaysUntilDue: number;
  readonly crossedThresholdDays: readonly FixedCostWarningThresholdDays[];
  readonly warningSoundPlayed: boolean;
}

export interface FixedCostWarningNotificationPresentation {
  readonly id: string;
  readonly kind: 'fixed-cost-warning';
  readonly paymentDateKey: string;
  readonly thresholdDays: FixedCostWarningThresholdDays;
  readonly title: string;
  readonly message: string;
  readonly scheduledPaymentTotal: number;
  readonly shortfall: number;
  readonly durationMs: number;
  readonly dismissible: true;
  readonly blocking: false;
}

export interface FixedCostWarningNotificationLayout {
  readonly centerX: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

export interface FixedCostWarningTransition {
  readonly session: FixedCostWarningSession;
  /** A standalone cue for flashing that began away from a popup threshold. */
  readonly playSound: boolean;
  /** Crossed threshold notices in D-7 then D-3 display order. */
  readonly notifications: readonly FixedCostWarningNotificationPresentation[];
}

/**
 * Establishes a presentation-only baseline. Reached thresholds and an already
 * active flash are consumed so recreating a Scene cannot replay transient UI.
 */
export function createFixedCostWarningSession(
  snapshot: FixedCostWarningSnapshot,
): FixedCostWarningSession {
  return {
    paymentDateKey: getPaymentDateKey(snapshot.paymentDate),
    previousDaysUntilDue: snapshot.daysUntilDue,
    crossedThresholdDays: FIXED_COST_WARNING_THRESHOLD_DAYS.filter(
      (thresholdDays) => snapshot.daysUntilDue <= thresholdDays,
    ),
    warningSoundPlayed: isFixedCostWarningFlashing(snapshot),
  };
}

export function updateFixedCostWarningSession(
  session: FixedCostWarningSession,
  snapshot: FixedCostWarningSnapshot,
): FixedCostWarningTransition {
  const paymentDateKey = getPaymentDateKey(snapshot.paymentDate);
  if (session.paymentDateKey !== paymentDateKey) {
    return {
      session: createFixedCostWarningSession(snapshot),
      playSound: false,
      notifications: [],
    };
  }

  const newlyCrossedThresholds = FIXED_COST_WARNING_THRESHOLD_DAYS.filter(
    (thresholdDays) => !session.crossedThresholdDays.includes(thresholdDays)
      && session.previousDaysUntilDue > thresholdDays
      && snapshot.daysUntilDue <= thresholdDays,
  );
  const crossedThresholdDays = FIXED_COST_WARNING_THRESHOLD_DAYS.filter(
    (thresholdDays) => session.crossedThresholdDays.includes(thresholdDays)
      || newlyCrossedThresholds.includes(thresholdDays),
  );
  const insufficient = snapshot.cash < snapshot.scheduledPaymentTotal;
  const notificationThresholds = insufficient && snapshot.daysUntilDue >= 0
    ? newlyCrossedThresholds
    : [];
  const notifications = notificationThresholds.map((thresholdDays) => (
    createFixedCostWarningNotificationPresentation(snapshot, thresholdDays)
  ));
  const flashing = isFixedCostWarningFlashing(snapshot);
  const firstFlashingSound = flashing && !session.warningSoundPlayed;

  return {
    session: {
      paymentDateKey,
      previousDaysUntilDue: snapshot.daysUntilDue,
      crossedThresholdDays,
      warningSoundPlayed: session.warningSoundPlayed || flashing,
    },
    // Every queued notice plays its cue when it actually becomes visible. This
    // folds the first D-7 flash cue into that notice and avoids an early burst
    // of sounds when one runtime tick crosses both thresholds.
    playSound: firstFlashingSound && notifications.length === 0,
    notifications,
  };
}

export function createFixedCostWarningNotificationPresentation(
  snapshot: FixedCostWarningSnapshot,
  thresholdDays: FixedCostWarningThresholdDays,
): FixedCostWarningNotificationPresentation {
  const paymentDateKey = getPaymentDateKey(snapshot.paymentDate);
  const shortfall = Math.max(0, snapshot.scheduledPaymentTotal - snapshot.cash);
  return {
    id: `fixed-cost:${paymentDateKey}:d-${thresholdDays}`,
    kind: 'fixed-cost-warning',
    paymentDateKey,
    thresholdDays,
    title: GAME_TEXT.status.fixedCostWarning.title(thresholdDays),
    message: GAME_TEXT.status.fixedCostWarning.message(
      thresholdDays,
      formatAmount(snapshot.scheduledPaymentTotal),
      formatAmount(shortfall),
    ),
    scheduledPaymentTotal: snapshot.scheduledPaymentTotal,
    shortfall,
    durationMs: FIXED_COST_WARNING_NOTIFICATION_TIMING.durationMs,
    dismissible: true,
    blocking: false,
  };
}

export function getFixedCostWarningNotificationLayout(
  viewportWidth: number,
): FixedCostWarningNotificationLayout {
  return {
    centerX: viewportWidth / 2,
    ...FIXED_COST_WARNING_NOTIFICATION_LAYOUT,
  };
}

export function getFixedCostWarningNotificationExitDelay(durationMs: number): number {
  return Math.max(0, durationMs - FIXED_COST_WARNING_NOTIFICATION_MOTION.exitDurationMs);
}

function isFixedCostWarningFlashing(snapshot: FixedCostWarningSnapshot): boolean {
  return snapshot.cash < snapshot.scheduledPaymentTotal
    && snapshot.daysUntilDue >= 0
    && snapshot.daysUntilDue <= FIXED_COST_WARNING_THRESHOLD_DAYS[0];
}

function getPaymentDateKey(date: Pick<GameDate, 'year' | 'month' | 'day'>): string {
  return `${date.year}-${padDatePart(date.month)}-${padDatePart(date.day)}`;
}

function padDatePart(value: number): string {
  return value.toString().padStart(2, '0');
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}
