import { GAME_TEXT } from '../game/content/GameText';
import type {
  FinanceTabTutorialsState,
} from '../game/domain/FinanceTabTutorial';
import type { ManagementTab } from './OverlayUiPresentation';

export type FinanceTabTutorialTargetKey = 'loans:products';
export type FinanceTabTutorialDisplayState = Pick<FinanceTabTutorialsState, 'loans'>;

export interface FinanceTabTutorialPresentation {
  readonly tutorial: 'loans';
  readonly title: string;
  readonly instruction: string;
  readonly targetKey: FinanceTabTutorialTargetKey;
  readonly action: 'next' | 'finish';
}

export type FinanceTabTutorialCommand = {
  readonly type: 'finance-tab-tutorial/start';
  readonly tutorial: 'loans';
};

export function createFinanceTabTutorialPresentation(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
): FinanceTabTutorialPresentation | null {
  if (tab === 'loans' && state.loans.status === 'active') {
    const step = state.loans.step;
    return {
      tutorial: 'loans',
      ...GAME_TEXT.financeTabTutorial.loans.steps[step],
      targetKey: 'loans:products',
      action: step === 'repayment-and-maturity' ? 'finish' : 'next',
    };
  }
  return null;
}

export function getFinanceTabTutorialCommandForTabEntry(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
): FinanceTabTutorialCommand | null {
  if (tab === 'loans' && state.loans.status === 'pending') {
    return { type: 'finance-tab-tutorial/start', tutorial: 'loans' };
  }
  return null;
}

export function isFinanceTabTutorialActive(
  tab: ManagementTab,
  state: FinanceTabTutorialDisplayState,
): boolean {
  return createFinanceTabTutorialPresentation(tab, state) !== null;
}
