import { GAME_TEXT } from '../game/content/GameText';
import type {
  FinanceTabTutorialId,
  FinanceTabTutorialsState,
} from '../game/domain/FinanceTabTutorial';
import type { ManagementTab } from './OverlayUiPresentation';

export type FinanceTabTutorialTargetKey = 'contracts:active' | 'contracts:board' | 'loans:products';

export interface FinanceTabTutorialPresentation {
  readonly tutorial: FinanceTabTutorialId;
  readonly title: string;
  readonly instruction: string;
  readonly targetKey: FinanceTabTutorialTargetKey;
  readonly action: 'next' | 'finish';
}

export type FinanceTabTutorialCommand = {
  readonly type: 'finance-tab-tutorial/start';
  readonly tutorial: FinanceTabTutorialId;
};

export function createFinanceTabTutorialPresentation(
  tab: ManagementTab,
  state: FinanceTabTutorialsState,
): FinanceTabTutorialPresentation | null {
  if (tab === 'contracts' && state.companyContracts.status === 'active') {
    const step = state.companyContracts.step;
    return {
      tutorial: 'company-contracts',
      ...GAME_TEXT.financeTabTutorial.companyContracts.steps[step],
      targetKey: step === 'requirements' ? 'contracts:board' : 'contracts:active',
      action: step === 'commitment' ? 'finish' : 'next',
    };
  }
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
  state: FinanceTabTutorialsState,
): FinanceTabTutorialCommand | null {
  if (tab === 'contracts' && state.companyContracts.status === 'pending') {
    return { type: 'finance-tab-tutorial/start', tutorial: 'company-contracts' };
  }
  if (tab === 'loans' && state.loans.status === 'pending') {
    return { type: 'finance-tab-tutorial/start', tutorial: 'loans' };
  }
  return null;
}

export function isFinanceTabTutorialActive(
  tab: ManagementTab,
  state: FinanceTabTutorialsState,
): boolean {
  return createFinanceTabTutorialPresentation(tab, state) !== null;
}
