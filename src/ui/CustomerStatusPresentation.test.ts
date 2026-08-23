import { describe, expect, it } from 'vitest';
import type { GeneralCustomerDisplay } from '../game/domain/CustomerOperations';
import {
  createCustomerStatusInteractionState,
  createCustomerStatusPresentation,
  getCustomerStatusPointerTargets,
  isCustomerStatusDetailsVisible,
  updateCustomerStatusInteractionState,
} from './CustomerStatusPresentation';

describe('customer status presentation', () => {
  it('derives hover visibility from interaction state without customer display data', () => {
    expect(isCustomerStatusDetailsVisible(createCustomerStatusInteractionState())).toBe(false);
    expect(isCustomerStatusDetailsVisible({ baseHovered: true, detailsHovered: false, detailsExpanded: false })).toBe(true);
    expect(isCustomerStatusDetailsVisible({ baseHovered: false, detailsHovered: true, detailsExpanded: false })).toBe(true);
    expect(isCustomerStatusDetailsVisible({ baseHovered: false, detailsHovered: false, detailsExpanded: true })).toBe(true);
  });

  it('exposes current customers without promotion in either the status bar or details', () => {
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay({ customerCount: 1_234.5, promotion: 2.3456 }),
      serverDemandPerDay: 30,
      availableServerCapacityPerDay: 50,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(presentation.customer).toEqual({
      id: 'customers',
      label: '고객',
      value: '1,234.5명',
    });
    expect(presentation).not.toHaveProperty('promotion');
    expect(presentation.details).not.toHaveProperty('promotion');
    expect(presentation.serverUsage).toMatchObject({
      ratio: 0.6,
      fillRatio: 0.6,
      tone: 'warning',
      gradientStart: 0xe8c547,
      gradientEnd: 0xf2a93b,
    });
    expect(presentation.serverUsage.gradientColors).toHaveLength(24);
  });

  it.each([
    [59.9, 'safe', 0x2f8f62, 0x60c783],
    [60, 'warning', 0xe8c547, 0xf2a93b],
    [80, 'warning', 0xe8c547, 0xf2a93b],
    [80.1, 'danger', 0xe56b5d, 0xbd3545],
  ] as const)('maps %s%% server usage to the specified threshold tone and gradient', (percentage, tone, gradientStart, gradientEnd) => {
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay(),
      serverDemandPerDay: percentage,
      availableServerCapacityPerDay: 100,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(presentation.serverUsage).toMatchObject({
      ratio: percentage / 100,
      fillRatio: percentage / 100,
      tone,
      gradientStart,
      gradientEnd,
    });
  });

  it('handles zero customer capacity and saturates the bar above full usage', () => {
    const present = (serverDemandPerDay: number, availableServerCapacityPerDay: number) => createCustomerStatusPresentation({
      display: customerDisplay(),
      serverDemandPerDay,
      availableServerCapacityPerDay,
      interaction: createCustomerStatusInteractionState(),
    }).serverUsage;

    expect(present(0, 0)).toMatchObject({ ratio: 0, fillRatio: 0, tone: 'safe' });
    expect(present(1, 0)).toMatchObject({ ratio: Number.POSITIVE_INFINITY, fillRatio: 1, tone: 'danger' });
    expect(present(120, 100)).toMatchObject({ ratio: 1.2, fillRatio: 1, tone: 'danger' });
  });

  it('reveals an hourly demand chart instead of text operating rows on hover', () => {
    const interaction = updateCustomerStatusInteractionState(
      createCustomerStatusInteractionState(),
      { type: 'hover-enter', target: 'base' },
    );
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay({
        basePromotion: 1,
        wordOfMouthPromotion: 0.002,
        campaignPromotionBonus: 1.5,
        promotion: 2.502,
        demandRequestsPerDay: 12_345.67,
        processedRequestsPerDay: 12_000,
        unprocessedRequestsPerDay: 345.67,
        revenuePerDay: 36_000.25,
        trust: 57.25,
        overloadStage: 'response-delay',
        overloadStageLabel: '응답 지연',
        overloadConsecutiveGameHours: 24.25,
      }),
      serverDemandPerDay: 0,
      availableServerCapacityPerDay: 15,
      interaction,
      hourlyDemandHistory: [{
        dateTime: { year: 2026, month: 1, day: 3, weekday: 'saturday', hour: 9 },
        demandRequestsPerDay: 12_345.67,
        processedRequestsPerDay: 12_000,
        unprocessedRequestsPerDay: 345.67,
      }],
    });

    expect(presentation.details.visible).toBe(true);
    expect(presentation.details.title).toBe('고객 현황');
    expect(presentation.details).not.toHaveProperty('rows');
    expect(presentation.details.chart.points[0]).toMatchObject({
      xAxisLabel: '1/3 09시',
      total: 12_345.67,
      processed: 12_000,
      unprocessed: 345.67,
    });
    expect(presentation.details.summary).toEqual({
      revenue: '매출 36,000.3 C/일',
      trust: '신뢰도 57.3',
      overload: '과부하 응답 지연 · 24.3시간',
    });
  });

  it('uses the catalog-projected overload label instead of mapping stage ids in UI code', () => {
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay({
        overloadStage: 'future-stage',
        overloadStageLabel: '맞춤 부하 경고',
        overloadConsecutiveGameHours: 3,
      }),
      serverDemandPerDay: 0,
      availableServerCapacityPerDay: 15,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(presentation.details.summary.overload).toBe('과부하 맞춤 부하 경고 · 3시간');
  });

  it('keeps details visible while moving between the base and details or explicitly expanding them', () => {
    let interaction = createCustomerStatusInteractionState();
    interaction = updateCustomerStatusInteractionState(interaction, { type: 'hover-enter', target: 'base' });
    interaction = updateCustomerStatusInteractionState(interaction, { type: 'hover-enter', target: 'details' });
    interaction = updateCustomerStatusInteractionState(interaction, { type: 'hover-leave', target: 'base' });
    expect(interaction.detailsHovered).toBe(true);

    interaction = updateCustomerStatusInteractionState(interaction, { type: 'hover-leave', target: 'details' });
    expect(createCustomerStatusPresentation({
      display: customerDisplay(),
      serverDemandPerDay: 0,
      availableServerCapacityPerDay: 15,
      interaction,
    }).details.visible).toBe(false);

    interaction = updateCustomerStatusInteractionState(interaction, { type: 'toggle-details' });
    expect(interaction.detailsExpanded).toBe(true);
    interaction = updateCustomerStatusInteractionState(interaction, { type: 'dismiss-details' });
    expect(interaction).toEqual(createCustomerStatusInteractionState());
  });

  it('limits the pointer bridge to the horizontal overlap instead of the full union rectangle', () => {
    const bounds = {
      base: { x: 278, y: 10, width: 106, height: 60 },
      details: { x: 344, y: 76, width: 544, height: 146 },
    };

    expect(getCustomerStatusPointerTargets({ x: 360, y: 73 }, bounds, true)).toEqual({
      baseHovered: false,
      detailsHovered: true,
    });
    expect(getCustomerStatusPointerTargets({ x: 500, y: 73 }, bounds, true).detailsHovered).toBe(false);
    expect(getCustomerStatusPointerTargets({ x: 500, y: 100 }, bounds, true).detailsHovered).toBe(true);
    expect(getCustomerStatusPointerTargets({ x: 300, y: 100 }, bounds, true).detailsHovered).toBe(false);
    expect(getCustomerStatusPointerTargets({ x: 300, y: 40 }, bounds, true)).toEqual({
      baseHovered: true,
      detailsHovered: false,
    });
    expect(getCustomerStatusPointerTargets({ x: 360, y: 73 }, bounds, false).detailsHovered).toBe(false);
  });
});

function customerDisplay(overrides: Partial<GeneralCustomerDisplay> = {}): GeneralCustomerDisplay {
  return {
    basePromotion: 1,
    wordOfMouthPromotion: 0,
    campaignPromotionBonus: 0,
    promotion: 1,
    customerCount: 0,
    demandRequestsPerDay: 0,
    processedRequestsPerDay: 0,
    unprocessedRequestsPerDay: 0,
    revenuePerDay: 0,
    trust: 50,
    overloadStage: 'normal',
    overloadStageLabel: '정상',
    overloadConsecutiveGameHours: 0,
    ...overrides,
  };
}
