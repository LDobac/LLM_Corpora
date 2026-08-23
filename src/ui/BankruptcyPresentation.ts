import type { GameStatus } from '../game/domain/GameState';
import type {
  BankruptcyCrisis,
  BankruptcyReason,
  LoanProductDefinition,
  LoanProductId,
} from '../game/domain/Economy';

export type BankruptcyPresentationStatus = GameStatus | 'bankruptcy-pending';

export const BANKRUPTCY_PRESENTATION_TIMING = {
  backdropFadeInDurationMs: 260,
  warningEnterDelayMs: 120,
  warningEnterDurationMs: 520,
  choicesEnterDurationMs: 280,
} as const;

export interface BankruptcyTimelinePhase {
  readonly startMs: number;
  readonly endMs: number;
  readonly durationMs: number;
}

export interface BankruptcyAnimationTimeline {
  readonly backdrop: BankruptcyTimelinePhase;
  readonly warning: BankruptcyTimelinePhase;
  readonly choices: BankruptcyTimelinePhase;
  readonly choicesEnabledAtMs: number;
  readonly totalDurationMs: number;
}

export type BankruptcyAnimationStage =
  | 'backdrop-entering'
  | 'warning-entering'
  | 'choices-entering'
  | 'interactive';

export type BankruptcyModalState = 'animating' | 'decision' | 'loan-selection';
export type BankruptcyModalEvent = 'animation-complete' | 'open-loan-selection' | 'back';

export interface BankruptcyCrisisPresentationSession {
  readonly crisisKey: string | null;
  readonly modalState: BankruptcyModalState;
}

export const BANKRUPTCY_COPY = {
  title: '파산 위기',
  decisionPrompt: '긴급 대출을 받아 계속 도전하시겠습니까?',
  continueWithLoan: '대출을 받아 계속 도전',
  leaveForMainMenu: '메인 메뉴로 나가기',
  loanSelectionTitle: '긴급 대출 선택',
  loanSelectionDescription: '대출 조건을 확인하고 계속 운영할 상품을 선택하세요.',
  chooseLoan: '이 대출로 계속',
  obligation: '미납 의무액',
  eligibleLoan: '파산 회생에 사용할 수 있습니다.',
  activeLoan: '이미 이용 중인 상품입니다.',
  insufficientLoan: '현재 자금과 대출금으로 미납액을 전부 낼 수 없습니다.',
  back: '뒤로',
} as const;

const BANKRUPTCY_REASON_DESCRIPTIONS: Readonly<Record<BankruptcyReason, string>> = {
  'monthly-upkeep': '월간 유지비를 낼 현금이 부족해 파산 위기에 놓였습니다.',
  'loan-maturity': '만기가 된 대출 원금을 갚을 현금이 부족해 파산 위기에 놓였습니다.',
  'developer-cheat': '개발용 치트로 파산 대응 흐름을 시작했습니다.',
};

export const BANKRUPTCY_MODAL_LAYOUT = {
  viewport: { width: 1280, height: 720 },
  backdrop: { centerX: 640, centerY: 360, width: 1280, height: 720 },
  panel: { centerX: 640, centerY: 360, width: 680, height: 560 },
  warning: {
    icon: { centerX: 640, centerY: 142, size: 48 },
    title: { centerX: 640, centerY: 194, maxWidth: 600 },
    description: { centerX: 640, centerY: 244, maxWidth: 580 },
    obligation: { centerX: 640, centerY: 282, maxWidth: 580 },
  },
  decision: {
    prompt: { centerX: 640, centerY: 330, maxWidth: 580 },
    continueButton: { centerX: 640, centerY: 420, width: 360, height: 46 },
    mainMenuButton: { centerX: 640, centerY: 482, width: 360, height: 46 },
  },
  loanSelection: {
    title: { centerX: 640, centerY: 132, maxWidth: 600 },
    description: { centerX: 640, centerY: 172, maxWidth: 600 },
    obligation: { centerX: 640, centerY: 202, maxWidth: 600 },
    card: { left: 340, top: 226, width: 600, height: 82, gap: 12 },
    backButton: { centerX: 640, centerY: 578, width: 180, height: 42 },
  },
} as const;

export interface BankruptcyLoanProductPresentation {
  readonly id: LoanProductId;
  readonly label: string;
  readonly principal: { readonly label: '대출금'; readonly value: string };
  readonly interest: { readonly label: '월 이자'; readonly value: string };
  readonly term: { readonly label: '상환 기간'; readonly value: string };
  readonly minimumRepayment: { readonly label: '최소 상환 대기'; readonly value: string };
  readonly availabilityDescription: string;
  readonly action: { readonly label: '이 대출로 계속'; readonly enabled: boolean };
}

export interface BankruptcyPresentationInput {
  readonly reason: BankruptcyReason;
  readonly amountDue: number;
  readonly state: BankruptcyModalState;
  readonly products: readonly LoanProductDefinition[];
  readonly eligibleLoanProductIds: readonly LoanProductId[];
  readonly activeLoanProductIds: readonly LoanProductId[];
}

/** Starts once for either a live transition or an explicitly restored pending decision. */
export function shouldStartBankruptcyPresentation(
  previousStatus: BankruptcyPresentationStatus | null,
  nextStatus: BankruptcyPresentationStatus,
): boolean {
  return nextStatus === 'bankruptcy-pending'
    && (previousStatus === null || previousStatus === 'active');
}

export function createBankruptcyAnimationTimeline(): BankruptcyAnimationTimeline {
  const backdrop = phase(0, BANKRUPTCY_PRESENTATION_TIMING.backdropFadeInDurationMs);
  const warning = phase(
    BANKRUPTCY_PRESENTATION_TIMING.warningEnterDelayMs,
    BANKRUPTCY_PRESENTATION_TIMING.warningEnterDelayMs
      + BANKRUPTCY_PRESENTATION_TIMING.warningEnterDurationMs,
  );
  const choices = phase(
    warning.endMs,
    warning.endMs + BANKRUPTCY_PRESENTATION_TIMING.choicesEnterDurationMs,
  );
  return {
    backdrop,
    warning,
    choices,
    choicesEnabledAtMs: choices.endMs,
    totalDurationMs: choices.endMs,
  };
}

export function getBankruptcyAnimationStage(elapsedMs: number): BankruptcyAnimationStage {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new Error('Bankruptcy animation elapsed time must be a non-negative finite number.');
  }
  const timeline = createBankruptcyAnimationTimeline();
  if (elapsedMs < timeline.warning.startMs) return 'backdrop-entering';
  if (elapsedMs < timeline.choices.startMs) return 'warning-entering';
  if (elapsedMs < timeline.choicesEnabledAtMs) return 'choices-entering';
  return 'interactive';
}

export function getBankruptcyReasonDescription(reason: BankruptcyReason): string {
  return BANKRUPTCY_REASON_DESCRIPTIONS[reason];
}

export function getNextBankruptcyModalState(
  state: BankruptcyModalState,
  event: BankruptcyModalEvent,
): BankruptcyModalState {
  if (state === 'animating') {
    return event === 'animation-complete' ? 'decision' : state;
  }
  if (state === 'decision') {
    return event === 'open-loan-selection' ? 'loan-selection' : state;
  }
  return event === 'back' ? 'decision' : state;
}

export function updateBankruptcyCrisisPresentationSession(
  session: BankruptcyCrisisPresentationSession,
  crisis: BankruptcyCrisis,
): BankruptcyCrisisPresentationSession {
  const crisisKey = `${crisis.reason}:${crisis.date.year}-${crisis.date.month}-${crisis.date.day}:${crisis.amountDue}`;
  return {
    crisisKey,
    modalState: session.crisisKey !== null && session.crisisKey !== crisisKey
      ? 'decision'
      : session.modalState,
  };
}

export function createBankruptcyPresentation(input: BankruptcyPresentationInput) {
  const screen = input.state === 'loan-selection' ? 'loan-selection' : 'decision';
  const eligibleProductIds = new Set(input.eligibleLoanProductIds);
  const activeProductIds = new Set(input.activeLoanProductIds);
  const productActionsEnabled = input.state === 'loan-selection';
  const products = input.products.map((product): BankruptcyLoanProductPresentation => {
    const eligible = eligibleProductIds.has(product.id);
    return {
      id: product.id,
      label: product.label,
      principal: { label: '대출금', value: `${product.principal.toLocaleString('en-US')} C` },
      interest: { label: '월 이자', value: `${(product.monthlyInterestRate * 100).toFixed(1)}%` },
      term: { label: '상환 기간', value: `${product.termMonths}개월` },
      minimumRepayment: { label: '최소 상환 대기', value: `${product.minimumRepaymentMonths}개월` },
      availabilityDescription: eligible
        ? BANKRUPTCY_COPY.eligibleLoan
        : activeProductIds.has(product.id)
          ? BANKRUPTCY_COPY.activeLoan
          : BANKRUPTCY_COPY.insufficientLoan,
      action: { label: BANKRUPTCY_COPY.chooseLoan, enabled: productActionsEnabled && eligible },
    };
  });
  const decisionActionsEnabled = input.state === 'decision';

  return {
    title: BANKRUPTCY_COPY.title,
    reasonDescription: getBankruptcyReasonDescription(input.reason),
    obligation: {
      label: BANKRUPTCY_COPY.obligation,
      value: `${input.amountDue.toLocaleString('en-US')} C`,
    },
    state: input.state,
    screen,
    decision: {
      prompt: BANKRUPTCY_COPY.decisionPrompt,
      continueWithLoan: {
        label: BANKRUPTCY_COPY.continueWithLoan,
        enabled: decisionActionsEnabled && products.some((product) => eligibleProductIds.has(product.id)),
      },
      leaveForMainMenu: {
        label: BANKRUPTCY_COPY.leaveForMainMenu,
        enabled: decisionActionsEnabled,
      },
    },
    loanSelection: {
      title: BANKRUPTCY_COPY.loanSelectionTitle,
      description: BANKRUPTCY_COPY.loanSelectionDescription,
      products,
      back: {
        label: BANKRUPTCY_COPY.back,
        enabled: productActionsEnabled,
      },
    },
    layout: BANKRUPTCY_MODAL_LAYOUT,
  } as const;
}

function phase(startMs: number, endMs: number): BankruptcyTimelinePhase {
  return { startMs, endMs, durationMs: endMs - startMs };
}
