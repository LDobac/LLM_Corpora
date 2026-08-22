import { describe, expect, it } from 'vitest';
import {
  advanceFinanceTabTutorial,
  completeFinanceTabTutorial,
  createFinanceTabTutorialsState,
  startFinanceTabTutorial,
} from './FinanceTabTutorial';

describe('finance tab tutorials', () => {
  it('tracks company-contract and loan first-entry guidance independently', () => {
    const pending = createFinanceTabTutorialsState();

    const contracts = startFinanceTabTutorial(pending, 'company-contracts');
    expect(contracts).toEqual({
      companyContracts: { status: 'active', step: 'requirements' },
      loans: { status: 'pending' },
    });
    expect(startFinanceTabTutorial(contracts, 'company-contracts')).toBe(contracts);

    const loans = startFinanceTabTutorial(contracts, 'loans');
    expect(loans).toEqual({
      companyContracts: { status: 'active', step: 'requirements' },
      loans: { status: 'active', step: 'availability' },
    });
  });

  it('advances company-contract guidance through requirements, reservation, and commitment', () => {
    const requirements = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'company-contracts');
    const reservation = advanceFinanceTabTutorial(requirements, 'company-contracts');
    const commitment = advanceFinanceTabTutorial(reservation, 'company-contracts');

    expect(reservation.companyContracts).toEqual({ status: 'active', step: 'resource-reservation' });
    expect(commitment.companyContracts).toEqual({ status: 'active', step: 'commitment' });
    expect(advanceFinanceTabTutorial(commitment, 'company-contracts').companyContracts).toEqual({ status: 'completed' });
  });

  it('advances loan guidance through availability, interest, and repayment risk', () => {
    const availability = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'loans');
    const interest = advanceFinanceTabTutorial(availability, 'loans');
    const repayment = advanceFinanceTabTutorial(interest, 'loans');

    expect(interest.loans).toEqual({ status: 'active', step: 'monthly-interest' });
    expect(repayment.loans).toEqual({ status: 'active', step: 'repayment-and-maturity' });
    expect(advanceFinanceTabTutorial(repayment, 'loans').loans).toEqual({ status: 'completed' });
  });

  it('can skip one tutorial without completing the other', () => {
    const active = startFinanceTabTutorial(createFinanceTabTutorialsState(), 'company-contracts');
    const completed = completeFinanceTabTutorial(active, 'company-contracts');

    expect(completed).toEqual({
      companyContracts: { status: 'completed' },
      loans: { status: 'pending' },
    });
    expect(startFinanceTabTutorial(completed, 'company-contracts')).toBe(completed);
  });
});
