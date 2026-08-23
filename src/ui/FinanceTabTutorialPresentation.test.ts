import { describe, expect, it } from 'vitest';
import { createFinanceTabTutorialsState, startFinanceTabTutorial } from '../game/domain/FinanceTabTutorial';
import {
  createFinanceTabTutorialPresentation,
  getFinanceTabTutorialCommandForTabEntry,
} from './FinanceTabTutorialPresentation';

describe('finance tab tutorial presentation', () => {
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
    expect(getFinanceTabTutorialCommandForTabEntry('loans', pending)).toEqual({
      type: 'finance-tab-tutorial/start',
      tutorial: 'loans',
    });
  });

  it('does not render a pending, completed, or different-tab tutorial', () => {
    const pending = createFinanceTabTutorialsState();
    const loans = startFinanceTabTutorial(pending, 'loans');

    expect(createFinanceTabTutorialPresentation('loans', pending)).toBeNull();
    expect(createFinanceTabTutorialPresentation('overview', loans)).toBeNull();
    expect(createFinanceTabTutorialPresentation('campaign', loans)).toBeNull();
  });
});
