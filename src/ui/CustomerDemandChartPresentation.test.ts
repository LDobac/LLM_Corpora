import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_DEMAND_SERIES_COLORS,
  createCustomerDemandChartPresentation,
  createCustomerDemandTooltipPresentation,
} from './CustomerDemandChartPresentation';

describe('customer demand chart presentation', () => {
  const history = [
    {
      dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const, hour: 8 },
      demandRequestsPerDay: 100,
      processedRequestsPerDay: 80,
      unprocessedRequestsPerDay: 20,
    },
    {
      dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const, hour: 9 },
      demandRequestsPerDay: 240,
      processedRequestsPerDay: 150,
      unprocessedRequestsPerDay: 90,
    },
    {
      dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday' as const, hour: 10 },
      demandRequestsPerDay: 180,
      processedRequestsPerDay: 180,
      unprocessedRequestsPerDay: 0,
    },
  ];

  it('normalizes hourly total demand as a line and processed/unprocessed demand as distinct bars', () => {
    const chart = createCustomerDemandChartPresentation(history);

    expect(chart.legend).toEqual([
      { series: 'total', label: '총 수요', kind: 'line', color: CUSTOMER_DEMAND_SERIES_COLORS.total },
      { series: 'processed', label: '처리', kind: 'bar', color: CUSTOMER_DEMAND_SERIES_COLORS.processed },
      { series: 'unprocessed', label: '미처리', kind: 'bar', color: CUSTOMER_DEMAND_SERIES_COLORS.unprocessed },
    ]);
    expect(new Set(chart.legend.map((item) => item.color)).size).toBe(3);
    expect(chart.yAxis).toMatchObject({ title: '수요 (요청/일)', maximum: 240 });
    expect(chart.points.map((point) => point.xAxisLabel)).toEqual(['1/3 08시', '1/3 09시', '1/3 10시']);
    expect(chart.points.map((point) => point.xRatio)).toEqual([0, 0.5, 1]);
    expect(chart.points[1]).toMatchObject({ totalRatio: 1, processedRatio: 0.625, unprocessedRatio: 0.375 });
  });

  it('creates series-specific hover values for line points and both bar kinds', () => {
    const point = createCustomerDemandChartPresentation(history).points[1]!;

    expect(createCustomerDemandTooltipPresentation(point, 'total')).toEqual({
      dateTimeLabel: '2026. 1. 3. 09:00',
      seriesLabel: '총 수요',
      valueLabel: '240 요청/일',
      color: CUSTOMER_DEMAND_SERIES_COLORS.total,
    });
    expect(createCustomerDemandTooltipPresentation(point, 'processed').seriesLabel).toBe('처리');
    expect(createCustomerDemandTooltipPresentation(point, 'unprocessed').valueLabel).toBe('90 요청/일');
  });

  it('keeps an empty and a zero-only chart stable', () => {
    expect(createCustomerDemandChartPresentation([])).toMatchObject({ points: [], yAxis: { maximum: 0 } });
    expect(createCustomerDemandChartPresentation([{
      dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday', hour: 0 },
      demandRequestsPerDay: 0,
      processedRequestsPerDay: 0,
      unprocessedRequestsPerDay: 0,
    }]).points[0]).toMatchObject({ xRatio: 0.5, totalRatio: 0, processedRatio: 0, unprocessedRatio: 0 });
  });
});
