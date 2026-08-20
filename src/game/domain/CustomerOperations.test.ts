import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { advanceGeneralCustomers, createGeneralCustomerCatalog, createGeneralCustomerState, getGeneralCustomerDisplay, getGeneralCustomerServerDemandPerDay } from './CustomerOperations';

const catalog = createGeneralCustomerCatalog({
  basePromotion: 1,
  wordOfMouthPromotionPerCustomer: 0.1,
  acquisitionPerPromotionPerDay: 1,
  qualityRetentionPerPointPerDay: 0.01,
  trustRetentionPerPointPerDay: 0.001,
  hallucinationChurnPerPointPerDay: 0.002,
  generationSpeedRetentionPerPointPerDay: 0.002,
  contextWindowRetentionPerPointPerDay: 0.001,
  baseDailyChurnRate: 0.02,
  requestsPerCustomerPerDay: 1,
  minimumModelServerLoad: 1,
  fixedRevenuePerProcessedRequest: 3,
  capacityLimitedGrowthMultiplier: 0.5,
  initialTrust: 50,
  stableTrustPerGameHour: 0.1,
  overloadRecoveryPerGameHour: 1,
  overloadStages: [
    { id: 'response-delay', minimumOverloadRatio: 0.1, minimumConsecutiveGameHours: 2, customerChurnRatePerDay: 0.05, trustChangePerGameHour: -1 },
    { id: 'outage', minimumOverloadRatio: 0.5, minimumConsecutiveGameHours: 4, customerChurnRatePerDay: 0.2, trustChangePerGameHour: -3 },
  ],
});
const model = { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 1 } as const;
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('general customer operations', () => {
  it('projects current server demand from customer request demand and the serving model load', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };

    expect(getGeneralCustomerServerDemandPerDay(state, catalog, null)).toBe(0);
    expect(getGeneralCustomerServerDemandPerDay(state, catalog, { ...model, serverLoad: 0.5 })).toBe(24);
    expect(getGeneralCustomerServerDemandPerDay(state, catalog, { ...model, serverLoad: 2 })).toBe(48);
  });

  it('keeps customer demand and revenue absent until a representative model is serving', () => {
    const state = createGeneralCustomerState(catalog);
    const result = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: null, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0,
    });

    expect(result).toEqual({ state, cash: createCashState(0) });
  });

  it('uses only processed demand for fixed-price revenue and treats model server load as capacity consumption', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const light = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const heavy = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: { ...model, serverLoad: 2 }, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });

    expect(light.state.lastProcessedRequestsPerDay).toBe(24);
    expect(light.cash.current).toBe(72);
    expect(heavy.state.lastProcessedRequestsPerDay).toBe(12);
    expect(heavy.state.lastUnprocessedRequestsPerDay).toBeGreaterThan(0);
    expect(heavy.cash.current).toBe(36);
  });

  it('keeps one indefinitely retained end-of-tick customer snapshot per game date', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const first = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const sameDay = advanceGeneralCustomers(first.state, first.cash, catalog, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 24, reservedServerCapacityPerDay: 0,
    });
    const nextDate = { year: 2026, month: 1, day: 4, weekday: 'sunday' } as const;
    const nextDay = advanceGeneralCustomers(sameDay.state, sameDay.cash, catalog, {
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

  it('slows but does not stop growth under capacity pressure and escalates overload only after data-defined duration', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 24 };
    const first = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });
    const delayed = advanceGeneralCustomers(first.state, first.cash, catalog, {
      date, elapsedGameHours: 1, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });
    const outage = advanceGeneralCustomers(delayed.state, delayed.cash, catalog, {
      date, elapsedGameHours: 2, serviceModel: model, serverCapacityPerDay: 12, reservedServerCapacityPerDay: 0,
    });

    expect(first.state.overload.stage).toBe('normal');
    expect(delayed.state.overload.stage).toBe('response-delay');
    expect(outage.state.overload.stage).toBe('outage');
    expect(first.state.customerCount).toBeGreaterThan(24);
    expect(outage.state.trust).toBeLessThan(first.state.trust);
  });

  it('uses current model quality and trust as separate data-defined customer retention inputs', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 100 };
    const lowTrust = advanceGeneralCustomers({ ...state, trust: 0 }, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: { ...model, quality: 0 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });
    const highQualityAndTrust = advanceGeneralCustomers({ ...state, trust: 100 }, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: { ...model, quality: 2 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });

    expect(highQualityAndTrust.state.customerCount).toBeGreaterThan(lowTrust.state.customerCount);
    expect(highQualityAndTrust.state.trust).toBeGreaterThan(100);
  });

  it.each([
    ['quality', { quality: 2 }],
    ['hallucination rate', { hallucinationRate: -3 }],
    ['generation speed', { generationSpeed: 3 }],
    ['context window', { contextWindow: 4 }],
  ] as const)('improves customer retention when only model %s improves', (_label, improvement) => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 100, trust: 0 };
    const baseline = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });
    const improved = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: { ...model, quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, ...improvement }, serverCapacityPerDay: 200, reservedServerCapacityPerDay: 0,
    });

    expect(improved.state.customerCount).toBeGreaterThan(baseline.state.customerCount);
  });

  it.each([
    ['hallucinationChurnPerPointPerDay', -0.001],
    ['generationSpeedRetentionPerPointPerDay', Number.POSITIVE_INFINITY],
    ['contextWindowRetentionPerPointPerDay', Number.NaN],
  ] as const)('rejects an invalid %s balance value', (key, value) => {
    expect(() => createGeneralCustomerCatalog({ ...catalog, [key]: value })).toThrow('Invalid customer balance');
  });

  it('derives current promotion, demand, throughput, revenue, trust, and overload for display from state and catalog', () => {
    const state = { ...createGeneralCustomerState(catalog), customerCount: 10, lastDemandRequestsPerDay: 12, lastProcessedRequestsPerDay: 10, lastUnprocessedRequestsPerDay: 2, lastRevenuePerDay: 30 };

    expect(getGeneralCustomerDisplay(state, catalog)).toEqual(expect.objectContaining({
      promotion: 2, customerCount: 10, demandRequestsPerDay: 12, processedRequestsPerDay: 10,
      unprocessedRequestsPerDay: 2, revenuePerDay: 30, trust: 50, overloadStage: 'normal',
    }));
  });

  it('applies a campaign bonus only while it is supplied by the campaign system', () => {
    const state = createGeneralCustomerState(catalog);
    const withoutCampaign = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: model, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0,
    });
    const withCampaign = advanceGeneralCustomers(state, createCashState(0), catalog, {
      date, elapsedGameHours: 24, serviceModel: model, serverCapacityPerDay: 15, reservedServerCapacityPerDay: 0, campaignPromotionBonus: 2,
    });

    expect(withCampaign.state.customerCount).toBeGreaterThan(withoutCampaign.state.customerCount);
    expect(getGeneralCustomerDisplay(state, catalog, 2)).toMatchObject({ basePromotion: 1, wordOfMouthPromotion: 0, campaignPromotionBonus: 2, promotion: 3 });
  });
});
