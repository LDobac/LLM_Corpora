const FINANCE_METRIC_IDS = [
  'cash',
  'latest-daily-net-change',
  'next-scheduled-payment',
] as const;

const FINANCE_OPERATING_CHIP_IDS = [
  'customers-and-daily-revenue',
  'research',
  'promotion',
  'active-loans',
] as const;

export const FINANCE_OVERVIEW_STATUS_LAYOUT_CONFIG = {
  cardHeight: 326,
  horizontalPadding: 20,
  header: {
    top: 12,
    height: 24,
    gap: 10,
    badgeWidth: 96,
    badgeTextHorizontalInset: 8,
    badgeTextHeight: 16,
    minimumTitleWidth: 120,
    titleFontSize: 14,
    badgeFontSize: 11,
  },
  metrics: {
    top: 48,
    height: 72,
    gap: 10,
    minimumCellWidth: 104,
    textHorizontalInset: 10,
    labelTopInset: 7,
    labelHeight: 14,
    valueTopInset: 25,
    valueHeight: 22,
    secondaryTopInset: 50,
    secondaryHeight: 14,
    labelFontSize: 11,
    valueFontSize: 16,
    secondaryFontSize: 11,
  },
  divider: {
    top: 132,
  },
  operatingChips: {
    top: 144,
    height: 40,
    gap: 10,
    rowGap: 8,
    columnCount: 2,
    minimumCellWidth: 144,
    textHorizontalInset: 10,
    labelTopInset: 4,
    labelHeight: 14,
    valueTopInset: 21,
    valueHeight: 15,
    labelFontSize: 11,
    valueFontSize: 12,
  },
  riskAlert: {
    top: 244,
    height: 68,
    textHorizontalInset: 14,
    titleTopInset: 8,
    titleHeight: 14,
    bodyTopInset: 28,
    bodyHeight: 36,
    titleFontSize: 12,
    bodyFontSize: 11,
    bodyMaxLines: 3,
    bodyLineSpacing: 1,
  },
} as const;

const CONFIG = FINANCE_OVERVIEW_STATUS_LAYOUT_CONFIG;

export const MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH = Math.max(
  CONFIG.horizontalPadding * 2
    + FINANCE_METRIC_IDS.length * CONFIG.metrics.minimumCellWidth
    + (FINANCE_METRIC_IDS.length - 1) * CONFIG.metrics.gap,
  CONFIG.horizontalPadding * 2
    + CONFIG.operatingChips.columnCount * CONFIG.operatingChips.minimumCellWidth
    + (CONFIG.operatingChips.columnCount - 1) * CONFIG.operatingChips.gap,
  CONFIG.horizontalPadding * 2
    + CONFIG.header.minimumTitleWidth
    + CONFIG.header.gap
    + CONFIG.header.badgeWidth,
);

export interface FinanceOverviewLayoutRectangle {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface FinanceOverviewTextLayout extends FinanceOverviewLayoutRectangle {
  readonly fontSize: number;
  readonly maxLines: number;
  readonly lineSpacing: number;
}

export interface FinanceOverviewMetricLayout extends FinanceOverviewLayoutRectangle {
  readonly id: typeof FINANCE_METRIC_IDS[number];
  readonly label: FinanceOverviewTextLayout;
  readonly value: FinanceOverviewTextLayout;
  readonly secondary: FinanceOverviewTextLayout;
}

export interface FinanceOverviewOperatingChipLayout extends FinanceOverviewLayoutRectangle {
  readonly id: typeof FINANCE_OPERATING_CHIP_IDS[number];
  readonly row: number;
  readonly column: number;
  readonly label: FinanceOverviewTextLayout;
  readonly value: FinanceOverviewTextLayout;
}

export interface FinanceOverviewStatusLayout {
  readonly bounds: FinanceOverviewLayoutRectangle;
  readonly header: {
    readonly title: FinanceOverviewTextLayout;
    readonly statusBadge: FinanceOverviewLayoutRectangle & {
      readonly text: FinanceOverviewTextLayout;
    };
  };
  readonly metrics: readonly FinanceOverviewMetricLayout[];
  readonly divider: {
    readonly left: number;
    readonly right: number;
    readonly y: number;
  };
  readonly operatingChips: readonly FinanceOverviewOperatingChipLayout[];
  readonly riskAlert: FinanceOverviewLayoutRectangle & {
    readonly title: FinanceOverviewTextLayout;
    readonly body: FinanceOverviewTextLayout;
  };
}

function rectangle(
  left: number,
  top: number,
  width: number,
  height: number,
): FinanceOverviewLayoutRectangle {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  };
}

function textRectangle(
  left: number,
  top: number,
  width: number,
  height: number,
  fontSize: number,
  maxLines = 1,
  lineSpacing = 0,
): FinanceOverviewTextLayout {
  return { ...rectangle(left, top, width, height), fontSize, maxLines, lineSpacing };
}

function distributeRow<T extends string>(
  ids: readonly T[],
  left: number,
  right: number,
  top: number,
  height: number,
  gap: number,
): readonly (FinanceOverviewLayoutRectangle & { readonly id: T })[] {
  const availableWidth = right - left - gap * (ids.length - 1);
  const standardCellWidth = availableWidth / ids.length;
  let cursor = left;

  return ids.map((id, index) => {
    const width = index === ids.length - 1 ? right - cursor : standardCellWidth;
    const cell = { ...rectangle(cursor, top, width, height), id };
    cursor = cell.right + gap;
    return cell;
  });
}

export function createFinanceOverviewStatusLayout(width: number): FinanceOverviewStatusLayout {
  if (!Number.isFinite(width)) {
    throw new Error('Finance overview status width must be a finite number.');
  }
  if (width < MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH) {
    throw new Error(
      `Finance overview status width must be at least ${MINIMUM_FINANCE_OVERVIEW_STATUS_WIDTH}px.`,
    );
  }

  const contentLeft = CONFIG.horizontalPadding;
  const contentRight = width - CONFIG.horizontalPadding;
  const badge = rectangle(
    contentRight - CONFIG.header.badgeWidth,
    CONFIG.header.top,
    CONFIG.header.badgeWidth,
    CONFIG.header.height,
  );
  const badgeTextTop = badge.top + (badge.height - CONFIG.header.badgeTextHeight) / 2;
  const titleRight = badge.left - CONFIG.header.gap;

  const metricCells = distributeRow(
    FINANCE_METRIC_IDS,
    contentLeft,
    contentRight,
    CONFIG.metrics.top,
    CONFIG.metrics.height,
    CONFIG.metrics.gap,
  );
  const metrics = metricCells.map((cell): FinanceOverviewMetricLayout => ({
    ...cell,
    label: textRectangle(
      cell.left + CONFIG.metrics.textHorizontalInset,
      cell.top + CONFIG.metrics.labelTopInset,
      cell.width - CONFIG.metrics.textHorizontalInset * 2,
      CONFIG.metrics.labelHeight,
      CONFIG.metrics.labelFontSize,
    ),
    value: textRectangle(
      cell.left + CONFIG.metrics.textHorizontalInset,
      cell.top + CONFIG.metrics.valueTopInset,
      cell.width - CONFIG.metrics.textHorizontalInset * 2,
      CONFIG.metrics.valueHeight,
      CONFIG.metrics.valueFontSize,
    ),
    secondary: textRectangle(
      cell.left + CONFIG.metrics.textHorizontalInset,
      cell.top + CONFIG.metrics.secondaryTopInset,
      cell.width - CONFIG.metrics.textHorizontalInset * 2,
      CONFIG.metrics.secondaryHeight,
      CONFIG.metrics.secondaryFontSize,
    ),
  }));

  const chipRowWidth = contentRight - contentLeft
    - CONFIG.operatingChips.gap * (CONFIG.operatingChips.columnCount - 1);
  const standardChipWidth = chipRowWidth / CONFIG.operatingChips.columnCount;
  const operatingChips = FINANCE_OPERATING_CHIP_IDS.map((id, index): FinanceOverviewOperatingChipLayout => {
    const row = Math.floor(index / CONFIG.operatingChips.columnCount);
    const column = index % CONFIG.operatingChips.columnCount;
    const left = contentLeft + column * (standardChipWidth + CONFIG.operatingChips.gap);
    const right = column === CONFIG.operatingChips.columnCount - 1 ? contentRight : left + standardChipWidth;
    const top = CONFIG.operatingChips.top
      + row * (CONFIG.operatingChips.height + CONFIG.operatingChips.rowGap);
    const cell = { ...rectangle(left, top, right - left, CONFIG.operatingChips.height), id };
    return {
      ...cell,
      row,
      column,
      label: textRectangle(
        cell.left + CONFIG.operatingChips.textHorizontalInset,
        cell.top + CONFIG.operatingChips.labelTopInset,
        cell.width - CONFIG.operatingChips.textHorizontalInset * 2,
        CONFIG.operatingChips.labelHeight,
        CONFIG.operatingChips.labelFontSize,
      ),
      value: textRectangle(
        cell.left + CONFIG.operatingChips.textHorizontalInset,
        cell.top + CONFIG.operatingChips.valueTopInset,
        cell.width - CONFIG.operatingChips.textHorizontalInset * 2,
        CONFIG.operatingChips.valueHeight,
        CONFIG.operatingChips.valueFontSize,
      ),
    };
  });
  const riskAlert = rectangle(
    contentLeft,
    CONFIG.riskAlert.top,
    contentRight - contentLeft,
    CONFIG.riskAlert.height,
  );

  return {
    bounds: rectangle(0, 0, width, CONFIG.cardHeight),
    header: {
      title: textRectangle(
        contentLeft,
        CONFIG.header.top,
        titleRight - contentLeft,
        CONFIG.header.height,
        CONFIG.header.titleFontSize,
      ),
      statusBadge: {
        ...badge,
        text: textRectangle(
          badge.left + CONFIG.header.badgeTextHorizontalInset,
          badgeTextTop,
          badge.width - CONFIG.header.badgeTextHorizontalInset * 2,
          CONFIG.header.badgeTextHeight,
          CONFIG.header.badgeFontSize,
        ),
      },
    },
    metrics,
    divider: {
      left: contentLeft,
      right: contentRight,
      y: CONFIG.divider.top,
    },
    operatingChips,
    riskAlert: {
      ...riskAlert,
      title: textRectangle(
        riskAlert.left + CONFIG.riskAlert.textHorizontalInset,
        riskAlert.top + CONFIG.riskAlert.titleTopInset,
        riskAlert.width - CONFIG.riskAlert.textHorizontalInset * 2,
        CONFIG.riskAlert.titleHeight,
        CONFIG.riskAlert.titleFontSize,
      ),
      body: textRectangle(
        riskAlert.left + CONFIG.riskAlert.textHorizontalInset,
        riskAlert.top + CONFIG.riskAlert.bodyTopInset,
        riskAlert.width - CONFIG.riskAlert.textHorizontalInset * 2,
        CONFIG.riskAlert.bodyHeight,
        CONFIG.riskAlert.bodyFontSize,
        CONFIG.riskAlert.bodyMaxLines,
        CONFIG.riskAlert.bodyLineSpacing,
      ),
    },
  };
}
