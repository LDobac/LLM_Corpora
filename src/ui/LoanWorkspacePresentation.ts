import { GAME_TEXT } from '../game/content/GameText';
import type { ActiveLoan, LoanProductDefinition } from '../game/domain/Economy';

export const LOAN_WORKSPACE_TOP_INSET = 16;
export const LOAN_WORKSPACE_TITLE_HEIGHT = 30;
export const LOAN_CARD_HEIGHT = 108;
export const LOAN_CARD_GAP = 10;

type DisplayLoan = ActiveLoan & { readonly repaymentAvailable: boolean };

export interface LoanWorkspacePresentationInput {
  readonly contentTop: number;
  readonly contentLeft: number;
  readonly contentWidth: number;
  readonly products: readonly LoanProductDefinition[];
  readonly activeLoans: readonly DisplayLoan[];
}

export function createLoanWorkspacePresentation(input: LoanWorkspacePresentationInput) {
  const cards = input.products.map((product, index) => {
    const active = input.activeLoans.find((loan) => loan.productId === product.id);
    return {
      product,
      active,
      left: input.contentLeft,
      top: input.contentTop + index * (LOAN_CARD_HEIGHT + LOAN_CARD_GAP),
      width: input.contentWidth,
      height: LOAN_CARD_HEIGHT,
      limit: {
        label: GAME_TEXT.workspace.loanLimit,
        value: `${product.principal.toLocaleString()} C`,
      },
      interest: {
        label: GAME_TEXT.workspace.monthlyLoanInterest,
        value: `${(product.monthlyInterestRate * 100).toFixed(1)}%`,
      },
      term: GAME_TEXT.workspace.loanTerm(product.termMonths, product.minimumRepaymentMonths),
      action: active === undefined
        ? { label: GAME_TEXT.workspace.takeLoan, enabled: true, tone: 'primary' as const, supportingText: null }
        : {
            label: active.repaymentAvailable ? GAME_TEXT.workspace.repay : GAME_TEXT.workspace.repayWaiting,
            enabled: active.repaymentAvailable,
            tone: active.repaymentAvailable ? 'danger' as const : 'ghost' as const,
            supportingText: active.repaymentAvailable
              ? GAME_TEXT.workspace.repaymentDate(
                  `${active.maturityDate.year}.${active.maturityDate.month}.${active.maturityDate.day}`,
                )
              : GAME_TEXT.workspace.repaymentAvailableDate(
                  `${active.earliestRepaymentDate.year}.${active.earliestRepaymentDate.month}.${active.earliestRepaymentDate.day}`,
                ),
          },
    } as const;
  });

  return {
    cards,
    contentBottom: cards.at(-1)?.top !== undefined
      ? cards.at(-1)!.top + LOAN_CARD_HEIGHT
      : input.contentTop,
  } as const;
}

export function getLoanWorkspaceContentHeight(productCount: number): number {
  const cardStackHeight = productCount === 0
    ? 0
    : productCount * LOAN_CARD_HEIGHT + (productCount - 1) * LOAN_CARD_GAP;
  return LOAN_WORKSPACE_TOP_INSET + LOAN_WORKSPACE_TITLE_HEIGHT + cardStackHeight;
}
