import { describe, expect, it } from 'vitest';
import type {
  DailyGeneralCustomerHistoryEntry,
  GeneralCustomerDisplay,
} from '../game/domain/CustomerOperations';
import type { GameDate } from '../game/domain/GameTime';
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

  it('shows current customers, the signed current-day net change, and total promotion', () => {
    const currentDate = date(2026, 1, 4, 'sunday');
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay({ customerCount: 1_234.5, promotion: 2.3456 }),
      history: [
        historyEntry(date(2026, 1, 3, 'saturday'), 1_200),
        historyEntry(currentDate, 1_234.5),
      ],
      currentDate,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(presentation.customer).toEqual({
      id: 'customers',
      label: '고객',
      value: '1,234.5명',
      delta: { text: '+34.5명', tone: 'positive' },
    });
    expect(presentation.promotion).toEqual({
      id: 'promotion',
      label: '홍보',
      value: '2.346',
    });
  });

  it('uses the latest prior game-date snapshot as the opening count regardless of history order', () => {
    const currentDate = date(2026, 1, 4, 'sunday');
    const presentation = createCustomerStatusPresentation({
      display: customerDisplay({ customerCount: 47.2 }),
      history: [
        historyEntry(currentDate, 999),
        historyEntry(date(2026, 1, 2, 'friday'), 40),
        historyEntry(date(2026, 1, 5, 'monday'), 1_200),
        historyEntry(date(2026, 1, 3, 'saturday'), 50),
      ],
      currentDate,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(presentation.customer.delta).toEqual({ text: '-2.8명', tone: 'negative' });
  });

  it('keeps a zero current-day change visible and uses zero as the first-day opening count', () => {
    const currentDate = date(2026, 1, 4, 'sunday');
    const unchanged = createCustomerStatusPresentation({
      display: customerDisplay({ customerCount: 10 }),
      history: [historyEntry(date(2026, 1, 3, 'saturday'), 10)],
      currentDate,
      interaction: createCustomerStatusInteractionState(),
    });
    const firstDay = createCustomerStatusPresentation({
      display: customerDisplay({ customerCount: 2.5 }),
      history: [historyEntry(currentDate, 2.5)],
      currentDate,
      interaction: createCustomerStatusInteractionState(),
    });

    expect(unchanged.customer.delta).toEqual({ text: '0명', tone: 'neutral' });
    expect(firstDay.customer.delta).toEqual({ text: '+2.5명', tone: 'positive' });
  });

  it('reveals detailed player-facing customer, promotion, and operating rows on hover', () => {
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
        overloadConsecutiveGameHours: 24.25,
      }),
      history: [],
      currentDate: date(2026, 1, 4, 'sunday'),
      interaction,
    });

    expect(presentation.details.visible).toBe(true);
    expect(presentation.details.title).toBe('고객 현황');
    expect(presentation.details.rows).toEqual([
      { id: 'base-promotion', group: 'promotion', label: '기본 홍보', value: '1' },
      { id: 'word-of-mouth-promotion', group: 'promotion', label: '입소문 홍보', value: '0.002' },
      { id: 'campaign-promotion', group: 'promotion', label: '캠페인 홍보', value: '1.5' },
      { id: 'demand', group: 'traffic', label: '요청 수요', value: '12,345.7/일' },
      { id: 'processed', group: 'traffic', label: '처리 요청', value: '12,000/일' },
      { id: 'unprocessed', group: 'traffic', label: '미처리 요청', value: '345.7/일' },
      { id: 'revenue', group: 'traffic', label: '일 매출', value: '36,000.3 C/일' },
      { id: 'trust', group: 'stability', label: '신뢰도', value: '57.3' },
      { id: 'overload-stage', group: 'stability', label: '과부하 단계', value: '과부하' },
      { id: 'overload-hours', group: 'stability', label: '과부하 누적', value: '24.3시간' },
    ]);
  });

  it('maps normal and every content-defined overload id to canonical player-facing labels', () => {
    const present = (overloadStage: string) => createCustomerStatusPresentation({
      display: customerDisplay({ overloadStage }),
      history: [],
      currentDate: date(2026, 1, 4, 'sunday'),
      interaction: createCustomerStatusInteractionState(),
    }).details.rows.find((row) => row.id === 'overload-stage')?.value;

    expect(present('normal')).toBe('정상');
    expect(present('content-specific-emergency')).toBe('과부하');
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
      history: [],
      currentDate: date(2026, 1, 4, 'sunday'),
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
    overloadConsecutiveGameHours: 0,
    ...overrides,
  };
}

function historyEntry(dateValue: GameDate, customerCount: number): DailyGeneralCustomerHistoryEntry {
  return {
    date: dateValue,
    customerCount,
    trust: 50,
    demandRequestsPerDay: 0,
    processedRequestsPerDay: 0,
    unprocessedRequestsPerDay: 0,
    revenuePerDay: 0,
  };
}

function date(
  year: number,
  month: number,
  day: number,
  weekday: GameDate['weekday'],
): GameDate {
  return { year, month, day, weekday };
}
