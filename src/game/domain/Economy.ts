import { attemptCashExpense, CashChangeReason, recordCashIncome, type CashState } from './Cash';
import type { FacilityCatalog, FacilityManagementState } from './Facilities';
import { getCurrentGameDateTime, getNextMonthlyUpkeepDate, type GameDate, type GameTimeState } from './GameTime';
import { getInstalledServerMonthlyElectricity, type ServerCatalog, type ServerOperationsState } from './ServerOperations';
import { getTotalMonthlyResearcherSalary, type WorkforceState } from './Workforce';

export type LoanProductId = 'small' | 'medium' | 'large';
export type BankruptcyReason = 'monthly-upkeep' | 'loan-maturity';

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
  readonly billingDay: number;
  readonly earliestRepaymentDate: GameDate;
  readonly nextInterestDate: GameDate;
  readonly maturityDate: GameDate;
}

export interface EconomyState {
  readonly activeLoans: readonly ActiveLoan[];
  readonly lastMonthlyUpkeepDateKey: string | null;
  readonly bankruptcy: { readonly reason: BankruptcyReason; readonly date: GameDate } | null;
}

export interface MonthlyUpkeep {
  readonly facilityRent: number;
  readonly serverElectricity: number;
  readonly researcherSalaries: number;
  readonly total: number;
}

export interface EconomyDisplay {
  readonly activeLoans: readonly (ActiveLoan & { readonly repaymentAvailable: boolean })[];
  readonly availableLoanProductIds: readonly LoanProductId[];
  readonly nextMonthlyUpkeep: { readonly date: GameDate; readonly amount: MonthlyUpkeep };
  readonly bankruptcy: EconomyState['bankruptcy'];
}

export type LoanCommandResult =
  | { readonly status: 'success'; readonly state: EconomyState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: 'game-over' | 'unknown-loan-product' | 'loan-product-already-active' | 'repayment-waiting-period' | 'insufficient-cash'; readonly state: EconomyState; readonly cash: CashState };

export interface EconomySettlementResult {
  readonly state: EconomyState;
  readonly cash: CashState;
  readonly upkeep?: MonthlyUpkeep;
}

/** Loan templates are immutable data, so balancing only changes this catalog. */
export function createLoanCatalog(input: readonly LoanProductDefinition[]): LoanCatalog {
  const productsById: Partial<Record<LoanProductId, LoanProductDefinition>> = {};
  for (const product of input) {
    if (productsById[product.id] !== undefined || product.label.trim() === '' || !Number.isFinite(product.principal) || product.principal <= 0 || !Number.isFinite(product.monthlyInterestRate) || product.monthlyInterestRate < 0 || !Number.isInteger(product.termMonths) || product.termMonths <= 0 || !Number.isInteger(product.minimumRepaymentMonths) || product.minimumRepaymentMonths < 0 || product.minimumRepaymentMonths >= product.termMonths) throw new Error(`Invalid loan product '${product.id}'.`);
    productsById[product.id] = Object.freeze({ ...product });
  }
  if (productsById.small === undefined || productsById.medium === undefined || productsById.large === undefined || input.length !== 3) throw new Error('Loan catalog requires small, medium, and large products exactly once.');
  return Object.freeze({ products: Object.freeze([...input].map((product) => productsById[product.id]!)), productsById: Object.freeze(productsById) as Readonly<Record<LoanProductId, LoanProductDefinition>> });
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
  const facilityRent = facilities.facilities.reduce((total, facility) => total + (facilityCatalog.facilitiesById[facility.definitionId]?.monthlyRent ?? 0), 0);
  const serverElectricity = getInstalledServerMonthlyElectricity(servers, serverCatalog);
  const researcherSalaries = getTotalMonthlyResearcherSalary(workforce);
  return { facilityRent, serverElectricity, researcherSalaries, total: facilityRent + serverElectricity + researcherSalaries };
}

/** Read-only economic information for an owning scene/controller, never raw game state. */
export function getEconomyDisplay(state: EconomyState, catalog: LoanCatalog, input: { readonly time: GameTimeState; readonly monthlyUpkeep: MonthlyUpkeep }): EconomyDisplay {
  return {
    activeLoans: state.activeLoans.map((loan) => ({ ...loan, repaymentAvailable: !isDateBefore(getCurrentGameDateTime(input.time), loan.earliestRepaymentDate) })),
    availableLoanProductIds: catalog.products.filter((product) => !state.activeLoans.some((loan) => loan.productId === product.id)).map((product) => product.id),
    nextMonthlyUpkeep: { date: getNextMonthlyUpkeepDate(input.time), amount: input.monthlyUpkeep },
    bankruptcy: state.bankruptcy,
  };
}

export function takeLoan(state: EconomyState, cash: CashState, catalog: LoanCatalog, command: { readonly productId: LoanProductId; readonly date: GameDate }): LoanCommandResult {
  if (state.bankruptcy !== null) return reject(state, cash, 'game-over');
  const product = catalog.productsById[command.productId];
  if (product === undefined) return reject(state, cash, 'unknown-loan-product');
  if (state.activeLoans.some((loan) => loan.productId === product.id)) return reject(state, cash, 'loan-product-already-active');
  const loan: ActiveLoan = { productId: product.id, principal: product.principal, billingDay: command.date.day, earliestRepaymentDate: addMonths(command.date, product.minimumRepaymentMonths, command.date.day), nextInterestDate: addMonths(command.date, 1, command.date.day), maturityDate: addMonths(command.date, product.termMonths, command.date.day) };
  return { status: 'success', state: { ...state, activeLoans: [...state.activeLoans, loan] }, cash: recordCashIncome(cash, { date: command.date, amount: product.principal, reason: CashChangeReason.LoanDisbursement, contentId: product.id }) };
}

export function repayLoan(state: EconomyState, cash: CashState, catalog: LoanCatalog, command: { readonly productId: LoanProductId; readonly date: GameDate }): LoanCommandResult {
  if (state.bankruptcy !== null) return reject(state, cash, 'game-over');
  const loan = state.activeLoans.find((candidate) => candidate.productId === command.productId);
  if (loan === undefined || catalog.productsById[command.productId] === undefined) return reject(state, cash, 'unknown-loan-product');
  if (isDateBefore(command.date, loan.earliestRepaymentDate)) return reject(state, cash, 'repayment-waiting-period');
  const expense = attemptCashExpense(cash, { date: command.date, amount: loan.principal, reason: CashChangeReason.LoanRepayment, contentId: loan.productId });
  if (expense.status === 'rejected') return reject(state, cash, 'insufficient-cash');
  return { status: 'success', state: { ...state, activeLoans: state.activeLoans.filter((candidate) => candidate !== loan) }, cash: expense.cash };
}

/** Processes the user-approved order: upkeep, then interest, then loan maturity. */
export function settleEconomyForDate(state: EconomyState, cash: CashState, catalog: LoanCatalog, input: { readonly date: GameDate; readonly monthlyUpkeep: MonthlyUpkeep; readonly isMonthlyUpkeepDate: boolean }): EconomySettlementResult {
  if (state.bankruptcy !== null) return { state, cash };
  const dateKey = toDateKey(input.date);
  let next = state;
  let nextCash = cash;
  if (input.isMonthlyUpkeepDate && state.lastMonthlyUpkeepDateKey !== dateKey) {
    if (nextCash.current < input.monthlyUpkeep.total) return bankrupt(next, nextCash, 'monthly-upkeep', input.date, input.monthlyUpkeep);
    if (input.monthlyUpkeep.total > 0) {
      const expense = attemptCashExpense(nextCash, { date: input.date, amount: input.monthlyUpkeep.total, reason: CashChangeReason.MonthlyUpkeep });
      if (expense.status === 'rejected') throw new Error('Monthly upkeep affordability check disagreed with expense boundary.');
      nextCash = expense.cash;
    }
    next = { ...next, lastMonthlyUpkeepDateKey: dateKey };
  }
  const loansAfterInterest: ActiveLoan[] = [];
  for (const loan of next.activeLoans) {
    if (!isSameDate(loan.nextInterestDate, input.date)) { loansAfterInterest.push(loan); continue; }
    const product = catalog.productsById[loan.productId];
    if (product === undefined) throw new Error(`Unknown active loan product '${loan.productId}'.`);
    const interest = loan.principal * product.monthlyInterestRate;
    if (interest > 0 && nextCash.current >= interest) {
      const expense = attemptCashExpense(nextCash, { date: input.date, amount: interest, reason: CashChangeReason.LoanInterest, contentId: loan.productId });
      if (expense.status === 'rejected') throw new Error('Interest affordability check disagreed with expense boundary.');
      nextCash = expense.cash;
      loansAfterInterest.push({ ...loan, nextInterestDate: addMonths(input.date, 1, loan.billingDay) });
    } else {
      loansAfterInterest.push({ ...loan, principal: loan.principal + interest, nextInterestDate: addMonths(input.date, 1, loan.billingDay) });
    }
  }
  next = { ...next, activeLoans: loansAfterInterest };
  for (const loan of next.activeLoans) {
    if (!isSameDate(loan.maturityDate, input.date)) continue;
    if (nextCash.current < loan.principal) return bankrupt(next, nextCash, 'loan-maturity', input.date);
    const expense = attemptCashExpense(nextCash, { date: input.date, amount: loan.principal, reason: CashChangeReason.LoanRepayment, contentId: loan.productId });
    if (expense.status === 'rejected') throw new Error('Maturity affordability check disagreed with expense boundary.');
    nextCash = expense.cash;
    next = { ...next, activeLoans: next.activeLoans.filter((candidate) => candidate !== loan) };
  }
  return { state: next, cash: nextCash, ...(input.isMonthlyUpkeepDate ? { upkeep: input.monthlyUpkeep } : {}) };
}

function bankrupt(state: EconomyState, cash: CashState, reason: BankruptcyReason, date: GameDate, upkeep?: MonthlyUpkeep): EconomySettlementResult {
  return { state: { ...state, bankruptcy: { reason, date } }, cash, ...(upkeep === undefined ? {} : { upkeep }) };
}
function reject(state: EconomyState, cash: CashState, reason: Extract<LoanCommandResult, { readonly status: 'rejected' }>['reason']): LoanCommandResult { return { status: 'rejected', reason, state, cash }; }
function toDateKey(date: GameDate): string { return `${date.year}-${date.month}-${date.day}`; }
function isSameDate(left: GameDate, right: GameDate): boolean { return left.year === right.year && left.month === right.month && left.day === right.day; }
function isDateBefore(left: GameDate, right: GameDate): boolean { return left.year < right.year || left.year === right.year && (left.month < right.month || left.month === right.month && left.day < right.day); }
function addMonths(date: GameDate, months: number, billingDay: number): GameDate {
  const zeroBasedMonth = date.year * 12 + date.month - 1 + months;
  const year = Math.floor(zeroBasedMonth / 12);
  const month = zeroBasedMonth % 12 + 1;
  const day = Math.min(billingDay, daysInMonth(year, month));
  let next = date;
  while (!isSameDate(next, { year, month, day, weekday: next.weekday })) next = addOneDay(next);
  return next;
}
function addOneDay(date: GameDate): GameDate {
  const nextDay = date.day + 1;
  const monthRolled = nextDay > daysInMonth(date.year, date.month);
  const month = monthRolled ? date.month === 12 ? 1 : date.month + 1 : date.month;
  const year = monthRolled && date.month === 12 ? date.year + 1 : date.year;
  const weekdays: readonly GameDate['weekday'][] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return { year, month, day: monthRolled ? 1 : nextDay, weekday: weekdays[(weekdays.indexOf(date.weekday) + 1) % weekdays.length]! };
}
function daysInMonth(year: number, month: number): number { return month === 2 ? year % 400 === 0 || year % 4 === 0 && year % 100 !== 0 ? 29 : 28 : [4, 6, 9, 11].includes(month) ? 30 : 31; }
