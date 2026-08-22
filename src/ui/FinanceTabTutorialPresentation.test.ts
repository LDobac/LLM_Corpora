import { describe, expect, it } from 'vitest';
import { createFinanceTabTutorialsState, startFinanceTabTutorial } from '../game/domain/FinanceTabTutorial';
import {
  createFinanceTabTutorialPresentation,
  getFinanceTabTutorialCommandForTabEntry,
} from './FinanceTabTutorialPresentation';

describe('finance tab tutorial presentation', () => {
  it('focuses contract requirements before the active-contract commitment summary', () => {
    const requirements = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'company-contracts');
    expect(createFinanceTabTutorialPresentation('contracts', requirements)).toMatchObject({
      tutorial: 'company-contracts',
      targetKey: 'contracts:board',
      action: 'next',
    });
  });

  it('focuses the loan products for all loan explanations', () => {
    const availability = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'loans');
    expect(createFinanceTabTutorialPresentation('loans', availability)).toMatchObject({
      tutorial: 'loans',
      targetKey: 'loans:products',
      action: 'next',
    });
  });

  it('starts only the pending tutorial belonging to the entered tab', () => {
    const pending = createFinanceTabTutorialsState();

    expect(getFinanceTabTutorialCommandForTabEntry('overview', pending)).toBeNull();
    expect(getFinanceTabTutorialCommandForTabEntry('campaign', pending)).toBeNull();
    expect(getFinanceTabTutorialCommandForTabEntry('contracts', pending)).toEqual({
      type: 'finance-tab-tutorial/start',
      tutorial: 'company-contracts',
    });
    expect(getFinanceTabTutorialCommandForTabEntry('loans', pending)).toEqual({
      type: 'finance-tab-tutorial/start',
      tutorial: 'loans',
    });
  });

  it('does not render a pending, completed, or different-tab tutorial', () => {
    const pending = createFinanceTabTutorialsState();
    const contracts = startFinanceTabTutorial(pending, 'company-contracts');

    expect(createFinanceTabTutorialPresentation('contracts', pending)).toBeNull();
    expect(createFinanceTabTutorialPresentation('loans', contracts)).toBeNull();
  });
});
