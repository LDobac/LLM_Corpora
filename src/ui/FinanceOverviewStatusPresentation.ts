import type { DailyCashSummary } from '../game/domain/Cash';
import type { GameDate } from '../game/domain/GameTime';

export type FinanceOverviewStatusTone = 'neutral' | 'positive' | 'negative' | 'danger';

export type FinanceOverviewPrimaryMetricId =
  | 'cash'
  | 'latest-daily-net-change'
  | 'next-scheduled-payment';

export type FinanceOverviewOperatingMetricId =
  | 'customers-and-daily-revenue'
  | 'research'
  | 'promotion'
  | 'active-loans';

export interface FinanceOverviewStatusMetric<
  Id extends FinanceOverviewPrimaryMetricId | FinanceOverviewOperatingMetricId,
> {
  readonly id: Id;
  readonly label: string;
  readonly value: string;
  readonly secondaryValue?: string;
  readonly tone: FinanceOverviewStatusTone;
}

export interface FinanceOverviewStatusBadge {
  readonly label: string;
  readonly value: string;
  readonly tone: Extract<FinanceOverviewStatusTone, 'neutral' | 'danger'>;
}

export interface FinanceOverviewRiskAlert {
  readonly title: string;
  readonly message: string;
  readonly tone: Extract<FinanceOverviewStatusTone, 'neutral' | 'danger'>;
}

export interface FinanceOverviewStatusCopy {
  readonly labels: {
    readonly cash: string;
    readonly latestDailyNetChange: string;
    readonly nextScheduledPayment: string;
    readonly customersAndDailyRevenue: string;
    readonly research: string;
    readonly promotion: string;
    readonly activeLoans: string;
    readonly financialStatus: string;
  };
  readonly values: {
    readonly financialSafe: string;
    readonly financialRisk: string;
  };
  readonly riskAlert: {
    readonly title: string;
    readonly paymentPayable: string;
    readonly paymentShortfall: (shortfall: number) => string;
    readonly loanMaturityShortfall: (date: GameDate, shortfall: number) => string;
  };
  readonly formatCurrency: (value: number) => string;
  readonly formatSignedCurrency: (value: number) => string;
  readonly formatDate: (date: GameDate) => string;
  readonly formatCustomersAndDailyRevenue: (customerCount: number, dailyRevenue: number) => string;
  readonly formatActiveLoanCount: (count: number) => string;
}

export interface FinanceOverviewStatusPresentationInput {
  readonly cash: number;
  readonly financeHistory: readonly Pick<DailyCashSummary, 'netChange'>[];
  readonly nextScheduledPayment: {
    readonly date: GameDate;
    readonly total: number;
  };
  readonly customerCount: number;
  readonly dailyRevenue: number;
  readonly researchValue: string;
  readonly promotionValue: string;
  readonly activeLoanCount: number;
  readonly loanMaturityRisks: readonly {
    readonly date: GameDate;
    readonly shortfall: number;
  }[];
  readonly copy: FinanceOverviewStatusCopy;
}

export interface FinanceOverviewStatusPresentation {
  readonly financialRisk: boolean;
  readonly paymentAffordable: boolean;
  readonly hasLoanMaturityShortfallRisk: boolean;
  readonly status: FinanceOverviewStatusBadge;
  readonly riskAlert: FinanceOverviewRiskAlert;
  readonly primaryMetrics: readonly [
    FinanceOverviewStatusMetric<'cash'>,
    FinanceOverviewStatusMetric<'latest-daily-net-change'>,
    FinanceOverviewStatusMetric<'next-scheduled-payment'>,
  ];
  readonly operatingMetrics: readonly [
    FinanceOverviewStatusMetric<'customers-and-daily-revenue'>,
    FinanceOverviewStatusMetric<'research'>,
    FinanceOverviewStatusMetric<'promotion'>,
    FinanceOverviewStatusMetric<'active-loans'>,
  ];
}

export function createFinanceOverviewStatusPresentation(
  input: FinanceOverviewStatusPresentationInput,
): FinanceOverviewStatusPresentation {
  const latestDailyNetChange = input.financeHistory[input.financeHistory.length - 1]?.netChange ?? 0;
  const paymentAffordable = input.cash >= input.nextScheduledPayment.total;
  const hasLoanMaturityShortfallRisk = input.loanMaturityRisks.length > 0;
  const financialRisk = !paymentAffordable || hasLoanMaturityShortfallRisk;
  const statusTone = financialRisk ? 'danger' : 'neutral';
  const paymentMessage = paymentAffordable
    ? input.copy.riskAlert.paymentPayable
    : input.copy.riskAlert.paymentShortfall(input.nextScheduledPayment.total - input.cash);
  const maturityMessages = input.loanMaturityRisks.map((risk) => (
    input.copy.riskAlert.loanMaturityShortfall(risk.date, risk.shortfall)
  ));

  return {
    financialRisk,
    paymentAffordable,
    hasLoanMaturityShortfallRisk,
    status: {
      label: input.copy.labels.financialStatus,
      value: financialRisk ? input.copy.values.financialRisk : input.copy.values.financialSafe,
      tone: statusTone,
    },
    riskAlert: {
      title: input.copy.riskAlert.title,
      message: [paymentMessage, ...maturityMessages].join(' · '),
      tone: statusTone,
    },
    primaryMetrics: [
      {
        id: 'cash',
        label: input.copy.labels.cash,
        value: input.copy.formatCurrency(input.cash),
        tone: paymentAffordable ? 'neutral' : 'danger',
      },
      {
        id: 'latest-daily-net-change',
        label: input.copy.labels.latestDailyNetChange,
        value: input.copy.formatSignedCurrency(latestDailyNetChange),
        tone: getNetChangeTone(latestDailyNetChange),
      },
      {
        id: 'next-scheduled-payment',
        label: input.copy.labels.nextScheduledPayment,
        value: input.copy.formatCurrency(input.nextScheduledPayment.total),
        secondaryValue: input.copy.formatDate(input.nextScheduledPayment.date),
        tone: paymentAffordable ? 'neutral' : 'danger',
      },
    ],
    operatingMetrics: [
      {
        id: 'customers-and-daily-revenue',
        label: input.copy.labels.customersAndDailyRevenue,
        value: input.copy.formatCustomersAndDailyRevenue(input.customerCount, input.dailyRevenue),
        tone: 'neutral',
      },
      {
        id: 'research',
        label: input.copy.labels.research,
        value: input.researchValue,
        tone: 'neutral',
      },
      {
        id: 'promotion',
        label: input.copy.labels.promotion,
        value: input.promotionValue,
        tone: 'neutral',
      },
      {
        id: 'active-loans',
        label: input.copy.labels.activeLoans,
        value: input.copy.formatActiveLoanCount(input.activeLoanCount),
        tone: hasLoanMaturityShortfallRisk ? 'danger' : 'neutral',
      },
    ],
  };
}

function getNetChangeTone(netChange: number): FinanceOverviewStatusTone {
  if (netChange > 0) return 'positive';
  if (netChange < 0) return 'negative';
  return 'neutral';
}
