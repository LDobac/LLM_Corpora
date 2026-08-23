import { GAME_TEXT } from '../game/content/GameText';

export const CASH_UPKEEP_WARNING_PULSE = Object.freeze({
  warningWindowDays: 7,
  cycleMilliseconds: 1_000,
  minAlpha: 0.35,
  maxAlpha: 1,
});

export interface CashUpkeepPresentationInput {
  readonly cash: number;
  readonly scheduledPaymentTotal: number;
  readonly daysUntilDue: number;
  readonly pulseElapsedMilliseconds: number;
}

export interface CashUpkeepPresentation {
  readonly text: string;
  readonly tone: 'danger';
  readonly flashing: boolean;
  readonly alpha: number;
}

export function createCashUpkeepPresentation(
  input: CashUpkeepPresentationInput,
): CashUpkeepPresentation {
  const flashing = input.cash < input.scheduledPaymentTotal
    && input.daysUntilDue >= 0
    && input.daysUntilDue <= CASH_UPKEEP_WARNING_PULSE.warningWindowDays;

  return {
    text: `${GAME_TEXT.status.fixedCost} -${formatAmount(input.scheduledPaymentTotal)} C`,
    tone: 'danger',
    flashing,
    alpha: flashing ? getCashUpkeepWarningPulseAlpha(input.pulseElapsedMilliseconds) : 1,
  };
}

export function getCashUpkeepWarningPulseAlpha(elapsedMilliseconds: number): number {
  const elapsed = Number.isFinite(elapsedMilliseconds) ? elapsedMilliseconds : 0;
  const cycle = CASH_UPKEEP_WARNING_PULSE.cycleMilliseconds;
  const normalized = ((elapsed % cycle) + cycle) % cycle / cycle;
  const pulseProgress = normalized <= 0.5 ? normalized * 2 : (1 - normalized) * 2;
  return CASH_UPKEEP_WARNING_PULSE.minAlpha
    + (CASH_UPKEEP_WARNING_PULSE.maxAlpha - CASH_UPKEEP_WARNING_PULSE.minAlpha) * pulseProgress;
}

function formatAmount(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}
