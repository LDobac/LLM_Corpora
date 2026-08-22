export type CompanyContractTutorialStep = 'requirements' | 'resource-reservation' | 'commitment';
export type LoanTutorialStep = 'availability' | 'monthly-interest' | 'repayment-and-maturity';

export type FinanceTabTutorialState<Step extends string> =
  | { readonly status: 'pending' }
  | { readonly status: 'active'; readonly step: Step }
  | { readonly status: 'completed' };

export interface FinanceTabTutorialsState {
  readonly companyContracts: FinanceTabTutorialState<CompanyContractTutorialStep>;
  readonly loans: FinanceTabTutorialState<LoanTutorialStep>;
}

export type FinanceTabTutorialId = 'company-contracts' | 'loans';

const COMPANY_CONTRACT_TUTORIAL_STEPS: readonly CompanyContractTutorialStep[] = [
  'requirements',
  'resource-reservation',
  'commitment',
];

const LOAN_TUTORIAL_STEPS: readonly LoanTutorialStep[] = [
  'availability',
  'monthly-interest',
  'repayment-and-maturity',
];

export function createFinanceTabTutorialsState(): FinanceTabTutorialsState {
  return {
    companyContracts: { status: 'pending' },
    loans: { status: 'pending' },
  };
}

export function startFinanceTabTutorial(
  state: FinanceTabTutorialsState,
  tutorial: FinanceTabTutorialId,
): FinanceTabTutorialsState {
  if (tutorial === 'company-contracts') {
    const next = startTutorial(state.companyContracts, COMPANY_CONTRACT_TUTORIAL_STEPS);
    return next === state.companyContracts ? state : { ...state, companyContracts: next };
  }
  const next = startTutorial(state.loans, LOAN_TUTORIAL_STEPS);
  return next === state.loans ? state : { ...state, loans: next };
}

export function advanceFinanceTabTutorial(
  state: FinanceTabTutorialsState,
  tutorial: FinanceTabTutorialId,
): FinanceTabTutorialsState {
  if (tutorial === 'company-contracts') {
    const next = advanceTutorial(state.companyContracts, COMPANY_CONTRACT_TUTORIAL_STEPS);
    return next === state.companyContracts ? state : { ...state, companyContracts: next };
  }
  const next = advanceTutorial(state.loans, LOAN_TUTORIAL_STEPS);
  return next === state.loans ? state : { ...state, loans: next };
}

export function completeFinanceTabTutorial(
  state: FinanceTabTutorialsState,
  tutorial: FinanceTabTutorialId,
): FinanceTabTutorialsState {
  if (tutorial === 'company-contracts') {
    const next = completeTutorial(state.companyContracts);
    return next === state.companyContracts ? state : { ...state, companyContracts: next };
  }
  const next = completeTutorial(state.loans);
  return next === state.loans ? state : { ...state, loans: next };
}

function startTutorial<Step extends string>(
  state: FinanceTabTutorialState<Step>,
  steps: readonly Step[],
): FinanceTabTutorialState<Step> {
  return state.status === 'pending' ? { status: 'active', step: steps[0]! } : state;
}

function advanceTutorial<Step extends string>(
  state: FinanceTabTutorialState<Step>,
  steps: readonly Step[],
): FinanceTabTutorialState<Step> {
  if (state.status !== 'active') return state;
  const nextStep = steps[steps.indexOf(state.step) + 1];
  return nextStep === undefined ? { status: 'completed' } : { status: 'active', step: nextStep };
}

function completeTutorial<Step extends string>(
  state: FinanceTabTutorialState<Step>,
): FinanceTabTutorialState<Step> {
  return state.status === 'completed' ? state : { status: 'completed' };
}
