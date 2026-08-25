import { describe, expect, it } from 'vitest';
import {
  ACTION_ALERT_TIMING,
  createInsufficientCashAlertPresentation,
  getActionAlertLayout,
  resolveCommandResultActionAlert,
} from './ActionAlertPresentation';

describe('action alert presentation', () => {
  it('maps only an insufficient-cash rejection to the shared alert copy', () => {
    expect(resolveCommandResultActionAlert({ accepted: false, reason: 'insufficient-cash' })).toEqual({
      title: '자금 부족',
      message: '보유 자금이 부족합니다.',
      holdMs: ACTION_ALERT_TIMING.holdMs,
      fadeMs: ACTION_ALERT_TIMING.fadeMs,
    });
    expect(resolveCommandResultActionAlert({ accepted: false, reason: 'research-prerequisites-not-met' })).toBeNull();
    expect(resolveCommandResultActionAlert({ accepted: true })).toBeNull();
    expect(createInsufficientCashAlertPresentation()).toEqual(
      resolveCommandResultActionAlert({ accepted: false, reason: 'insufficient-cash' }),
    );
  });

  it('holds for one second and lays out alerts on either side of a UI boundary', () => {
    expect(ACTION_ALERT_TIMING).toEqual({ holdMs: 1_000, fadeMs: 240 });
    expect(getActionAlertLayout(640, 70, 1280, 'below')).toMatchObject({ centerX: 640, centerY: 104 });
    expect(getActionAlertLayout(1_270, 650, 1280, 'above')).toMatchObject({ centerX: 1_098, centerY: 616 });
  });
});
