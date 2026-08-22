import type { HourlyGeneralCustomerDemandHistoryEntry } from '../game/domain/CustomerOperations';

export type CustomerDemandSeries = 'total' | 'processed' | 'unprocessed';

export const CUSTOMER_DEMAND_SERIES_COLORS = {
  total: 0x2b6fa8,
  processed: 0x2f8f62,
  unprocessed: 0xbd5964,
} as const;

const CUSTOMER_DEMAND_SERIES_META = {
  total: { label: '총 수요', kind: 'line' },
  processed: { label: '처리', kind: 'bar' },
  unprocessed: { label: '미처리', kind: 'bar' },
} as const;

export interface CustomerDemandChartPoint extends HourlyGeneralCustomerDemandHistoryEntry {
  readonly xAxisLabel: string;
  readonly xRatio: number;
  readonly total: number;
  readonly processed: number;
  readonly unprocessed: number;
  readonly totalRatio: number;
  readonly processedRatio: number;
  readonly unprocessedRatio: number;
}

export interface CustomerDemandChartPresentation {
  readonly legend: readonly {
    readonly series: CustomerDemandSeries;
    readonly label: string;
    readonly kind: 'line' | 'bar';
    readonly color: number;
  }[];
  readonly yAxis: {
    readonly title: '수요 (요청/일)';
    readonly maximum: number;
    readonly ticks: readonly number[];
  };
  readonly points: readonly CustomerDemandChartPoint[];
}

export interface CustomerDemandTooltipPresentation {
  readonly dateTimeLabel: string;
  readonly seriesLabel: string;
  readonly valueLabel: string;
  readonly color: number;
}

export function createCustomerDemandChartPresentation(
  history: readonly HourlyGeneralCustomerDemandHistoryEntry[],
): CustomerDemandChartPresentation {
  const maximum = history.reduce((current, point) => Math.max(
    current,
    point.demandRequestsPerDay,
    point.processedRequestsPerDay,
    point.unprocessedRequestsPerDay,
  ), 0);
  const ratio = (value: number) => maximum === 0 ? 0 : value / maximum;
  return {
    legend: (Object.keys(CUSTOMER_DEMAND_SERIES_META) as CustomerDemandSeries[]).map((series) => ({
      series,
      ...CUSTOMER_DEMAND_SERIES_META[series],
      color: CUSTOMER_DEMAND_SERIES_COLORS[series],
    })),
    yAxis: {
      title: '수요 (요청/일)',
      maximum,
      ticks: maximum === 0 ? [0] : [0, maximum / 2, maximum],
    },
    points: history.map((point, index) => ({
      ...point,
      xAxisLabel: `${point.dateTime.month}/${point.dateTime.day} ${pad(point.dateTime.hour)}시`,
      xRatio: history.length <= 1 ? 0.5 : index / (history.length - 1),
      total: point.demandRequestsPerDay,
      processed: point.processedRequestsPerDay,
      unprocessed: point.unprocessedRequestsPerDay,
      totalRatio: ratio(point.demandRequestsPerDay),
      processedRatio: ratio(point.processedRequestsPerDay),
      unprocessedRatio: ratio(point.unprocessedRequestsPerDay),
    })),
  };
}

export function createCustomerDemandTooltipPresentation(
  point: CustomerDemandChartPoint,
  series: CustomerDemandSeries,
): CustomerDemandTooltipPresentation {
  const value = series === 'total' ? point.total : series === 'processed' ? point.processed : point.unprocessed;
  return {
    dateTimeLabel: `${point.dateTime.year}. ${point.dateTime.month}. ${point.dateTime.day}. ${pad(point.dateTime.hour)}:00`,
    seriesLabel: CUSTOMER_DEMAND_SERIES_META[series].label,
    valueLabel: `${formatNumber(value)} 요청/일`,
    color: CUSTOMER_DEMAND_SERIES_COLORS[series],
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}
