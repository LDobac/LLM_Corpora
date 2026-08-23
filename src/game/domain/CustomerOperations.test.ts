import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { advanceGeneralCustomers, createGeneralCustomerCatalog, createGeneralCustomerState, GENERAL_CUSTOMER_HOURLY_DEMAND_HISTORY_LIMIT, getGeneralCustomerDisplay, getGeneralCustomerServerDemandPerDay } from './CustomerOperations';
import { GAME_HOURS_PER_DAY } from './GameTime';
import { createModelOperationsCatalog } from './ModelOperations';

const catalog = createGeneralCustomerCatalog({
  revenueContentId: 'customer-revenue-ledger',
  normalOverloadStageLabel: '정상',
  unknownOverloadStageLabel: '부하 경고',
  basePromotion: 1,
  wordOfMouthPromotionPerCustomer: 0.1,
  acquisitionPerPromotionPerDay: 1,
  trustRetentionPerPointPerDay: 0.001,
  hallucinationChurnPerPointPerDay: 0.002,
  contextWindowRetentionPerPointPerDay: 0.001,
  baseDailyChurnRate: 0.02,
  requestsPerCustomerPerDay: 1,
  capacityLimitedGrowthMultiplier: 0.5,
  initialTrust: 50,
  stableTrustPerGameHour: 0.1,
  overloadRecoveryPerGameHour: 1,
  overloadStages: [
    { id: 'response-delay', label: '응답 지연', minimumOverloadRatio: 0.1, minimumConsecutiveGameHours: 2, customerChurnRatePerDay: 0.05, trustChangePerGameHour: -1 },
    { id: 'outage', label: '서비스 중단', minimumOverloadRatio: 0.5, minimumConsecutiveGameHours: 4, customerChurnRatePerDay: 0.2, trustChangePerGameHour: -3 },
  ],
});
const operations = createModelOperationsCatalog({
  baseRequestSalePrice: 2,
  qualityRequestSalePricePerPoint: 0.5,
  minimumRequestSalePrice: 1,
  maximumRequestSalePrice: 25,
  baseServerBurden: 0.6,
  qualityServerBurdenPerPoint: 0.15,
  hallucinationServerBurdenReductionPerPoint: 0.05,
  generationSpeedServerBurdenReductionPerPoint: 0.05,
  contextWindowServerBurdenPerPoint: 0.1,
  minimumServerBurden: 0.25,
  baseGenerationSpeedCapacityMultiplier: 0.9,
  generationSpeedCapacityMultiplierPerPoint: 0.1,
  minimumGenerationSpeedCapacityMultiplier: 0.25,
  maximumGenerationSpeedCapacityMultiplier: 3,
});
const model = { quality: 2, hallucinationRate: -1, generationSpeed: 1, contextWindow: 1 } as const;
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('general customer operations', () => {
  it('records revenue with the catalog-defined ledger content id', () => {
    const result = advanceGeneralCustomers(
      { ...createGeneralCustomerState(catalog), customerCount: 24 },
      createCashState(0),
      catalog,
      operations,
      { date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0 },
    );

    expect(result.cash.history.at(-1)?.contentId).toBe('customer-revenue-ledger');
  });

  it('projects server demand from request volume, derived burden, and generation-speed processing', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };

    expect(getGeneralCustomerServerDemandPerDay(state, catalog, operations, null)).toBe(0);
    expect(getGeneralCustomerServerDemandPerDay(state, catalog, operations, model)).toBeCloseTo(24);
    expect(getGeneralCustomerServerDemandPerDay(state, catalog, operations, { ...model, contextWindow: 11 })).toBeCloseTo(48);
    expect(getGeneralCustomerServerDemandPerDay(state, catalog, operations, { ...model, generationSpeed: 2 })).toBeLessThan(24);
  });

  it('applies demand-event multipliers to requests, processing, and revenue without directly changing acquisition', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const baseline = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0,
    });
    const surged = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0,
      demandMultiplier: 2,
    });

    expect(baseline.state.lastDemandRequestsPerDay).toBe(24);
    expect(surged.state.lastDemandRequestsPerDay).toBe(48);
    expect(surged.state.lastProcessedRequestsPerDay).toBe(48);
    expect(surged.state.lastRevenuePerDay).toBe(baseline.state.lastRevenuePerDay * 2);
    expect(surged.state.customerCount).toBe(baseline.state.customerCount);
  });

  it('keeps customer demand and revenue absent until a representative model is serving', () => {
    const state = createGeneralCustomerState(catalog);
    const result = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: null, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0,
    });

    expect(result).toEqual({ state, cash: createCashState(0) });
  });

  it('uses derived processing capacity and quality-based price for processed-request revenue', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const light = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const heavy = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, contextWindow: 11 }, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const premium = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 4 }, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0,
    });

    expect(light.state.lastProcessedRequestsPerDay).toBe(24);
    expect(light.cash.current).toBe(72);
    expect(heavy.state.lastProcessedRequestsPerDay).toBeCloseTo(12);
    expect(heavy.state.lastUnprocessedRequestsPerDay).toBeGreaterThan(0);
    expect(heavy.cash.current).toBeCloseTo(36);
    expect(premium.state.lastProcessedRequestsPerDay).toBe(24);
    expect(premium.cash.current).toBe(96);
  });

  it('keeps one indefinitely retained end-of-tick customer snapshot per game date', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const first = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const sameDay = advanceGeneralCustomers(first.state, first.cash, catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const nextDate = { year: 2026, month: 1, day: 4, weekday: 'sunday' } as const;
    const nextDay = advanceGeneralCustomers(sameDay.state, sameDay.cash, catalog, operations, {
      date: nextDate, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });

    expect(nextDay.state.history).toHaveLength(2);
    expect(nextDay.state.history[0]).toMatchObject({
      date,
      customerCount: sameDay.state.customerCount,
      trust: sameDay.state.trust,
      demandRequestsPerDay: sameDay.state.lastDemandRequestsPerDay,
      processedRequestsPerDay: sameDay.state.lastProcessedRequestsPerDay,
      revenuePerDay: sameDay.state.lastRevenuePerDay,
    });
    expect(nextDay.state.history[1]).toMatchObject({ date: nextDate, customerCount: nextDay.state.customerCount });
  });

  it('keeps the latest game day of hourly demand samples without replacing the daily history', () => {
    let state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    let cash = createCashState(0);

    for (let hour = 0; hour < GAME_HOURS_PER_DAY + 2; hour += 1) {
      const result = advanceGeneralCustomers(state, cash, catalog, operations, {
        date: {
          ...date,
          day: hour < GAME_HOURS_PER_DAY ? 3 : 4,
          weekday: hour < GAME_HOURS_PER_DAY ? 'saturday' : 'sunday',
          hour: hour % GAME_HOURS_PER_DAY,
        },
        elapsedGameHours: 1,
        serviceModel: model,
        serverCapacityPerDay: hour % 2 === 0 ? 24 : 12,
        reservedServerCapacityPerDay: 0,
      });
      state = result.state;
      cash = result.cash;
    }

    expect(state.hourlyDemandHistory).toHaveLength(GENERAL_CUSTOMER_HOURLY_DEMAND_HISTORY_LIMIT);
    expect(state.hourlyDemandHistory[0]?.dateTime).toMatchObject({ day: 3, hour: 2 });
    expect(state.hourlyDemandHistory.at(-1)).toMatchObject({
      dateTime: { day: 4, hour: 1 },
      demandRequestsPerDay: expect.any(Number),
      processedRequestsPerDay: expect.any(Number),
      unprocessedRequestsPerDay: expect.any(Number),
    });
    expect(state.history).toHaveLength(2);
  });

  it('slows but does not stop growth under capacity pressure and escalates overload only after data-defined duration', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const first = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });
    const delayed = advanceGeneralCustomers(first.state, first.cash, catalog, operations, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });
    const outage = advanceGeneralCustomers(delayed.state, delayed.cash, catalog, operations, {
      date, elapsedGameHours: 2, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });

    expect(first.state.overload.stage).toBe('normal');
    expect(delayed.state.overload.stage).toBe('response-delay');
    expect(outage.state.overload.stage).toBe('outage');
    expect(first.state.customerCount).toBeGreaterThan(24);
    expect(outage.state.trust).toBeLessThan(first.state.trust);
  });

  it('uses trust as a customer-retention input without using quality for churn', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 100 };
    const lowTrust = advanceGeneralCustomers({ ...state, trust: 0 }, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 0 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });
    const highTrust = advanceGeneralCustomers({ ...state, trust: 100 }, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 2 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });
    const highQuality = advanceGeneralCustomers({ ...state, trust: 0 }, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 2 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });

    expect(highTrust.state.customerCount).toBeGreaterThan(lowTrust.state.customerCount);
    expect(highQuality.state.customerCount).toBe(lowTrust.state.customerCount);
    expect(highTrust.state.trust).toBeGreaterThan(100);
  });

  it.each([
    ['hallucination rate', { hallucinationRate: -3 }],
    ['context window', { contextWindow: 4 }],
  ] as const)('improves customer retention when only model %s improves', (_label, improvement) => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 100, trust: 0 };
    const baseline = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });
    const improved = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, ...improvement }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });

    expect(improved.state.customerCount).toBeGreaterThan(baseline.state.customerCount);
  });

  it.each([
    ['quality', { quality: 3 }],
    ['generation speed', { generationSpeed: 3 }],
  ] as const)('does not change customer retention when only model %s improves', (_label, improvement) => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 100, trust: 0 };
    const baseline = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0,
    });
    const improved = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, ...improvement }, serverCapacityPerDay: 1_000, reservedServerCapacityPerDay: 0,
    });

    expect(improved.state.customerCount).toBe(baseline.state.customerCount);
  });

  it.each([
    ['hallucinationChurnPerPointPerDay', -0.001],
    ['contextWindowRetentionPerPointPerDay', Number.NaN],
  ] as const)('rejects an invalid %s balance value', (key, value) => {
    expect(() => createGeneralCustomerCatalog({ ...catalog, [key]: value })).toThrow('Invalid customer balance');
  });

  it('derives current promotion, demand, throughput, revenue, trust, and overload for display from state and catalog', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 10, lastDemandRequestsPerDay: 12, lastProcessedRequestsPerDay: 10, lastUnprocessedRequestsPerDay: 2, lastRevenuePerDay: 30 };

    expect(getGeneralCustomerDisplay(state, catalog)).toEqual(expect.objectContaining({
      promotion: 2, customerCount: 10, demandRequestsPerDay: 12, processedRequestsPerDay: 10,
      unprocessedRequestsPerDay: 2, revenuePerDay: 30, trust: 50, overloadStage: 'normal', overloadStageLabel: '정상',
    }));

    expect(getGeneralCustomerDisplay({
      ...state,
      overload: { consecutiveGameHours: 4, stage: 'outage' },
    }, catalog)).toMatchObject({ overloadStage: 'outage', overloadStageLabel: '서비스 중단' });
    expect(getGeneralCustomerDisplay({
      ...state,
      overload: { consecutiveGameHours: 4, stage: 'future-stage' },
    }, catalog)).toMatchObject({ overloadStage: 'future-stage', overloadStageLabel: '부하 경고' });
  });

  it('rejects missing player-facing overload labels at the catalog boundary', () => {
    expect(() => createGeneralCustomerCatalog({ ...catalog, normalOverloadStageLabel: '' })).toThrow('Invalid overload stage label');
    expect(() => createGeneralCustomerCatalog({
      ...catalog,
      overloadStages: [{ ...catalog.overloadStages[0]!, label: '' }, catalog.overloadStages[1]!],
    })).toThrow('Invalid overload stage');
  });

  it('rejects a blank revenue ledger content id', () => {
    expect(() => createGeneralCustomerCatalog({ ...catalog, revenueContentId: ' ' }))
      .toThrow('Invalid customer revenue content id');
  });

  it('applies a campaign bonus only while it is supplied by the campaign system', () => {
    const state = createGeneralCustomerState(catalog);
    const withoutCampaign = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: model, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0,
    });
    const withCampaign = advanceGeneralCustomers(state, createCashState(0), catalog, operations, {
      date, elapsedGameHours: GAME_HOURS_PER_DAY, serviceModel: model, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0, campaignPromotionBonus: 2,
    });

    expect(withCampaign.state.customerCount).toBeGreaterThan(withoutCampaign.state.customerCount);
    expect(getGeneralCustomerDisplay(state, catalog, 2)).toMatchObject({ basePromotion: 1, wordOfMouthPromotion: 0, campaignPromotionBonus: 2, promotion: 3 });
  });
});
