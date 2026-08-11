import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import { createEconomyState, createLoanCatalog, getEconomyDisplay, getMonthlyUpkeep, repayLoan, settleEconomyForDate, takeLoan } from './Economy';
import { createFacilityCatalog } from './Facilities';
import { createInitialGameTime } from './GameTime';
import { createServerCatalog } from './ServerOperations';
import { createWorkforceCatalog, createWorkforceState } from './Workforce';

const catalog = createLoanCatalog([
  { id: 'small', label: 'Small', principal: 2_000, monthlyInterestRate: 0.05, termMonths: 12 },
  { id: 'medium', label: 'Medium', principal: 8_000, monthlyInterestRate: 0.07, termMonths: 12 },
  { id: 'large', label: 'Large', principal: 20_000, monthlyInterestRate: 0.1, termMonths: 12 },
]);
const jan31 = { year: 2026, month: 1, day: 31, weekday: 'saturday' } as const;
const feb6 = { year: 2026, month: 2, day: 6, weekday: 'friday' } as const;
const zeroUpkeep = { facilityRent: 0, serverElectricity: 0, researcherSalaries: 0, total: 0 } as const;

describe('loan and upkeep economy', () => {
  it('offers each data-defined loan once, disburses its fixed value, and permits reuse after full repayment', () => {
    const initial = createEconomyState();
    const small = takeLoan(initial, createCashState(0), catalog, { productId: 'small', date: jan31 });
    if (small.status !== 'success') throw new Error('test setup failed');
    const duplicate = takeLoan(small.state, small.cash, catalog, { productId: 'small', date: jan31 });
    const repaid = repayLoan(small.state, small.cash, catalog, { productId: 'small', date: jan31 });
    if (repaid.status !== 'success') throw new Error('test setup failed');
    const reused = takeLoan(repaid.state, repaid.cash, catalog, { productId: 'small', date: jan31 });

    expect(small).toMatchObject({ status: 'success', cash: { current: 2_000 }, state: { activeLoans: [{ productId: 'small', principal: 2_000, nextInterestDate: { year: 2026, month: 2, day: 28 }, maturityDate: { year: 2027, month: 1, day: 31 } }] } });
    expect(duplicate).toMatchObject({ status: 'rejected', reason: 'loan-product-already-active', state: small.state, cash: small.cash });
    expect(reused).toMatchObject({ status: 'success', cash: { current: 2_000 } });
  });

  it('charges sufficient interest, capitalizes insufficient interest, and uses the increased principal next month', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const paid = settleEconomyForDate(borrowed.state, borrowed.cash, catalog, { date: { year: 2026, month: 2, day: 28, weekday: 'saturday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: false });
    const short = settleEconomyForDate(borrowed.state, createCashState(99), catalog, { date: { year: 2026, month: 2, day: 28, weekday: 'saturday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: false });
    const compounded = settleEconomyForDate(short.state, short.cash, catalog, { date: { year: 2026, month: 3, day: 31, weekday: 'tuesday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: false });

    expect(paid.cash.current).toBe(1_900);
    expect(paid.state.activeLoans[0]).toMatchObject({ principal: 2_000, nextInterestDate: { year: 2026, month: 3, day: 31 } });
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
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const maturity = settleEconomyForDate(borrowed.state, createCashState(0), catalog, { date: { year: 2027, month: 1, day: 31, weekday: 'sunday' }, monthlyUpkeep: zeroUpkeep, isMonthlyUpkeepDate: false });

    expect(repeated.cash).toEqual(paidOnce.cash);
    expect(maturity.state.bankruptcy).toMatchObject({ reason: 'loan-maturity' });
  });

  it('shows the next upkeep estimate and only loan products without an active loan', () => {
    const borrowed = takeLoan(createEconomyState(), createCashState(0), catalog, { productId: 'small', date: jan31 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');

    const display = getEconomyDisplay(borrowed.state, catalog, { time: createInitialGameTime(), monthlyUpkeep: { facilityRent: 10, serverElectricity: 20, researcherSalaries: 30, total: 60 } });

    expect(display).toMatchObject({ availableLoanProductIds: ['medium', 'large'], nextMonthlyUpkeep: { date: feb6, amount: { total: 60 } } });
  });

  it('uses upkeep then interest then maturity when all three fall on the same date', () => {
    const oneMonthCatalog = createLoanCatalog([
      { id: 'small', label: 'Small', principal: 100, monthlyInterestRate: 0.1, termMonths: 1 },
      { id: 'medium', label: 'Medium', principal: 800, monthlyInterestRate: 0, termMonths: 1 },
      { id: 'large', label: 'Large', principal: 2_000, monthlyInterestRate: 0, termMonths: 1 },
    ]);
    const jan6 = { year: 2026, month: 1, day: 6, weekday: 'tuesday' } as const;
    const borrowed = takeLoan(createEconomyState(), createCashState(0), oneMonthCatalog, { productId: 'small', date: jan6 });
    if (borrowed.status !== 'success') throw new Error('test setup failed');
    const settled = settleEconomyForDate(borrowed.state, createCashState(15), oneMonthCatalog, { date: feb6, monthlyUpkeep: { facilityRent: 10, serverElectricity: 0, researcherSalaries: 0, total: 10 }, isMonthlyUpkeepDate: true });

    expect(settled).toMatchObject({ cash: { current: 5 }, state: { lastMonthlyUpkeepDateKey: '2026-2-6', bankruptcy: { reason: 'loan-maturity' }, activeLoans: [{ principal: 110 }] } });
  });

  it('sums contracted-facility rent, installed-server electricity, and every researcher salary', () => {
    const costs = createCostCatalog([{ contentId: 'rack', amount: 1 }, { contentId: 'server', amount: 1 }, { contentId: 'hire', amount: 1 }]);
    const facilityCatalog = createFacilityCatalog({
      facilities: [
        { id: 'home', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: [{ x: 0, y: 0 }] },
        { id: 'office', visualKey: 'office', releasable: true, monthlyRent: 100, floorTiles: [{ x: 0, y: 0 }] },
      ],
      inventoryItems: [
        { id: 'rack', kind: 'server-rack', visualKey: 'rack', purchaseCostContentId: 'rack', footprint: { width: 1, height: 1 } },
        { id: 'server', kind: 'server', visualKey: 'server', purchaseCostContentId: 'server' },
      ],
    }, costs);
    const serverCatalog = createServerCatalog({ personalPcCapacityPerDay: 15, racks: [{ definitionId: 'rack', totalU: 12 }], servers: [{ definitionId: 'server', requiredU: 1, capacityPerDay: 10, monthlyElectricity: 30 }] }, facilityCatalog);
    const workforceCatalog = createWorkforceCatalog({ founderResearchPower: 1, candidateCount: 1, rerollCooldownGameHours: 1, ranks: [
      { rank: 1, researchPower: 1, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 2, researchPower: 2, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 3, researchPower: 3, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 4, researchPower: 4, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
      { rank: 5, researchPower: 5, monthlySalary: { min: 1, max: 1 }, hiringCostContentId: 'hire' },
    ] }, costs);
    const workforce = { ...createWorkforceState(workforceCatalog, () => 0), researchers: [
      { id: 'assigned', rank: 1 as const, researchPower: 1, monthlySalary: 40, assignment: { seatItemId: 'seat-1' } },
      { id: 'unassigned', rank: 2 as const, researchPower: 2, monthlySalary: 60, assignment: null },
    ] };

    expect(getMonthlyUpkeep(
      { facilities: [{ id: 'home', definitionId: 'home', placedItems: [] }, { id: 'office-1', definitionId: 'office', placedItems: [] }], inventory: [] },
      { installedServers: [{ serverItemId: 'server-1', definitionId: 'server', rackItemId: 'rack-1' }, { serverItemId: 'server-2', definitionId: 'server', rackItemId: 'rack-2' }] },
      workforce,
      facilityCatalog,
      serverCatalog,
    )).toEqual({ facilityRent: 100, serverElectricity: 60, researcherSalaries: 100, total: 260 });
  });
});
