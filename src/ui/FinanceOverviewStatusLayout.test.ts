import { describe, expect, it } from 'vitest';
import {
  FINANCE_OVERVIEW_STATUS_LAYOUT_CONFIG,
  MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH,
  createFinanceOverviewStatusLayout,
} from './FinanceOverviewStatusLayout';

function expectHorizontalSequenceToFit(
  items: readonly { readonly left: number; readonly right: number; readonly width: number }[],
  expectedLeft: number,
  expectedRight: number,
  gap: number,
): void {
  expect(items[0]?.left).toBe(expectedLeft);
  expect(items.at(-1)?.right).toBe(expectedRight);
  items.forEach((item, index) => {
    expect(item.width).toBeGreaterThan(0);
    if (index === 0) return;
    expect(item.left).toBe(items[index - 1]!.right + gap);
  });
}

describe('finance overview status layout', () => {
  it('fits the header, key metrics, spacious operating chips, and risk alert in one 604 by 326 card', () => {
    const layout = createFinanceOverviewStatusLayout(604);
    const config = FINANCE_OVERVIEW_STATUS_LAYOUT_CONFIG;

    expect(layout.bounds).toEqual({ left: 0, top: 0, right: 604, bottom: 326, width: 604, height: 326 });
    expect(layout.header.title.left).toBe(config.horizontalPadding);
    expect(layout.header.statusBadge.right).toBe(604 - config.horizontalPadding);
    expect(layout.header.title.right + config.header.gap).toBe(layout.header.statusBadge.left);

    expect(layout.metrics.map((metric) => metric.id)).toEqual([
      'cash',
      'latest-daily-net-change',
      'next-scheduled-payment',
    ]);
    expectHorizontalSequenceToFit(
      layout.metrics,
      config.horizontalPadding,
      604 - config.horizontalPadding,
      config.metrics.gap,
    );
    expect(layout.metrics.every((metric) => metric.height >= 66)).toBe(true);
    expect(layout.metrics.every((metric) => metric.secondary.fontSize === 11)).toBe(true);

    expect(layout.operatingChips.map((chip) => chip.id)).toEqual([
      'customers-and-daily-revenue',
      'research',
      'promotion',
      'active-loans',
    ]);
    expectHorizontalSequenceToFit(
      layout.operatingChips.slice(0, 2),
      config.horizontalPadding,
      604 - config.horizontalPadding,
      config.operatingChips.gap,
    );
    expectHorizontalSequenceToFit(
      layout.operatingChips.slice(2),
      config.horizontalPadding,
      604 - config.horizontalPadding,
      config.operatingChips.gap,
    );
    expect(layout.operatingChips.map((chip) => [chip.row, chip.column])).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ]);
    expect(layout.operatingChips.every((chip) => chip.height >= 40)).toBe(true);
    expect(layout.operatingChips[2]!.top - layout.operatingChips[0]!.bottom).toBeGreaterThanOrEqual(8);

    expect(layout.riskAlert.left).toBe(config.horizontalPadding);
    expect(layout.riskAlert.right).toBe(604 - config.horizontalPadding);
    expect(layout.riskAlert.title.fontSize).toBeGreaterThanOrEqual(11);
    expect(layout.riskAlert.body.fontSize).toBeGreaterThanOrEqual(11);
    expect(layout.riskAlert.body.maxLines).toBe(3);
    expect(layout.riskAlert.body.height).toBeGreaterThanOrEqual(layout.riskAlert.body.fontSize * 3);
    expect(layout.riskAlert.body.bottom).toBeLessThanOrEqual(layout.riskAlert.bottom);
    expect(layout.riskAlert.bottom).toBeLessThanOrEqual(layout.bounds.bottom);
  });

  it('keeps every text area at least 11px and every region separate at the minimum valid width', () => {
    const layout = createFinanceOverviewStatusLayout(MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH);
    const config = FINANCE_OVERVIEW_STATUS_LAYOUT_CONFIG;

    expect(layout.header.title.width).toBeGreaterThanOrEqual(config.header.minimumTitleWidth);
    expect(layout.header.title.fontSize).toBeGreaterThanOrEqual(11);
    expect(layout.header.statusBadge.text.fontSize).toBeGreaterThanOrEqual(11);
    expect(layout.header.title.right).toBeLessThanOrEqual(layout.header.statusBadge.left - config.header.gap);

    layout.metrics.forEach((metric) => {
      expect(metric.width).toBeGreaterThanOrEqual(config.metrics.minimumCellWidth);
      expect(metric.label.width).toBeGreaterThan(0);
      expect(metric.label.fontSize).toBeGreaterThanOrEqual(11);
      expect(metric.value.width).toBeGreaterThan(0);
      expect(metric.value.fontSize).toBeGreaterThanOrEqual(11);
      expect(metric.label.bottom).toBeLessThanOrEqual(metric.value.top);
      expect(metric.secondary.width).toBeGreaterThan(0);
      expect(metric.secondary.fontSize).toBeGreaterThanOrEqual(11);
      expect(metric.value.bottom).toBeLessThanOrEqual(metric.secondary.top);
      expect(metric.secondary.bottom).toBeLessThanOrEqual(metric.bottom);
    });

    layout.operatingChips.forEach((chip) => {
      expect(chip.width).toBeGreaterThanOrEqual(config.operatingChips.minimumCellWidth);
      expect(chip.label.width).toBeGreaterThan(0);
      expect(chip.label.fontSize).toBeGreaterThanOrEqual(11);
      expect(chip.value.width).toBeGreaterThan(0);
      expect(chip.value.fontSize).toBeGreaterThanOrEqual(11);
      expect(chip.label.left).toBeGreaterThanOrEqual(chip.left);
      expect(chip.value.right).toBeLessThanOrEqual(chip.right);
      expect(chip.label.bottom).toBeLessThanOrEqual(chip.value.top);
      expect(chip.value.bottom).toBeLessThanOrEqual(chip.bottom);
    });

    expect(Math.max(layout.header.title.bottom, layout.header.statusBadge.bottom))
      .toBeLessThanOrEqual(layout.metrics[0]!.top);
    expect(layout.metrics[0]!.bottom).toBeLessThan(layout.divider.y);
    expect(layout.divider.y).toBeLessThan(layout.operatingChips[0]!.top);
    expect(Math.max(...layout.operatingChips.map((chip) => chip.bottom))).toBeLessThan(layout.riskAlert.top);
    expect(layout.riskAlert.title.left).toBeGreaterThanOrEqual(layout.riskAlert.left);
    expect(layout.riskAlert.title.right).toBeLessThanOrEqual(layout.riskAlert.right);
    expect(layout.riskAlert.title.bottom).toBeLessThanOrEqual(layout.riskAlert.body.top);
    expect(layout.riskAlert.body.left).toBeGreaterThanOrEqual(layout.riskAlert.left);
    expect(layout.riskAlert.body.right).toBeLessThanOrEqual(layout.riskAlert.right);
    expect(layout.riskAlert.body.bottom).toBeLessThanOrEqual(layout.riskAlert.bottom);
    expect(layout.riskAlert.bottom).toBeLessThanOrEqual(layout.bounds.bottom);
  });

  it('fails fast when the width cannot preserve the minimum cell geometry', () => {
    expect(() => createFinanceOverviewStatusLayout(MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH - 1))
      .toThrow(`Finance overview status width must be at least ${MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH}px.`);
    expect(() => createFinanceOverviewStatusLayout(Number.NaN))
      .toThrow('Finance overview status width must be a finite number.');
  });
});
