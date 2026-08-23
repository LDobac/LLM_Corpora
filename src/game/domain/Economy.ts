import { attemptCashExpense, CashChangeReason, recordCashIncome, type CashState } from './Cash';
import type { FacilityCatalog, FacilityManagementState } from './Facilities';
import {
  addGameDays,
  GAME_MONTHS_PER_YEAR,
  getCurrentGameDateTime,
  getGameDaysInMonth,
  getNextMonthlyUpkeepDate,
  isFirstFriday,
  type GameDate,
  type GameTimeState,
} from './GameTime';
import { getInstalledServerMonthlyElectricity, type ServerCatalog, type ServerOperationsState } from './ServerOperations';
import { getTotalMonthlyResearcherSalary, type WorkforceState } from './Workforce';

export const LOAN_PRODUCT_IDS = ['small', 'medium', 'large'] as const;
export type LoanProductId = typeof LOAN_PRODUCT_IDS[number];
export type BankruptcyReason = 'monthly-upkeep' | 'loan-maturity' | 'developer-cheat';

const LOAN_PRODUCT_ID_SET: ReadonlySet<string> = new Set(LOAN_PRODUCT_IDS);

export function isLoanProductId(value: unknown): value is LoanProductId {
  return typeof value === 'string' && LOAN_PRODUCT_ID_SET.has(value);
}

export interface LoanProductDefinition {
  readonly id: LoanProductId;
  readonly label: string;
  readonly principal: number;
  readonly monthlyInterestRate: number;
  readonly termMonths: number;
  readonly minimumRepaymentMonths: number;
}

export interface LoanCatalog {
  readonly products: readonly LoanProductDefinition[];
  readonly productsById: Readonly<Record<LoanProductId, LoanProductDefinition>>;
}

export interface ActiveLoan {
  readonly productId: LoanProductId;
  readonly principal: number;
  readonly interestAccrualStartDate: GameDate;
  readonly earliestRepaymentDate: GameDate;
  readonly nextInterestDate: GameDate;
  readonly maturityDate: GameDate;
}

export interface BankruptcyCrisis {
  readonly reason: BankruptcyReason;
  readonly date: GameDate;
  readonly amountDue: number;
}

export interface EconomyState {
  readonly activeLoans: readonly ActiveLoan[];
  readonly lastMonthlyUpkeepDateKey: string | null;
  readonly bankruptcy: BankruptcyCrisis | null;
}

export interface MonthlyUpkeep {
  readonly facilityRent: number;
  readonly serverElectricity: number;
  readonly researcherSalaries: number;
  readonly total: number;
}

export interface MonthlyScheduledPayment extends MonthlyUpkeep {
  readonly loanInterest: number;
}

export const LOAN_INTEREST_CURRENCY_UNIT = 0.1;
const ECONOMY_FLOATING_POINT_TOLERANCE_MULTIPLIER = 8;

const ZERO_MONTHLY_UPKEEP: MonthlyUpkeep = {
  facilityRent: 0,
  serverElectricity: 0,
  researcherSalaries: 0,
  total: 0,
};

export interface EconomyDisplay {
  readonly activeLoans: readonly (ActiveLoan & { readonly repaymentAvailable: boolean })[];
  readonly availableLoanProductIds: readonly LoanProductId[];
  readonly nextMonthlyUpkeep: { readonly date: GameDate; readonly amount: MonthlyUpkeep };
  readonly nextScheduledPayment: {
    readonly date: GameDate;
    readonly daysUntilDue: number;
    readonly amount: MonthlyScheduledPayment;
  };
  readonly bankruptcy: EconomyState['bankruptcy'];
}

export type LoanCommandResult =
  | { readonly status: 'success'; readonly state: EconomyState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: 'game-over' | 'unknown-loan-product' | 'loan-product-already-active' | 'repayment-waiting-period' | 'insufficient-cash'; readonly state: EconomyState; readonly cash: CashState };

export type EconomyBankruptcyRecoveryResult =
  | { readonly status: 'success'; readonly state: EconomyState; readonly cash: CashState }
  | {
      readonly status: 'rejected';
      readonly reason:
        | 'bankruptcy-not-pending'
        | 'unknown-loan-product'
        | 'loan-product-already-active'
        | 'loan-does-not-cover-obligation'
        | 'bankruptcy-obligation-missing';
      readonly state: EconomyState;
      readonly cash: CashState;
    };

export interface EconomySettlementResult {
  readonly state: EconomyState;
  readonly cash: CashState;
  readonly upkeep?: MonthlyUpkeep;
}

/** Loan templates are immutable data, so balancing only changes this catalog. */
export function createLoanCatalog(input: readonly LoanProductDefinition[]): LoanCatalog {
  const productsById: Partial<Record<LoanProductId, LoanProductDefinition>> = {};
  for (const product of input) {
    if (!isLoanProductId(product.id) || productsById[product.id] !== undefined || product.label.trim() === '' || !Number.isFinite(product.principal) || product.principal <= 0 || !Number.isFinite(product.monthlyInterestRate) || product.monthlyInterestRate < 0 || !Number.isInteger(product.termMonths) || product.termMonths <= 0 || !Number.isInteger(product.minimumRepaymentMonths) || product.minimumRepaymentMonths < 0 || product.minimumRepaymentMonths >= product.termMonths) throw new Error(`Invalid loan product '${product.id}'.`);
    productsById[product.id] = Object.freeze({ ...product });
  }
  if (input.length !== LOAN_PRODUCT_IDS.length || LOAN_PRODUCT_IDS.some((id) => productsById[id] === undefined)) {
    throw new Error(`Loan catalog requires ${LOAN_PRODUCT_IDS.join(', ')} products exactly once.`);
  }
  return Object.freeze({
    products: Object.freeze(LOAN_PRODUCT_IDS.map((id) => productsById[id]!)),
    productsById: Object.freeze(productsById) as Readonly<Record<LoanProductId, LoanProductDefinition>>,
  });
}

export function createEconomyState(): EconomyState {
  return { activeLoans: [], lastMonthlyUpkeepDateKey: null, bankruptcy: null };
}

export function getMonthlyUpkeep(
  facilities: FacilityManagementState,
  servers: ServerOperationsState,
  workforce: WorkforceState,
  facilityCatalog: FacilityCatalog,
  serverCatalog: ServerCatalog,
): MonthlyUpkeep {
  const facilityRent = facilities.facilities.reduce((total, facility) => {
    const definition = facilityCatalog.facilitiesById[facility.definitionId];
    if (definition === undefined) throw new Error(`Unknown owned facility definition '${facility.definitionId}'.`);
    return total + definition.monthlyRent;
  }, 0);
  const serverElectricity = getInstalledServerMonthlyElectricity(facilities, servers, serverCatalog);
  const researcherSalaries = getTotalMonthlyResearcherSalary(workforce);
  return { facilityRent, serverElectricity, researcherSalaries, total: facilityRent + serverElectricity + researcherSalaries };
}

/** Read-only economic information for an owning scene/controller, never raw game state. */
export function getEconomyDisplay(state: EconomyState, catalog: LoanCatalog, input: { readonly time: GameTimeState; readonly monthlyUpkeep: MonthlyUpkeep }): EconomyDisplay {
  const currentDateTime = getCurrentGameDateTime(input.time);
  const currentDate = toGameDate(currentDateTime);
  const nextMonthlyUpkeepDate = getNextMonthlyUpkeepDate(input.time);
  const loanInterest = roundCurrency(
    state.activeLoans.reduce((total, loan) => {
      const product = catalog.productsById[loan.productId];
      if (product === undefined) throw new Error(`Unknown active loan product '${loan.productId}'.`);
      return total + getProjectedLoanScheduledInterest(loan, product, nextMonthlyUpkeepDate);
    }, 0),
  );
  const scheduledAmount: MonthlyScheduledPayment = {
    ...input.monthlyUpkeep,
    loanInterest,
    total: roundCurrency(input.monthlyUpkeep.total + loanInterest),
  };
  return {
    activeLoans: state.activeLoans.map((loan) => ({ ...loan, repaymentAvailable: !isDateBefore(currentDate, loan.earliestRepaymentDate) })),
    availableLoanProductIds: catalog.products.filter((product) => !state.activeLoans.some((loan) => loan.productId === product.id)).map((product) => product.id),
    nextMonthlyUpkeep: { date: nextMonthlyUpkeepDate, amount: input.monthlyUpkeep },
    nextScheduledPayment: {
      date: nextMonthlyUpkeepDate,
      daysUntilDue: daysBetweenDates(currentDate, nextMonthlyUpkeepDate),
      amount: scheduledAmount,
    },
    bankruptcy: state.bankruptcy,
  };
}

export function takeLoan(state: EconomyState, cash: CashState, catalog: LoanCatalog, command: { readonly productId: LoanProductId; readonly date: GameDate }): LoanCommandResult {
  if (state.bankruptcy !== null) return reject(state, cash, 'game-over');
  const product = catalog.productsById[command.productId];
  if (product === undefined) return reject(state, cash, 'unknown-loan-product');
  if (state.activeLoans.some((loan) => loan.productId === product.id)) return reject(state, cash, 'loan-product-already-active');
  const loan: ActiveLoan = {
    productId: product.id,
    principal: product.principal,
    interestAccrualStartDate: command.date,
    earliestRepaymentDate: addMonths(command.date, product.minimumRepaymentMonths, command.date.day),
    nextInterestDate: getNextMonthlyUpkeepDateAfter(command.date),
    maturityDate: addMonths(command.date, product.termMonths, command.date.day),
  };
  return { status: 'success', state: { ...state, activeLoans: [...state.activeLoans, loan] }, cash: recordCashIncome(cash, { date: command.date, amount: product.principal, reason: CashChangeReason.LoanDisbursement, contentId: product.id }) };
}

export function repayLoan(state: EconomyState, cash: CashState, catalog: LoanCatalog, command: { readonly productId: LoanProductId; readonly date: GameDate }): LoanCommandResult {
  if (state.bankruptcy !== null) return reject(state, cash, 'game-over');
  const loan = state.activeLoans.find((candidate) => candidate.productId === command.productId);
  const product = catalog.productsById[command.productId];
  if (loan === undefined || product === undefined) return reject(state, cash, 'unknown-loan-product');
  if (isDateBefore(command.date, loan.earliestRepaymentDate)) return reject(state, cash, 'repayment-waiting-period');
  const accruedInterest = getAccruedLoanInterest(loan, product, command.date);
  const amountDue = roundCurrency(loan.principal + accruedInterest);
  if (!hasSufficientEconomyCash(cash.current, amountDue)) return reject(state, cash, 'insufficient-cash');
  const paid = payLoanObligation(normalizeEconomyCash(cash), loan, command.date, accruedInterest);
  return { status: 'success', state: { ...state, activeLoans: state.activeLoans.filter((candidate) => candidate !== loan) }, cash: paid };
}

export function getBankruptcyRecoveryLoanProductIds(
  state: EconomyState,
  cash: CashState,
  catalog: LoanCatalog,
): readonly LoanProductId[] {
  const crisis = state.bankruptcy;
  if (crisis === null) return [];
  return catalog.products
    .filter((product) => !state.activeLoans.some((loan) => loan.productId === product.id))
    .filter((product) => hasSufficientEconomyCash(cash.current + product.principal, crisis.amountDue))
    .map((product) => product.id);
}

export function recoverEconomyFromBankruptcy(
  state: EconomyState,
  cash: CashState,
  catalog: LoanCatalog,
  productId: LoanProductId,
): EconomyBankruptcyRecoveryResult {
  const crisis = state.bankruptcy;
  if (crisis === null) return rejectBankruptcyRecovery(state, cash, 'bankruptcy-not-pending');
  const product = catalog.productsById[productId];
  if (product === undefined) return rejectBankruptcyRecovery(state, cash, 'unknown-loan-product');
  if (state.activeLoans.some((loan) => loan.productId === productId)) {
    return rejectBankruptcyRecovery(state, cash, 'loan-product-already-active');
  }
  if (!hasSufficientEconomyCash(cash.current + product.principal, crisis.amountDue)) {
    return rejectBankruptcyRecovery(state, cash, 'loan-does-not-cover-obligation');
  }
  const maturedLoan = crisis.reason === 'loan-maturity'
    ? state.activeLoans.find((loan) => {
        if (!isSameDate(loan.maturityDate, crisis.date)) return false;
        const product = catalog.productsById[loan.productId];
        return product !== undefined
          && roundCurrency(loan.principal + getAccruedLoanInterest(loan, product, crisis.date)) === crisis.amountDue;
      })
    : undefined;
  if (crisis.reason === 'loan-maturity' && maturedLoan === undefined) {
    return rejectBankruptcyRecovery(state, cash, 'bankruptcy-obligation-missing');
  }

  const cleared = { ...state, bankruptcy: null };
  const borrowed = takeLoan(cleared, cash, catalog, { productId, date: crisis.date });
  if (borrowed.status === 'rejected') {
    return rejectBankruptcyRecovery(state, cash, borrowed.reason === 'loan-product-already-active'
      ? 'loan-product-already-active'
      : 'unknown-loan-product');
  }
  if (crisis.reason === 'developer-cheat') return borrowed;

  let paidCash: CashState;
  if (maturedLoan === undefined) {
    const expense = attemptCashExpense(borrowed.cash, {
      date: crisis.date,
      amount: crisis.amountDue,
      reason: CashChangeReason.MonthlyUpkeep,
    });
    if (expense.status === 'rejected') {
      throw new Error('Bankruptcy recovery eligibility disagreed with the expense boundary.');
    }
    paidCash = expense.cash;
  } else {
    const product = catalog.productsById[maturedLoan.productId];
    const accruedInterest = getAccruedLoanInterest(maturedLoan, product, crisis.date);
    paidCash = payLoanObligation(borrowed.cash, maturedLoan, crisis.date, accruedInterest);
  }

  const paidState = crisis.reason === 'monthly-upkeep'
    ? { ...borrowed.state, lastMonthlyUpkeepDateKey: toDateKey(crisis.date) }
    : {
        ...borrowed.state,
        activeLoans: borrowed.state.activeLoans.filter((loan) => loan !== maturedLoan),
      };
  const continued = settleEconomyForDate(paidState, paidCash, catalog, {
    date: crisis.date,
    monthlyUpkeep: ZERO_MONTHLY_UPKEEP,
    isMonthlyUpkeepDate: crisis.reason === 'monthly-upkeep',
  });
  return { status: 'success', state: continued.state, cash: continued.cash };
}

/** Processes the user-approved order: upkeep, then scheduled interest, then loan maturity. */
export function settleEconomyForDate(state: EconomyState, cash: CashState, catalog: LoanCatalog, input: { readonly date: GameDate; readonly monthlyUpkeep: MonthlyUpkeep; readonly isMonthlyUpkeepDate: boolean }): EconomySettlementResult {
  if (state.bankruptcy !== null) return { state, cash };
  const dateKey = toDateKey(input.date);
  let next = state;
  let nextCash = normalizeEconomyCash(cash);
  if (input.isMonthlyUpkeepDate && state.lastMonthlyUpkeepDateKey !== dateKey) {
    if (!hasSufficientEconomyCash(nextCash.current, input.monthlyUpkeep.total)) {
      return beginBankruptcyCrisis(next, nextCash, {
        reason: 'monthly-upkeep',
        date: input.date,
        amountDue: input.monthlyUpkeep.total,
      }, input.monthlyUpkeep);
    }
    if (input.monthlyUpkeep.total > 0) {
      const expense = attemptCashExpense(nextCash, { date: input.date, amount: input.monthlyUpkeep.total, reason: CashChangeReason.MonthlyUpkeep });
      if (expense.status === 'rejected') throw new Error('Monthly upkeep affordability check disagreed with expense boundary.');
      nextCash = normalizeEconomyCash(expense.cash);
    }
    next = { ...next, lastMonthlyUpkeepDateKey: dateKey };
  }
  const loansAfterInterest: ActiveLoan[] = [];
  for (const loan of next.activeLoans) {
    if (!isSameDate(loan.nextInterestDate, input.date)) { loansAfterInterest.push(loan); continue; }
    const product = catalog.productsById[loan.productId];
    if (product === undefined) throw new Error(`Unknown active loan product '${loan.productId}'.`);
    const interest = getAccruedLoanInterest(loan, product, input.date);
    const nextInterestDate = getNextMonthlyUpkeepDateAfter(input.date);
    if (interest > 0 && hasSufficientEconomyCash(nextCash.current, interest)) {
      const expense = attemptCashExpense(nextCash, { date: input.date, amount: interest, reason: CashChangeReason.LoanInterest, contentId: loan.productId });
      if (expense.status === 'rejected') throw new Error('Interest affordability check disagreed with expense boundary.');
      nextCash = normalizeEconomyCash(expense.cash);
      loansAfterInterest.push({ ...loan, interestAccrualStartDate: input.date, nextInterestDate });
    } else {
      loansAfterInterest.push({
        ...loan,
        principal: roundCurrency(loan.principal + interest),
        interestAccrualStartDate: input.date,
        nextInterestDate,
      });
    }
  }
  next = { ...next, activeLoans: loansAfterInterest };
  for (const loan of next.activeLoans) {
    if (!isSameDate(loan.maturityDate, input.date)) continue;
    const product = catalog.productsById[loan.productId];
    if (product === undefined) throw new Error(`Unknown active loan product '${loan.productId}'.`);
    const accruedInterest = getAccruedLoanInterest(loan, product, input.date);
    const amountDue = roundCurrency(loan.principal + accruedInterest);
    if (!hasSufficientEconomyCash(nextCash.current, amountDue)) {
      return beginBankruptcyCrisis(next, nextCash, {
        reason: 'loan-maturity',
        date: input.date,
        amountDue,
      });
    }
    nextCash = payLoanObligation(nextCash, loan, input.date, accruedInterest);
    next = { ...next, activeLoans: next.activeLoans.filter((candidate) => candidate !== loan) };
  }
  return { state: next, cash: nextCash, ...(input.isMonthlyUpkeepDate ? { upkeep: input.monthlyUpkeep } : {}) };
}

function beginBankruptcyCrisis(state: EconomyState, cash: CashState, crisis: BankruptcyCrisis, upkeep?: MonthlyUpkeep): EconomySettlementResult {
  return { state: { ...state, bankruptcy: crisis }, cash, ...(upkeep === undefined ? {} : { upkeep }) };
}
function reject(state: EconomyState, cash: CashState, reason: Extract<LoanCommandResult, { readonly status: 'rejected' }>['reason']): LoanCommandResult { return { status: 'rejected', reason, state, cash }; }
function rejectBankruptcyRecovery(state: EconomyState, cash: CashState, reason: Extract<EconomyBankruptcyRecoveryResult, { readonly status: 'rejected' }>['reason']): EconomyBankruptcyRecoveryResult { return { status: 'rejected', reason, state, cash }; }
function toGameDate(dateTime: ReturnType<typeof getCurrentGameDateTime>): GameDate {
  const { hour: _hour, ...date } = dateTime;
  return date;
}
function toDateKey(date: GameDate): string { return `${date.year}-${date.month}-${date.day}`; }
function isSameDate(left: GameDate, right: GameDate): boolean { return left.year === right.year && left.month === right.month && left.day === right.day; }
function isDateBefore(left: GameDate, right: GameDate): boolean { return left.year < right.year || left.year === right.year && (left.month < right.month || left.month === right.month && left.day < right.day); }
/** Returns the interest accrued in the active first-Friday billing cycle. */
export function getAccruedLoanInterest(
  loan: ActiveLoan,
  product: LoanProductDefinition,
  throughDate: GameDate,
): number {
  if (isDateBefore(throughDate, loan.interestAccrualStartDate)) {
    throw new Error(`Interest date must be between the accrual start and next scheduled interest date for '${loan.productId}'.`);
  }
  if (product.monthlyInterestRate === 0) return 0;
  if (isDateBefore(loan.nextInterestDate, throughDate)) {
    throw new Error(`Interest date must be between the accrual start and next scheduled interest date for '${loan.productId}'.`);
  }
  const cycleStart = getPreviousMonthlyUpkeepDate(loan.nextInterestDate);
  const cycleDays = daysBetweenDates(cycleStart, loan.nextInterestDate);
  const elapsedDays = daysBetweenDates(loan.interestAccrualStartDate, throughDate);
  return roundCurrency(loan.principal * product.monthlyInterestRate * elapsedDays / cycleDays);
}

/** Projects the final stub interest still payable on a loan maturity date. */
export function getProjectedLoanMaturityInterest(
  loan: ActiveLoan,
  product: LoanProductDefinition,
): number {
  if (!isDateBefore(loan.nextInterestDate, loan.maturityDate)) {
    return getAccruedLoanInterest(loan, product, loan.maturityDate);
  }
  if (isFirstFriday(loan.maturityDate)) {
    return roundCurrency(loan.principal * product.monthlyInterestRate);
  }
  const cycleStart = getPreviousMonthlyUpkeepDateOrSame(loan.maturityDate);
  const cycleEnd = getNextMonthlyUpkeepDateAfter(cycleStart);
  const elapsedDays = daysBetweenDates(cycleStart, loan.maturityDate);
  const cycleDays = daysBetweenDates(cycleStart, cycleEnd);
  return roundCurrency(loan.principal * product.monthlyInterestRate * elapsedDays / cycleDays);
}

/** Projects a loan's rounded charge on a future shared first-Friday settlement. */
export function getProjectedLoanScheduledInterest(
  loan: ActiveLoan,
  product: LoanProductDefinition,
  scheduledDate: GameDate,
): number {
  if (!isFirstFriday(scheduledDate)) return 0;
  if (isDateBefore(scheduledDate, loan.interestAccrualStartDate)) return 0;
  if (isDateBefore(loan.maturityDate, scheduledDate)) return 0;
  if (isDateBefore(scheduledDate, loan.nextInterestDate)) return 0;
  return isSameDate(scheduledDate, loan.nextInterestDate)
    ? getAccruedLoanInterest(loan, product, scheduledDate)
    : roundCurrency(loan.principal * product.monthlyInterestRate);
}

function payLoanObligation(cash: CashState, loan: ActiveLoan, date: GameDate, interest: number): CashState {
  let nextCash = normalizeEconomyCash(cash);
  if (interest > 0) {
    const interestExpense = attemptCashExpense(nextCash, {
      date,
      amount: interest,
      reason: CashChangeReason.LoanInterest,
      contentId: loan.productId,
    });
    if (interestExpense.status === 'rejected') {
      throw new Error('Loan obligation affordability check disagreed with the interest expense boundary.');
    }
    nextCash = normalizeEconomyCash(interestExpense.cash);
  }
  const principalExpense = attemptCashExpense(nextCash, {
    date,
    amount: loan.principal,
    reason: CashChangeReason.LoanRepayment,
    contentId: loan.productId,
  });
  if (principalExpense.status === 'rejected') {
    throw new Error('Loan obligation affordability check disagreed with the principal expense boundary.');
  }
  return normalizeEconomyCash(principalExpense.cash);
}

function roundCurrency(value: number): number {
  const currencyScale = 1 / LOAN_INTEREST_CURRENCY_UNIT;
  return Math.round((value + Number.EPSILON) * currencyScale) / currencyScale;
}

function hasSufficientEconomyCash(available: number, required: number): boolean {
  const tolerance = Number.EPSILON
    * Math.max(1, Math.abs(available), Math.abs(required))
    * ECONOMY_FLOATING_POINT_TOLERANCE_MULTIPLIER;
  return available + tolerance >= required;
}

function normalizeEconomyCash(cash: CashState): CashState {
  const normalizedCurrent = roundCurrency(cash.current);
  const tolerance = Number.EPSILON
    * Math.max(1, Math.abs(cash.current), Math.abs(normalizedCurrent))
    * ECONOMY_FLOATING_POINT_TOLERANCE_MULTIPLIER;
  if (Math.abs(cash.current - normalizedCurrent) > tolerance) return cash;
  if (Object.is(cash.current, normalizedCurrent)) return cash;
  return {
    ...cash,
    current: normalizedCurrent,
    history: cash.history.map((entry) => entry.balanceAfter === cash.current
      ? { ...entry, balanceAfter: normalizedCurrent }
      : entry),
  };
}

function getNextMonthlyUpkeepDateAfter(date: GameDate): GameDate {
  let next = addGameDays(date, 1);
  while (!isFirstFriday(next)) next = addGameDays(next, 1);
  return next;
}

function getPreviousMonthlyUpkeepDate(date: GameDate): GameDate {
  let previous = addGameDays(date, -1);
  while (!isFirstFriday(previous)) previous = addGameDays(previous, -1);
  return previous;
}

function getPreviousMonthlyUpkeepDateOrSame(date: GameDate): GameDate {
  return isFirstFriday(date) ? date : getPreviousMonthlyUpkeepDate(date);
}

function daysBetweenDates(start: GameDate, end: GameDate): number {
  if (isDateBefore(end, start)) throw new Error('Cannot count days backwards.');
  let date = start;
  let days = 0;
  while (!isSameDate(date, end)) {
    date = addGameDays(date, 1);
    days += 1;
  }
  return days;
}

function addMonths(date: GameDate, months: number, anchorDay: number): GameDate {
  const zeroBasedMonth = date.year * GAME_MONTHS_PER_YEAR + date.month - 1 + months;
  const year = Math.floor(zeroBasedMonth / GAME_MONTHS_PER_YEAR);
  const month = zeroBasedMonth % GAME_MONTHS_PER_YEAR + 1;
  const day = Math.min(anchorDay, getGameDaysInMonth(year, month));
  let next = date;
  while (!isSameDate(next, { year, month, day, weekday: next.weekday })) next = addGameDays(next, 1);
  return next;
}
