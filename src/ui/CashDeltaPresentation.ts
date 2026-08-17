import type { DailyCashSummary } from '../game/domain/Cash';
import type { GameDate } from '../game/domain/GameTime';

export type CashDeltaTone = 'positive' | 'negative' | 'neutral';

export interface CashDeltaPresentation {
  readonly text: string;
  readonly tone: CashDeltaTone;
}

export function createCashDeltaPresentation(
  financeHistory: readonly DailyCashSummary[],
  currentDate: GameDate,
): CashDeltaPresentation {
  const netChange = financeHistory.find((summary) => isSameDate(summary.date, currentDate))?.netChange ?? 0;

  if (netChange === 0) {
    return { text: '0 C', tone: 'neutral' };
  }

  return {
    text: `${netChange > 0 ? '+' : ''}${netChange.toLocaleString()} C`,
    tone: netChange > 0 ? 'positive' : 'negative',
  };
}

function isSameDate(left: GameDate, right: GameDate): boolean {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}
