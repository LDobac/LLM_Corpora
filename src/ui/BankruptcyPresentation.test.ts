import { describe, expect, it } from 'vitest';
import type { LoanProductDefinition } from '../game/domain/Economy';
import {
  BANKRUPTCY_MODAL_LAYOUT,
  BANKRUPTCY_PRESENTATION_TIMING,
  createBankruptcyAnimationTimeline,
  createBankruptcyPresentation,
  getBankruptcyAnimationStage,
  getBankruptcyReasonDescription,
  getNextBankruptcyModalState,
  shouldStartBankruptcyPresentation,
  updateBankruptcyCrisisPresentationSession,
} from './BankruptcyPresentation';

const products: readonly LoanProductDefinition[] = [
  { id: 'small', label: '지역 신용조합', principal: 3_000, monthlyInterestRate: 0.02, termMonths: 6, minimumRepaymentMonths: 1 },
  { id: 'medium', label: '시중은행', principal: 15_000, monthlyInterestRate: 0.03, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: '기업전문금융사', principal: 60_000, monthlyInterestRate: 0.04, termMonths: 12, minimumRepaymentMonths: 6 },
];

describe('bankruptcy presentation gate', () => {
  it('starts once when a new or active game enters bankruptcy pending', () => {
    expect(shouldStartBankruptcyPresentation(null, 'bankruptcy-pending')).toBe(true);
    expect(shouldStartBankruptcyPresentation('active', 'bankruptcy-pending')).toBe(true);
    expect(shouldStartBankruptcyPresentation('bankruptcy-pending', 'bankruptcy-pending')).toBe(false);
    expect(shouldStartBankruptcyPresentation('bankrupt', 'bankruptcy-pending')).toBe(false);
    expect(shouldStartBankruptcyPresentation('active', 'bankrupt')).toBe(false);
  });
});

describe('bankruptcy entrance animation', () => {
  it('fades the backdrop, enters the warning, then enables choices after their reveal', () => {
    const timeline = createBankruptcyAnimationTimeline();

    expect(timeline.backdrop).toEqual({
      startMs: 0,
      endMs: BANKRUPTCY_PRESENTATION_TIMING.backdropFadeInDurationMs,
      durationMs: BANKRUPTCY_PRESENTATION_TIMING.backdropFadeInDurationMs,
    });
    expect(timeline.warning.startMs).toBe(BANKRUPTCY_PRESENTATION_TIMING.warningEnterDelayMs);
    expect(timeline.warning.durationMs).toBe(BANKRUPTCY_PRESENTATION_TIMING.warningEnterDurationMs);
    expect(timeline.choices.startMs).toBe(timeline.warning.endMs);
    expect(timeline.choices.durationMs).toBe(BANKRUPTCY_PRESENTATION_TIMING.choicesEnterDurationMs);
    expect(timeline.choicesEnabledAtMs).toBe(timeline.choices.endMs);
    expect(timeline.totalDurationMs).toBe(timeline.choicesEnabledAtMs);
  });

  it('reports deterministic renderer stages across the named timeline boundaries', () => {
    const timeline = createBankruptcyAnimationTimeline();

    expect(getBankruptcyAnimationStage(0)).toBe('backdrop-entering');
    expect(getBankruptcyAnimationStage(timeline.warning.startMs)).toBe('warning-entering');
    expect(getBankruptcyAnimationStage(timeline.choices.startMs)).toBe('choices-entering');
    expect(getBankruptcyAnimationStage(timeline.choicesEnabledAtMs)).toBe('interactive');
  });
});

describe('bankruptcy copy and choices', () => {
  it('explains each bankruptcy reason in Korean', () => {
    expect(getBankruptcyReasonDescription('monthly-upkeep'))
      .toBe('월간 유지비를 낼 현금이 부족해 파산 위기에 놓였습니다.');
    expect(getBankruptcyReasonDescription('loan-maturity'))
      .toBe('만기가 된 대출 원금을 갚을 현금이 부족해 파산 위기에 놓였습니다.');
    expect(getBankruptcyReasonDescription('developer-cheat'))
      .toBe('개발용 치트로 파산 대응 흐름을 시작했습니다.');
  });

  it('shows the missed obligation and distinguishes eligible, active, and insufficient loan products', () => {
    const presentation = createBankruptcyPresentation({
      reason: 'monthly-upkeep',
      amountDue: 2_500,
      state: 'loan-selection',
      products,
      eligibleLoanProductIds: ['medium', 'large'],
      activeLoanProductIds: ['small'],
    });

    expect(presentation.screen).toBe('loan-selection');
    expect(presentation.obligation).toEqual({ label: '미납 의무액', value: '2,500 C' });
    expect(presentation.loanSelection.products.map((product) => product.id)).toEqual(['small', 'medium', 'large']);
    expect(presentation.loanSelection.products[0]).toMatchObject({
      label: '지역 신용조합',
      availabilityDescription: '이미 이용 중인 상품입니다.',
      action: { label: '이 대출로 계속', enabled: false },
    });
    expect(presentation.loanSelection.products[1]).toMatchObject({
      label: '시중은행',
      principal: { label: '대출금', value: '15,000 C' },
      interest: { label: '월 이자', value: '3.0%' },
      term: { label: '상환 기간', value: '12개월' },
      minimumRepayment: { label: '최소 상환 대기', value: '3개월' },
      availabilityDescription: '파산 회생에 사용할 수 있습니다.',
      action: { label: '이 대출로 계속', enabled: true },
    });
  });

  it('explains when an inactive product cannot cover the missed obligation', () => {
    const presentation = createBankruptcyPresentation({
      reason: 'monthly-upkeep',
      amountDue: 100_000,
      state: 'loan-selection',
      products,
      eligibleLoanProductIds: [],
      activeLoanProductIds: [],
    });

    expect(presentation.loanSelection.products.every((product) => !product.action.enabled)).toBe(true);
    expect(presentation.loanSelection.products[0]?.availabilityDescription)
      .toBe('현재 자금과 대출금으로 미납액을 전부 낼 수 없습니다.');
  });

  it('keeps every decision button disabled while the entrance animation is running', () => {
    const presentation = createBankruptcyPresentation({
      reason: 'loan-maturity',
      amountDue: 3_000,
      state: 'animating',
      products,
      eligibleLoanProductIds: ['small'],
      activeLoanProductIds: [],
    });

    expect(presentation.screen).toBe('decision');
    expect(presentation.decision.continueWithLoan.enabled).toBe(false);
    expect(presentation.decision.leaveForMainMenu.enabled).toBe(false);
    expect(presentation.loanSelection.products[0]?.action.enabled).toBe(false);
    expect(presentation.loanSelection.back.enabled).toBe(false);
  });

  it('disables the loan path when no recovery product is eligible', () => {
    const presentation = createBankruptcyPresentation({
      reason: 'monthly-upkeep',
      amountDue: 70_000,
      state: 'decision',
      products,
      eligibleLoanProductIds: [],
      activeLoanProductIds: [],
    });

    expect(presentation.decision.continueWithLoan.enabled).toBe(false);
    expect(presentation.decision.leaveForMainMenu.enabled).toBe(true);
  });
});

describe('bankruptcy modal state', () => {
  it('enters product selection only after animation and returns to the decision screen', () => {
    expect(getNextBankruptcyModalState('animating', 'open-loan-selection')).toBe('animating');
    expect(getNextBankruptcyModalState('animating', 'animation-complete')).toBe('decision');
    expect(getNextBankruptcyModalState('decision', 'open-loan-selection')).toBe('loan-selection');
    expect(getNextBankruptcyModalState('loan-selection', 'back')).toBe('decision');
    expect(getNextBankruptcyModalState('decision', 'back')).toBe('decision');
  });

  it('returns a stale loan-selection view to the decision when a chained crisis changes', () => {
    const first = { reason: 'monthly-upkeep' as const, date: { year: 2026, month: 2, day: 6, weekday: 'friday' as const }, amountDue: 2_500 };
    const second = { reason: 'loan-maturity' as const, date: first.date, amountDue: 3_000 };
    const initialSession = updateBankruptcyCrisisPresentationSession(
      { crisisKey: null, modalState: 'animating' },
      first,
    );
    const loanSelectionSession = { ...initialSession, modalState: 'loan-selection' as const };

    expect(updateBankruptcyCrisisPresentationSession(loanSelectionSession, first))
      .toEqual(loanSelectionSession);
    expect(updateBankruptcyCrisisPresentationSession(loanSelectionSession, second)).toEqual({
      crisisKey: 'loan-maturity:2026-2-6:3000',
      modalState: 'decision',
    });
  });
});

describe('bankruptcy modal layout', () => {
  it('provides centered pure layout data for the 1280 by 720 game viewport', () => {
    expect(BANKRUPTCY_MODAL_LAYOUT.viewport).toEqual({ width: 1280, height: 720 });
    expect(BANKRUPTCY_MODAL_LAYOUT.backdrop).toEqual({ centerX: 640, centerY: 360, width: 1280, height: 720 });
    expect(BANKRUPTCY_MODAL_LAYOUT.panel).toEqual({ centerX: 640, centerY: 360, width: 680, height: 560 });
    expect(BANKRUPTCY_MODAL_LAYOUT.warning.obligation).toEqual({ centerX: 640, centerY: 282, maxWidth: 580 });
    expect(BANKRUPTCY_MODAL_LAYOUT.loanSelection.card).toEqual({ left: 340, top: 226, width: 600, height: 82, gap: 12 });
    expect(BANKRUPTCY_MODAL_LAYOUT.loanSelection.backButton).toEqual({ centerX: 640, centerY: 578, width: 180, height: 42 });
  });
});
