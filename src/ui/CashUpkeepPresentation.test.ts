import { describe, expect, it } from 'vitest';
import {
  CASH_UPKEEP_WARNING_PULSE,
  createCashUpkeepPresentation,
} from './CashUpkeepPresentation';

describe('cash upkeep presentation', () => {
  it('labels the next scheduled payment as fixed cost in localized red negative subtext', () => {
    expect(createCashUpkeepPresentation({
      cash: 2_000,
      scheduledPaymentTotal: 1_250,
      daysUntilDue: 7,
      pulseElapsedMilliseconds: 0,
    })).toEqual({
      text: '고정비 -1,250 C',
      tone: 'danger',
      flashing: false,
      alpha: 1,
    });
  });

  it('preserves a single decimal place used by prorated loan interest', () => {
    expect(createCashUpkeepPresentation({
      cash: 2_000,
      scheduledPaymentTotal: 480.1,
      daysUntilDue: 30,
      pulseElapsedMilliseconds: 0,
    }).text).toBe('고정비 -480.1 C');
  });

  it('keeps the fixed cost label when the scheduled amount is zero', () => {
    expect(createCashUpkeepPresentation({
      cash: 1_500,
      scheduledPaymentTotal: 0,
      daysUntilDue: 34,
      pulseElapsedMilliseconds: 0,
    }).text).toBe('고정비 -0 C');
  });

  it('flashes from D-7 through the due date only when cash is strictly below the payment', () => {
    const presentation = (cash: number, daysUntilDue: number) => createCashUpkeepPresentation({
      cash,
      scheduledPaymentTotal: 480,
      daysUntilDue,
      pulseElapsedMilliseconds: 0,
    });

    expect(presentation(479.9, 8).flashing).toBe(false);
    expect(presentation(479.9, 7).flashing).toBe(true);
    expect(presentation(479.9, 0).flashing).toBe(true);
    expect(presentation(479.9, -1).flashing).toBe(false);
    expect(presentation(480, 7).flashing).toBe(false);
  });

  it('derives a deterministic pulse alpha without scene-owned tweens', () => {
    const presentationAt = (pulseElapsedMilliseconds: number) => createCashUpkeepPresentation({
      cash: 479,
      scheduledPaymentTotal: 480,
      daysUntilDue: 7,
      pulseElapsedMilliseconds,
    });

    expect(presentationAt(0).alpha).toBe(CASH_UPKEEP_WARNING_PULSE.minAlpha);
    expect(presentationAt(CASH_UPKEEP_WARNING_PULSE.cycleMilliseconds / 2).alpha)
      .toBe(CASH_UPKEEP_WARNING_PULSE.maxAlpha);
    expect(presentationAt(CASH_UPKEEP_WARNING_PULSE.cycleMilliseconds).alpha)
      .toBe(CASH_UPKEEP_WARNING_PULSE.minAlpha);
  });
});
