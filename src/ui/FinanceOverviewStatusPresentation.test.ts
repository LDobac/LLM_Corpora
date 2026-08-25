import { describe, expect, it } from 'vitest';
import type { DailyCashSummary } from '../game/domain/Cash';
import {
  createFinanceOverviewStatusPresentation,
  type FinanceOverviewStatusPresentationInput,
} from './FinanceOverviewStatusPresentation';

describe('finance overview status presentation', () => {
  it('structures the current finances and operating state into three primary and four operating metrics', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      cash: 22_292_609,
      financeHistory: [cashSummary(-125), cashSummary(977.9)],
      nextScheduledPayment: {
        date: { year: 2026, month: 2, day: 6, weekday: 'friday' },
        total: 603,
      },
      customerCount: 50,
      dailyRevenue: 90.9,
      researchValue: '기초 연구 · 42%',
      promotionValue: '지역 캠페인 · 3일',
      activeLoanCount: 1,
    }));

    expect(result).toEqual({
      financialRisk: false,
      paymentAffordable: true,
      hasLoanMaturityShortfallRisk: false,
      status: {
        label: 'financial-status-label',
        value: 'financial-safe-value',
        tone: 'neutral',
      },
      primaryMetrics: [
        {
          id: 'cash',
          label: 'cash-label',
          value: 'currency:22292609',
          tone: 'neutral',
        },
        {
          id: 'latest-daily-net-change',
          label: 'net-change-label',
          value: 'signed:977.9',
          tone: 'positive',
        },
        {
          id: 'next-scheduled-payment',
          label: 'scheduled-payment-label',
          value: 'currency:603',
          secondaryValue: 'date:2026-02-06',
          tone: 'neutral',
        },
      ],
      operatingMetrics: [
        {
          id: 'customers-and-daily-revenue',
          label: 'customers-revenue-label',
          value: 'customers:50,revenue:90.9',
          tone: 'neutral',
        },
        {
          id: 'research',
          label: 'research-label',
          value: '기초 연구 · 42%',
          tone: 'neutral',
        },
        {
          id: 'promotion',
          label: 'promotion-label',
          value: '지역 캠페인 · 3일',
          tone: 'neutral',
        },
        {
          id: 'active-loans',
          label: 'active-loans-label',
          value: 'loans:1',
          tone: 'neutral',
        },
      ],
      riskAlert: {
        title: 'risk-title',
        message: 'payment-payable',
        tone: 'neutral',
      },
    });
  });

  it('uses zero as the latest daily net change when there is no finance history', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({ financeHistory: [] }));

    expect(result.primaryMetrics[1]).toEqual({
      id: 'latest-daily-net-change',
      label: 'net-change-label',
      value: 'signed:0',
      tone: 'neutral',
    });
  });

  it.each([
    {
      name: 'the next scheduled payment is unaffordable',
      input: { cash: 599, nextScheduledPayment: { date: scheduledDate, total: 600 } },
      paymentAffordable: false,
      maturityRisk: false,
    },
    {
      name: 'a loan maturity shortfall exists',
      input: {
        cash: 600,
        nextScheduledPayment: { date: scheduledDate, total: 600 },
        loanMaturityRisks: [{ date: maturityDate, shortfall: 50 }],
      },
      paymentAffordable: true,
      maturityRisk: true,
    },
  ])('marks financial risk only when $name', ({ input, paymentAffordable, maturityRisk }) => {
    const result = createFinanceOverviewStatusPresentation(createInput(input));

    expect(result).toMatchObject({
      financialRisk: true,
      paymentAffordable,
      hasLoanMaturityShortfallRisk: maturityRisk,
      status: {
        label: 'financial-status-label',
        value: 'financial-risk-value',
        tone: 'danger',
      },
    });
  });

  it('does not invent a reserve threshold when cash exactly covers the scheduled payment', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      cash: 600,
      nextScheduledPayment: { date: scheduledDate, total: 600 },
    }));

    expect(result).toMatchObject({
      financialRisk: false,
      paymentAffordable: true,
      status: { value: 'financial-safe-value', tone: 'neutral' },
      riskAlert: { title: 'risk-title', message: 'payment-payable', tone: 'neutral' },
    });
  });

  it('reports the exact scheduled-payment shortfall inside the integrated risk alert', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      cash: 599,
      nextScheduledPayment: { date: scheduledDate, total: 600 },
    }));

    expect(result.riskAlert).toEqual({
      title: 'risk-title',
      message: 'payment-shortfall:1',
      tone: 'danger',
    });
  });

  it('includes every maturity date and exact shortfall in the integrated risk message', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      cash: 1_000,
      nextScheduledPayment: { date: scheduledDate, total: 600 },
      loanMaturityRisks: [
        { date: maturityDate, shortfall: 400 },
        { date: laterMaturityDate, shortfall: 75.5 },
      ],
    }));

    expect(result.riskAlert).toEqual({
      title: 'risk-title',
      message: [
        'payment-payable',
        'maturity-shortfall:2026-02-10:400',
        'maturity-shortfall:2026-03-01:75.5',
      ].join(' · '),
      tone: 'danger',
    });
  });

  it('marks the loan metric, rather than otherwise affordable cash, for a maturity-only risk', () => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      cash: 1_000,
      nextScheduledPayment: { date: scheduledDate, total: 600 },
      loanMaturityRisks: [{ date: maturityDate, shortfall: 400 }],
    }));

    expect(result.primaryMetrics.every((metric) => metric.tone !== 'danger')).toBe(true);
    expect(result.operatingMetrics.slice(0, -1).every((metric) => metric.tone !== 'danger')).toBe(true);
    expect(result.operatingMetrics[3].tone).toBe('danger');
    expect(result.riskAlert.tone).toBe('danger');
  });

  it.each([
    { netChange: -0.1, tone: 'negative' },
    { netChange: 0, tone: 'neutral' },
    { netChange: 0.1, tone: 'positive' },
  ] as const)('maps a $netChange latest net change to the $tone tone', ({ netChange, tone }) => {
    const result = createFinanceOverviewStatusPresentation(createInput({
      financeHistory: [cashSummary(netChange)],
    }));

    expect(result.primaryMetrics[1].tone).toBe(tone);
  });
});

const scheduledDate = { year: 2026, month: 2, day: 6, weekday: 'friday' } as const;
const maturityDate = { year: 2026, month: 2, day: 10, weekday: 'tuesday' } as const;
const laterMaturityDate = { year: 2026, month: 3, day: 1, weekday: 'sunday' } as const;

const copy: FinanceOverviewStatusPresentationInput['copy'] = {
  labels: {
    cash: 'cash-label',
    latestDailyNetChange: 'net-change-label',
    nextScheduledPayment: 'scheduled-payment-label',
    customersAndDailyRevenue: 'customers-revenue-label',
    research: 'research-label',
    promotion: 'promotion-label',
    activeLoans: 'active-loans-label',
    financialStatus: 'financial-status-label',
  },
  values: {
    financialSafe: 'financial-safe-value',
    financialRisk: 'financial-risk-value',
  },
  riskAlert: {
    title: 'risk-title',
    paymentPayable: 'payment-payable',
    paymentShortfall: (shortfall) => `payment-shortfall:${shortfall}`,
    loanMaturityShortfall: (date, shortfall) => [
      'maturity-shortfall',
      `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`,
      shortfall,
    ].join(':'),
  },
  formatCurrency: (value) => `currency:${value}`,
  formatSignedCurrency: (value) => `signed:${value}`,
  formatDate: (date) => `date:${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`,
  formatCustomersAndDailyRevenue: (customers, revenue) => `customers:${customers},revenue:${revenue}`,
  formatActiveLoanCount: (count) => `loans:${count}`,
};

function createInput(
  overrides: Partial<FinanceOverviewStatusPresentationInput> = {},
): FinanceOverviewStatusPresentationInput {
  return {
    cash: 1_000,
    financeHistory: [cashSummary(25)],
    nextScheduledPayment: { date: scheduledDate, total: 600 },
    customerCount: 12,
    dailyRevenue: 45.5,
    researchValue: 'research-value',
    promotionValue: 'promotion-value',
    activeLoanCount: 0,
    loanMaturityRisks: [],
    copy,
    ...overrides,
  };
}

function cashSummary(netChange: number): DailyCashSummary {
  return {
    date: { year: 2026, month: 1, day: 3, weekday: 'saturday' },
    openingBalance: 0,
    income: Math.max(0, netChange),
    expense: Math.max(0, -netChange),
    netChange,
    closingBalance: netChange,
    entries: [],
  };
}
