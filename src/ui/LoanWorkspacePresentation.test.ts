import { describe, expect, it } from 'vitest';
import type { ActiveLoan, LoanProductDefinition } from '../game/domain/Economy';
import { createLoanWorkspacePresentation } from './LoanWorkspacePresentation';

const products: readonly LoanProductDefinition[] = [
  { id: 'small', label: '지역 신용조합', principal: 3_000, monthlyInterestRate: 0.02, termMonths: 6, minimumRepaymentMonths: 1 },
  { id: 'medium', label: '시중은행', principal: 15_000, monthlyInterestRate: 0.03, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: '기업전문금융사', principal: 60_000, monthlyInterestRate: 0.04, termMonths: 12, minimumRepaymentMonths: 6 },
];

const waitingLoan: ActiveLoan & { readonly repaymentAvailable: boolean } = {
  productId: 'small',
  principal: 3_000,
  interestAccrualStartDate: { year: 2026, month: 2, day: 6, weekday: 'friday' },
  earliestRepaymentDate: { year: 2026, month: 3, day: 6, weekday: 'friday' },
  nextInterestDate: { year: 2026, month: 3, day: 6, weekday: 'friday' },
  maturityDate: { year: 2026, month: 8, day: 6, weekday: 'thursday' },
  repaymentAvailable: false,
};

describe('loan workspace presentation', () => {
  it('stacks all three loan products in one vertical column without an upkeep panel', () => {
    const presentation = createLoanWorkspacePresentation({
      contentTop: 264,
      contentLeft: 16,
      contentWidth: 824,
      products,
      activeLoans: [],
    });

    expect(presentation.cards.map((card) => ({ left: card.left, top: card.top, width: card.width }))).toEqual([
      { left: 16, top: 264, width: 824 },
      { left: 16, top: 382, width: 824 },
      { left: 16, top: 500, width: 824 },
    ]);
    expect(presentation.contentBottom).toBe(608);
  });

  it('emphasizes the loan limit and monthly interest as separate primary values', () => {
    const presentation = createLoanWorkspacePresentation({
      contentTop: 264,
      contentLeft: 16,
      contentWidth: 824,
      products,
      activeLoans: [],
    });

    expect(presentation.cards[0]).toMatchObject({
      limit: { label: '대출 한도', value: '3,000 C' },
      interest: { label: '월 이자', value: '2.0%' },
      term: '6개월 · 최소 1개월 후 상환',
    });
  });

  it('shows the earliest repayment date below the waiting action for an active loan', () => {
    const presentation = createLoanWorkspacePresentation({
      contentTop: 264,
      contentLeft: 16,
      contentWidth: 824,
      products,
      activeLoans: [waitingLoan],
    });

    expect(presentation.cards[0]?.action).toEqual({
      label: '상환 대기',
      enabled: false,
      tone: 'ghost',
      supportingText: '상환 가능일 2026.3.6',
    });
  });

  it('shows the maturity repayment date after early repayment becomes available', () => {
    const presentation = createLoanWorkspacePresentation({
      contentTop: 264,
      contentLeft: 16,
      contentWidth: 824,
      products,
      activeLoans: [{ ...waitingLoan, repaymentAvailable: true }],
    });

    expect(presentation.cards[0]?.action).toEqual({
      label: '상환',
      enabled: true,
      tone: 'danger',
      supportingText: '상환 일자 2026.8.6',
    });
  });
});
