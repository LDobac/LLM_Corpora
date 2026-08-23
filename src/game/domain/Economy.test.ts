import { describe, expect, it } from 'vitest';
import { CashChangeReason, createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createEconomyState, createLoanCatalog, getBankruptcyRecoveryLoanProductIds, getEconomyDisplay, getMonthlyUpkeep, isLoanProductId, LOAN_PRODUCT_IDS, recoverEconomyFromBankruptcy, repayLoan, settleEconomyForDate, takeLoan } from './Economy';
import { createFacilityCatalog } from './Facilities';
import { createInitialGameTime, GAME_HOURS_PER_DAY } from './GameTime';
import { createServerCatalog } from './ServerOperations';
import { createWorkforceCatalog, createWorkforceState } from './Workforce';

const catalog = createLoanCatalog([
  { id: 'small', label: 'Small', principal: 2_000, monthlyInterestRate: 0.05, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'medium', label: 'Medium', principal: 8_000, monthlyInterestRate: 0.07, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: 'Large', principal: 20_000, monthlyInterestRate: 0.1, termMonths: 12, minimumRepaymentMonths: 3 },
]);
const jan31 = { year: 2026, month: 1, day: 31, weekday: 'saturday' } as const;
const feb6 = { year: 2026, month: 2, day: 6, weekday: 'friday' } as const;
const zeroUpkeep = { facilityRent: 0, serverElectricity: 0, researcherSalaries: 0, total: 0 } as const;

describe('loan and upkeep economy', () => {
  it('derives loan ids, runtime narrowing, and exact catalog membership from one canonical list', () => {
    expect(LOAN_PRODUCT_IDS).toEqual(['small', 'medium', 'large']);
    expect(LOAN_PRODUCT_IDS.every(isLoanProductId)).toBe(true);
    expect(isLoanProductId('enterprise')).toBe(false);
    expect(isLoanProductId(undefined)).toBe(false);
    expect(catalog.products.map((product) => product.id)).toEqual(LOAN_PRODUCT_IDS);
  });

  it('rejects invalid data-defined repayment waiting periods', () => {
    const definitions = [
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 3 },
      { id: 'medium', label: 'Medium', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 3 },
      { id: 'large', label: 'Large', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 3 },
    ] as const;

    expect(() => createLoanCatalog(definitions.map((item) => item.id === 'small' ? { ...item, minimumRepaymentMonths: -1 } : item))).toThrow("Invalid loan product 'small'.");
    expect(() => createLoanCatalog(definitions.map((item) => item.id === 'small' ? { ...item, minimumRepaymentMonths: 12 } : item))).toThrow("Invalid loan product 'small'.");
  });

  it('rejects repayment until the data-defined waiting period ends, then permits full repayment and reuse', () => {
    const interestFreeCatalog = createLoanCatalog(catalog.products.map((product) => ({ ...product, monthlyInterestRate: 0 })));
    const initial = createEconomyState();
    const small = takeLoan(initial, createCashState(0), interestFreeCatalog, { productId: 'small', date: jan31 });
    if (small.status !== 'success') throw new Error('test setup failed');
    const duplicate = takeLoan(small.state, small.cash, interestFreeCatalog, { productId: 'small', date: jan31 });
    const early = repayLoan(small.state, small.cash, interestFreeCatalog, { productId: 'small', date: { year: 2026, month: 4, day: 29, weekday: 'wednesday' } });
    const repaid = repayLoan(small.state, small.cash, interestFreeCatalog, { productId: 'small', date: { year: 2026, month: 4, day: 30, weekday: 'thursday' } });
    if (repaid.status !== 'success') throw new Error('test setup failed');
    const reused = takeLoan(repaid.state, repaid.cash, interestFreeCatalog, { productId: 'small', date: { year: 2026, month: 4, day: 30, weekday: 'thursday' } });

    expect(small).toMatchObject({ status: 'success', cash: { current: 2_000 }, state: { activeLoans: [{ productId: 'small', principal: 2_000, interestAccrualStartDate: jan31, earliestRepaymentDate: { year: 2026, month: 4, day: 30 }, nextInterestDate: feb6, maturityDate: { year: 2027, month: 1, day: 31 } }] } });
    expect(duplicate).toMatchObject({ status: 'rejected', reason: 'loan-product-already-active', state: small.state, cash: small.cash });
    expect(early).toMatchObject({ status: 'rejected', reason: 'repayment-waiting-period', state: small.state, cash: small.cash });
    expect(reused).toMatchObject({ status: 'success', cash: { current: 2_000 } });
  });

  it('uses the last day of February for non-leap and leap-year repayment dates', () => {
    const oneMonthWaitCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 1 },
      { id: 'medium', label: 'Medium', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 1 },
      { id: 'large', label: 'Large', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 1 },
    ]);
    const nonLeap = takeLoan(createEconomyState(), createCashState(0), oneMonthWaitCatalog, { productId: 'small', date: { year: 2027, month: 1, day: 31, weekday: 'sunday' } });
    const leap = takeLoan(createEconomyState(), createCashState(0), oneMonthWaitCatalog, { productId: 'small', date: { year: 2028, month: 1, day: 31, weekday: 'monday' } });
    if (nonLeap.status !== 'success' || leap.status !== 'success') throw new Error('test setup failed');

    expect(nonLeap.state.activeLoans[0]?.earliestRepaymentDate).toMatchObject({ year: 2027, month: 2, day: 28 });
    expect(repayLoan(nonLeap.state, nonLeap.cash, oneMonthWaitCatalog, { productId: 'small', date: { year: 2027, month: 2, day: 27, weekday: 'saturday' } })).toMatchObject({ status: 'rejected', reason: 'repayment-waiting-period' });
    expect(repayLoan(nonLeap.state, nonLeap.cash, oneMonthWaitCatalog, { productId: 'small', date: { year: 2027, month: 2, day: 28, weekday: 'sunday' } })).toMatchObject({ status: 'success' });
    expect(leap.state.activeLoans[0]?.earliestRepaymentDate).toMatchObject({ year: 2028, month: 2, day: 29 });
    expect(repayLoan(leap.state, leap.cash, oneMonthWaitCatalog, { productId: 'small', date: { year: 2028, month: 2, day: 28, weekday: 'monday' } })).toMatchObject({ status: 'rejected', reason: 'repayment-waiting-period' });
    expect(repayLoan(leap.state, leap.cash, oneMonthWaitCatalog, { productId: 'small', date: { year: 2028, month: 2, day: 29, weekday: 'tuesday' } })).toMatchObject({ status: 'success' });
  });

  it('aligns every loan interest date to the next monthly upkeep and prorates the first partial cycle', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, {
      productId: 'small',
      date: { year: 2026, month: 1, day: 20, weekday: 'tuesday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');

    expect(borrowed.state.activeLoans[0]).toMatchObject({
      interestAccrualStartDate: { year: 2026, month: 1, day: 20 },
      nextInterestDate: { year: 2026, month: 2, day: 6, weekday: 'friday' },
    });

    const settled = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });

    expect(settled.cash.current).toBe(1_951.4);
    expect(settled.state.activeLoans[0]).toMatchObject({
      principal: 2_000,
      interestAccrualStartDate: feb6,
      nextInterestDate: { year: 2026, month: 3, day: 6, weekday: 'friday' },
    });
  });

  it('charges one full monthly rate between consecutive upkeep dates and capitalizes an unpaid rounded charge', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, {
      productId: 'small',
      date: { year: 2026, month: 1, day: 20, weekday: 'tuesday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const first = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });

    const second = settleEconomyForDate(first.state, createCashState(99.9), catalog, {
      date: { year: 2026, month: 3, day: 6, weekday: 'friday' },
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });

    expect(second.cash.current).toBe(99.9);
    expect(second.state.activeLoans[0]).toMatchObject({
      principal: 2_100,
      interestAccrualStartDate: { year: 2026, month: 3, day: 6 },
      nextInterestDate: { year: 2026, month: 4, day: 3, weekday: 'friday' },
    });
  });

  it('adds prorated accrued interest to a voluntary repayment and records interest separately', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, {
      productId: 'small',
      date: { year: 2025, month: 11, day: 7, weekday: 'friday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const december = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, {
      date: { year: 2025, month: 12, day: 5, weekday: 'friday' },
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });
    const january = settleEconomyForDate(december.state, december.cash, catalog, {
      date: { year: 2026, month: 1, day: 2, weekday: 'friday' },
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });
    const february = settleEconomyForDate(january.state, january.cash, catalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });

    const repaid = repayLoan(february.state, createCashState(3_000), catalog, {
      productId: 'small',
      date: { year: 2026, month: 2, day: 20, weekday: 'friday' },
    });
    if (repaid.status !== 'success') throw new Error('test setup failed');

    expect(repaid.cash.current).toBe(950);
    expect(repaid.cash.history.slice(-2).map((entry) => [entry.reason, entry.amount])).toEqual([
      [CashChangeReason.LoanInterest, -50],
      [CashChangeReason.LoanRepayment, -2_000],
    ]);
    expect(repaid.state.activeLoans).toEqual([]);
  });

  it('accepts exact 0.1 C equality for both voluntary repayment and maturity', () => {
    const precisionCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 3_000, monthlyInterestRate: 0.02, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 8_000, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 20_000, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const borrowed = takeLoan(createEconomyState(), createCashState(0), precisionCatalog, {
      productId: 'small',
      date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const capitalized = settleEconomyForDate(borrowed.state, createCashState(0), precisionCatalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });
    const feb8 = { year: 2026, month: 2, day: 8, weekday: 'sunday' } as const;

    const repaid = repayLoan(capitalized.state, createCashState(3_062.7), precisionCatalog, {
      productId: 'small',
      date: feb8,
    });
    const maturingState = {
      ...capitalized.state,
      activeLoans: capitalized.state.activeLoans.map((loan) => ({ ...loan, maturityDate: feb8 })),
    };
    const matured = settleEconomyForDate(maturingState, createCashState(3_062.7), precisionCatalog, {
      date: feb8,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: false,
    });

    expect(capitalized.state.activeLoans[0]?.principal).toBe(3_058.3);
    expect(repaid).toMatchObject({ status: 'success', cash: { current: 0 }, state: { activeLoans: [] } });
    expect(matured).toMatchObject({ cash: { current: 0 }, state: { activeLoans: [], bankruptcy: null } });
  });

  it('includes the final partial-cycle interest in a non-upkeep-day maturity obligation', () => {
    const oneMonthCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 2_000, monthlyInterestRate: 0.05, termMonths: 1, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 8_000, monthlyInterestRate: 0.07, termMonths: 1, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 20_000, monthlyInterestRate: 0.1, termMonths: 1, minimumRepaymentMonths: 0 },
    ]);
    const borrowed = takeLoan(createEconomyState(), createCashState(0), oneMonthCatalog, {
      productId: 'small',
      date: { year: 2026, month: 1, day: 20, weekday: 'tuesday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const firstInterest = settleEconomyForDate(borrowed.state, borrowed.cash, oneMonthCatalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });

    const matured = settleEconomyForDate(firstInterest.state, createCashState(2_049.9), oneMonthCatalog, {
      date: { year: 2026, month: 2, day: 20, weekday: 'friday' },
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: false,
    });

    expect(matured.state.bankruptcy).toMatchObject({
      reason: 'loan-maturity',
      amountDue: 2_050,
    });
    expect(matured.cash.current).toBe(2_049.9);
  });

  it('charges sufficient interest, capitalizes insufficient interest, and uses the increased principal next month', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: { year: 2026, month: 1, day: 2, weekday: 'friday' } });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const paid = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, { date: feb6, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: true });
    const short = settleEconomyForDate(borrowed.state, createCashState(99), catalog, { date: feb6, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: true });
    const compounded = settleEconomyForDate(short.state, short.cash, catalog, { date: { year: 2026, month: 3, day: 6, weekday: 'friday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: true });

    expect(paid.cash.current).toBe(1_900);
    expect(paid.state.activeLoans[0]).toMatchObject({ principal: 2_000, nextInterestDate: { year: 2026, month: 3, day: 6 } });
    expect(short.cash.current).toBe(99);
    expect(short.state.activeLoans[0]).toMatchObject({ principal: 2_100 });
    expect(compounded.state.activeLoans[0]).toMatchObject({ principal: 2_205 });
  });

  it('settles upkeep before interest and maturity, then permanently blocks loan commands after bankruptcy', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const failedUpkeep = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, { date: feb6, monthlyUpkeep: { facilityRent: 2_001, serverElectricity: 0, researcherSalaries: 0, total: 2_001 }, isMonthlyUpkeepDate: true });
    const blocked = takeLoan(failedUpkeep.state, failedUpkeep.cash, catalog, { productId: 'medium', date: feb6 });

    expect(failedUpkeep).toMatchObject({ state: { bankruptcy: { reason: 'monthly-upkeep', date: feb6 }, activeLoans: borrowed.state.activeLoans }, cash: borrowed.cash });
    expect(blocked).toMatchObject({ status: 'rejected', reason: 'game-over' });
  });

  it('records upkeep only once per payment date and bankrupts an unpaid maturity after interest', () => {
    const paidOnce = settleEconomyForDate(createEconomyState(), createCashState(100), catalog, { date: feb6, monthlyUpkeep: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, total: 60 }, isMonthlyUpkeepDate: true });
    const repeated = settleEconomyForDate(paidOnce.state, paidOnce.cash, catalog, { date: feb6, monthlyUpkeep: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, total: 60 }, isMonthlyUpkeepDate: true });
    const oneMonthCatalog = createLoanCatalog(catalog.products.map((product) => ({ ...product, termMonths: 1, minimumRepaymentMonths: 0 })));
    const borrowed = takeLoan(createEconomyState(), createCashState(0), oneMonthCatalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const firstInterest = settleEconomyForDate(borrowed.state, borrowed.cash, oneMonthCatalog, { date: feb6, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: true });
    const maturity = settleEconomyForDate(firstInterest.state, createCashState(0), oneMonthCatalog, { date: { year: 2026, month: 2, day: 28, weekday: 'saturday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: false });

    expect(repeated.cash).toEqual(paidOnce.cash);
    expect(maturity.state.bankruptcy).toMatchObject({ reason: 'loan-maturity' });
  });

  it('shows the next upkeep estimate and only loan products without an active loan', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: { year: 2026, month: 1, day: 3, weekday: 'saturday' } });
    if (borrowed.status !== 'success') throw new Error('test setup failed');

    const display = getEconomyDisplay(borrowed.state, catalog, { time: createInitialGameTime(), monthlyUpkeep: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, total: 60 } });

    expect(display).toMatchObject({
      activeLoans: [{ productId: 'small', repaymentAvailable: false, earliestRepaymentDate: { year: 2026, month: 4, day: 3 } }],
      availableLoanProductIds: ['medium', 'large'],
      nextMonthlyUpkeep: { date: feb6, amount: { total: 60 } },
      nextScheduledPayment: {
        date: feb6,
        daysUntilDue: 34,
        amount: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, loanInterest: 97.1, total: 157.1 },
      },
    });
  });

  it('rounds each loan interest before summing and normalizes the displayed aggregate to 0.1 C', () => {
    const roundingCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 1, monthlyInterestRate: 0.05, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 1, monthlyInterestRate: 0.15, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 1, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const loanDate = { year: 2026, month: 1, day: 2, weekday: 'friday' } as const;
    const small = takeLoan(createEconomyState(), createCashState(0), roundingCatalog, { productId: 'small', date: loanDate });
    if (small.status !== 'success') throw new Error('test setup failed');
    const medium = takeLoan(small.state, small.cash, roundingCatalog, { productId: 'medium', date: loanDate });
    if (medium.status !== 'success') throw new Error('test setup failed');

    const display = getEconomyDisplay(medium.state, roundingCatalog, {
      time: createInitialGameTime(),
      monthlyUpkeep: zeroUpkeep,
    });

    expect(display.nextScheduledPayment.amount).toMatchObject({
      loanInterest: 0.3,
      total: 0.3,
    });
  });

  it('excludes a loan that matures before the next first-Friday scheduled payment', () => {
    const oneMonthCatalog = createLoanCatalog(catalog.products.map((product) => ({ ...product, termMonths: 1, minimumRepaymentMonths: 0 })));
    const borrowed = takeLoan(createEconomyState(), createCashState(0), oneMonthCatalog, {
      productId: 'small',
      date: { year: 2026, month: 1, day: 20, weekday: 'tuesday' },
    });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const firstInterest = settleEconomyForDate(borrowed.state, borrowed.cash, oneMonthCatalog, {
      date: feb6,
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: true,
    });
    const timeAfterFirstInterest = {
      ...createInitialGameTime(),
      elapsedGameHours: 35 * GAME_HOURS_PER_DAY,
    };

    const display = getEconomyDisplay(firstInterest.state, oneMonthCatalog, {
      time: timeAfterFirstInterest,
      monthlyUpkeep: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, total: 60 },
    });

    expect(display.nextScheduledPayment).toMatchObject({
      date: { year: 2026, month: 3, day: 6, weekday: 'friday' },
      amount: { loanInterest: 0, total: 60 },
    });
  });

  it('uses upkeep then interest then maturity when all three fall on the same date', () => {
    const oneMonthCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0.1, termMonths: 1, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 800, monthlyInterestRate: 0, termMonths: 1, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 2_000, monthlyInterestRate: 0, termMonths: 1, minimumRepaymentMonths: 0 },
    ]);
    const jan6 = { year: 2026, month: 1, day: 6, weekday: 'tuesday' } as const;
    const borrowed = takeLoan(createEconomyState(), createCashState(0), oneMonthCatalog, { productId: 'small', date: jan6 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const settled = settleEconomyForDate(borrowed.state, createCashState(15), oneMonthCatalog, { date: feb6, monthlyUpkeep: { facilityRent: 10, serverElectricity: 0, researcherSalaries: 0, total: 10 }, isMonthlyUpkeepDate: true });

    expect(settled).toMatchObject({ cash: { current: 5 }, state: { lastMonthlyUpkeepDateKey: '2026-2-6', bankruptcy: { reason: 'loan-maturity', amountDue: 108.9 }, activeLoans: [{ principal: 108.9 }] } });
  });

  it('offers only inactive loan products whose principal plus current cash covers the pending obligation', () => {
    const recoveryCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 300, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const borrowed = takeLoan(createEconomyState(), createCashState(0), recoveryCatalog, { productId: 'medium', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const pending = {
      ...borrowed.state,
      bankruptcy: {
        reason: 'monthly-upkeep' as const,
        date: feb6,
        amountDue: 250,
      },
    };

    expect(getBankruptcyRecoveryLoanProductIds(pending, createCashState(50), recoveryCatalog)).toEqual(['large']);
    expect(getBankruptcyRecoveryLoanProductIds({
      ...pending,
      bankruptcy: { reason: 'developer-cheat', date: feb6, amountDue: 0 },
    }, createCashState(50), recoveryCatalog)).toEqual(['small', 'large']);
  });

  it('rejects an ineligible recovery product without changing cash, loans, or the pending obligation', () => {
    const recoveryCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 300, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const cash = createCashState(50);
    const pending = {
      ...createEconomyState(),
      bankruptcy: { reason: 'monthly-upkeep' as const, date: feb6, amountDue: 250 },
    };

    expect(recoverEconomyFromBankruptcy(pending, cash, recoveryCatalog, 'small')).toEqual({
      status: 'rejected',
      reason: 'loan-does-not-cover-obligation',
      state: pending,
      cash,
    });
  });

  it('takes a real loan and immediately pays pending monthly upkeep before clearing the crisis', () => {
    const recoveryCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 300, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const pending = settleEconomyForDate(createEconomyState(), createCashState(50), recoveryCatalog, {
      date: feb6,
      monthlyUpkeep: { facilityRent: 120, serverElectricity: 0, researcherSalaries: 0, total: 120 },
      isMonthlyUpkeepDate: true,
    });

    const recovered = recoverEconomyFromBankruptcy(pending.state, pending.cash, recoveryCatalog, 'small');
    if (recovered.status !== 'success') throw new Error(`recovery failed: ${recovered.reason}`);

    expect(recovered.state).toMatchObject({
      bankruptcy: null,
      lastMonthlyUpkeepDateKey: '2026-2-6',
      activeLoans: [{ productId: 'small', principal: 100 }],
    });
    expect(recovered.cash.current).toBe(30);
    expect(recovered.cash.history.map((entry) => entry.reason)).toEqual([
      CashChangeReason.LoanDisbursement,
      CashChangeReason.MonthlyUpkeep,
    ]);
  });

  it('takes a different product and immediately repays the matured loan before clearing the crisis', () => {
    const recoveryCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 1, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 500, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const borrowed = takeLoan(createEconomyState(), createCashState(0), recoveryCatalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const maturity = settleEconomyForDate(borrowed.state, createCashState(10), recoveryCatalog, {
      date: { year: 2026, month: 2, day: 28, weekday: 'saturday' },
      monthlyUpkeep: zeroUpkeep,
      isMonthlyUpkeepDate: false,
    });

    const recovered = recoverEconomyFromBankruptcy(maturity.state, maturity.cash, recoveryCatalog, 'medium');
    if (recovered.status !== 'success') throw new Error(`recovery failed: ${recovered.reason}`);

    expect(recovered.state).toMatchObject({
      bankruptcy: null,
      activeLoans: [{ productId: 'medium', principal: 200 }],
    });
    expect(recovered.cash.current).toBe(110);
    expect(recovered.cash.history.map((entry) => [entry.reason, entry.contentId])).toEqual([
      [CashChangeReason.LoanDisbursement, 'medium'],
      [CashChangeReason.LoanRepayment, 'small'],
    ]);
  });

  it('continues the remaining same-day settlement after recovery instead of skipping a later maturity', () => {
    const recoveryCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'medium', label: 'Medium', principal: 200, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
      { id: 'large', label: 'Large', principal: 300, monthlyInterestRate: 0, termMonths: 12, minimumRepaymentMonths: 0 },
    ]);
    const maturityLoan = {
      productId: 'medium' as const,
      principal: 80,
      interestAccrualStartDate: feb6,
      earliestRepaymentDate: feb6,
      nextInterestDate: { year: 2026, month: 3, day: 6, weekday: 'friday' as const },
      maturityDate: feb6,
    };
    const upkeepCrisis = settleEconomyForDate(
      { ...createEconomyState(), activeLoans: [maturityLoan] },
      createCashState(0),
      recoveryCatalog,
      {
        date: feb6,
        monthlyUpkeep: { facilityRent: 50, serverElectricity: 0, researcherSalaries: 0, total: 50 },
        isMonthlyUpkeepDate: true,
      },
    );

    const recovered = recoverEconomyFromBankruptcy(upkeepCrisis.state, upkeepCrisis.cash, recoveryCatalog, 'small');
    if (recovered.status !== 'success') throw new Error(`recovery failed: ${recovered.reason}`);

    expect(recovered).toMatchObject({
      state: {
        lastMonthlyUpkeepDateKey: '2026-2-6',
        bankruptcy: { reason: 'loan-maturity', date: feb6, amountDue: 80 },
      },
      cash: { current: 50 },
    });
  });

  it('sums contracted-facility rent, installed-server electricity, and every researcher salary', () => {
    const costs = createCostCatalog([{ contentId: 'rack', amount: 1 }, { contentId: 'server', amount: 1 }, { contentId: 'hire', amount: 1 }]);
    const facilityCatalog = createFacilityCatalog({
      facilities: [
        { id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
        { id: 'office', visualKey: 'office', monthlyRent: 100, floorTiles: [{ x: 0, y: 0 }] },
      ],
      inventoryItems: [
        { id: 'rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'rack', footprint: { width: 1, height: 1 } },
        { id: 'server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server' },
      ],
    }, costs);
    const serverCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [{ definitionId: 'rack', totalU: 12 }], servers: [{ definitionId: 'server', requiredU: 1, capacityPerDay: 10, monthlyElectricity: 30 }] }, facilityCatalog);
    const workforceCatalog = createWorkforceCatalog({
      founderResearchPower: 1,
      founderIdentity: { displayName: 'Founder', appearanceProfileId: 'founder' },
      researchPowerPolicy: {
        nearbyFurnitureBonusAggregation: 'maximum',
        founderNearbyFurnitureBonus: 'excluded',
      },
      researcherIdentities: [{ displayName: 'Researcher', gender: 'female' }],
      researcherAppearanceProfiles: [{ id: 'researcher', gender: 'female' }],
      candidateCount: 1,
      rerollCooldownGameHours: 1,
      ranks: [
      { rank: 1, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 2, researchPower: 2, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 3, researchPower: 3, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 4, researchPower: 4, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 5, researchPower: 5, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      ],
    }, costs);
    const workforce = { ...createWorkforceState(workforceCatalog, () => 0), researchers: [
      { id: 'assigned', displayName: 'Assigned', appearanceProfileId: 'researcher', rank: 1 as const, researchPower: 1, monthlySalary: 40, assignment: { seatItemId: 'seat-1' } },
      { id: 'unassigned', displayName: 'Unassigned', appearanceProfileId: 'researcher', rank: 2 as const, researchPower: 2, monthlySalary: 60, assignment: null },
    ] };

    expect(getMonthlyUpkeep(
      { facilities: [
        { id: 'home', definitionId: 'home', placedItems: [{ itemId: 'rack-1', definitionId: 'rack', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'player-managed' }] },
        { id: 'office-1', definitionId: 'office', placedItems: [{ itemId: 'rack-2', definitionId: 'rack', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'player-managed' }] },
      ], inventory: [] },
      { installedServers: [{ serverItemId: 'server-1', definitionId: 'server', rackItemId: 'rack-1', startU: 1 }, { serverItemId: 'server-2', definitionId: 'server', rackItemId: 'rack-2', startU: 1 }] },
      workforce,
      facilityCatalog,
      serverCatalog,
    )).toEqual({ facilityRent: 100, serverElectricity: 60, researcherSalaries: 100, total: 260 });
  });

  it('fails fast when an owned facility references a definition outside the catalog', () => {
    const costs = createCostCatalog([{ contentId: 'rack', amount: 1 }, { contentId: 'server', amount: 1 }, { contentId: 'hire', amount: 1 }]);
    const facilityCatalog = createFacilityCatalog({
      facilities: [{ id: 'home', visualKey: 'home', monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] }],
      inventoryItems: [
        { id: 'rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'rack', footprint: { width: 1, height: 1 } },
        { id: 'server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server' },
      ],
    }, costs);
    const serverCatalog = createServerCatalog({
      personalPcCapacityPerDay: 15,
      racks: [{ definitionId: 'rack', totalU: 12 }],
      servers: [{ definitionId: 'server', requiredU: 1, capacityPerDay: 10, monthlyElectricity: 30 }],
    }, facilityCatalog);
    const workforceCatalog = createWorkforceCatalog({
      founderResearchPower: 1,
      founderIdentity: { displayName: 'Founder', appearanceProfileId: 'founder' },
      researchPowerPolicy: { nearbyFurnitureBonusAggregation: 'maximum', founderNearbyFurnitureBonus: 'excluded' },
      researcherIdentities: [{ displayName: 'Researcher', gender: 'female' }],
      researcherAppearanceProfiles: [{ id: 'researcher', gender: 'female' }],
      candidateCount: 1,
      rerollCooldownGameHours: 1,
      ranks: [
        { rank: 1, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
        { rank: 2, researchPower: 2, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
        { rank: 3, researchPower: 3, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
        { rank: 4, researchPower: 4, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
        { rank: 5, researchPower: 5, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      ],
    }, costs);

    expect(() => getMonthlyUpkeep(
      { facilities: [{ id: 'orphan-office', definitionId: 'missing-facility-definition', placedItems: [] }], inventory: [] },
      { installedServers: [] },
      createWorkforceState(workforceCatalog, () => 0),
      facilityCatalog,
      serverCatalog,
    )).toThrow("Unknown owned facility definition 'missing-facility-definition'.");
  });
});
