import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import {
  advancePromotionCampaign,
  cancelPromotionCampaign,
  createPromotionCampaignCatalog,
  createPromotionCampaignState,
  getCampaignPromotionBonus,
  getPromotionCampaignDailyCost,
  NO_ACTIVE_CAMPAIGN_PROMOTION_BONUS,
  PROMOTION_CAMPAIGN_DURATION_GAME_HOURS,
  startPromotionCampaign,
} from './PromotionCampaign';

const costs = createCostCatalog([
  { contentId: 'campaign/local-launch', amount: 300 },
  { contentId: 'campaign/growth-sprint', amount: 800 },
]);
const catalog = createPromotionCampaignCatalog([
  { id: 'local-launch', label: '지역 출시 홍보', costContentId: 'campaign/local-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 2 },
  { id: 'growth-sprint', label: '성장 집중 홍보', costContentId: 'campaign/growth-sprint', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 6 },
], costs);
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('promotion campaigns', () => {
  it('uses the named no-campaign promotion bonus when inactive', () => {
    expect(getCampaignPromotionBonus(createPromotionCampaignState(), catalog))
      .toBe(NO_ACTIVE_CAMPAIGN_PROMOTION_BONUS);
  });

  it('rejects duplicate, unpriced, non-weekly, and non-positive-bonus campaign definitions', () => {
    expect(() => createPromotionCampaignCatalog([
      { id: 'duplicate', label: 'A', costContentId: 'campaign/local-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 1 },
      { id: 'duplicate', label: 'B', costContentId: 'campaign/local-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'duplicate'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'unpriced', label: '미가격', costContentId: 'campaign/unknown', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'unpriced'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'non-weekly', label: '비정규 기간', costContentId: 'campaign/local-launch', durationGameHours: 72, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'non-weekly'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'empty-bonus', label: '무효', costContentId: 'campaign/local-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 0 },
    ], costs)).toThrow("Invalid promotion campaign 'empty-bonus'");
  });

  it('starts a weekly campaign by charging only its first daily installment and exposes its promotion bonus', () => {
    const result = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (result.status !== 'success') throw new Error('test setup failed');

    expect(getPromotionCampaignDailyCost(catalog.campaignsById['local-launch']!, catalog)).toBeCloseTo(300 / 7);
    expect(result.cash.current).toBeCloseTo(1_000 - 300 / 7);
    expect(result.state.activeCampaign).toEqual({ campaignId: 'local-launch', remainingGameHours: 168 });
    expect(getCampaignPromotionBonus(result.state, catalog)).toBe(2);
  });

  it('requires only the first daily installment to start and otherwise preserves rejected state', () => {
    const initial = createPromotionCampaignState();
    const insufficientCash = createCashState(300 / 7 - 0.01);
    const insufficient = startPromotionCampaign(initial, insufficientCash, catalog, { campaignId: 'local-launch', date });
    const unknown = startPromotionCampaign(initial, createCashState(1_000), catalog, { campaignId: 'unknown', date });
    const started = startPromotionCampaign(initial, createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const concurrent = startPromotionCampaign(started.state, started.cash, catalog, { campaignId: 'growth-sprint', date });

    expect(insufficient).toMatchObject({ status: 'rejected', reason: 'insufficient-cash', state: initial, cash: insufficientCash });
    expect(unknown).toMatchObject({ status: 'rejected', reason: 'unknown-campaign', state: initial, cash: createCashState(1_000) });
    expect(concurrent).toMatchObject({ status: 'rejected', reason: 'campaign-already-active', state: started.state, cash: started.cash });
  });

  it('charges one installment every 24 game hours and stops immediately when a renewal cannot be paid', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(300 / 7), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const beforeRenewal = advancePromotionCampaign(started.state, started.cash, catalog, { elapsedGameHours: 23, date });
    const unpaidRenewal = advancePromotionCampaign(beforeRenewal.state, beforeRenewal.cash, catalog, { elapsedGameHours: 1, date });

    expect(beforeRenewal.state.activeCampaign?.remainingGameHours).toBe(145);
    expect(beforeRenewal.cash.current).toBeCloseTo(0);
    expect(unpaidRenewal.state.activeCampaign).toBeNull();
    expect(unpaidRenewal.cash).toBe(beforeRenewal.cash);
    expect(getCampaignPromotionBonus(unpaidRenewal.state, catalog)).toBe(0);
  });

  it('collects exactly seven installments across the full week and removes the whole bonus at expiry', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const almostFinished = advancePromotionCampaign(started.state, started.cash, catalog, { elapsedGameHours: 167, date });
    const finished = advancePromotionCampaign(almostFinished.state, almostFinished.cash, catalog, { elapsedGameHours: 1, date });

    expect(getCampaignPromotionBonus(almostFinished.state, catalog)).toBe(2);
    expect(finished.state.activeCampaign).toBeNull();
    expect(finished.cash.current).toBeCloseTo(700);
    expect(getCampaignPromotionBonus(finished.state, catalog)).toBe(0);
  });

  it('allows immediate cancellation and restart without refunding the installment already paid', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const cancelled = cancelPromotionCampaign(started.state);
    if (cancelled.status !== 'success') throw new Error('test setup failed');
    const restarted = startPromotionCampaign(cancelled.state, started.cash, catalog, { campaignId: 'growth-sprint', date });

    expect(cancelled.state.activeCampaign).toBeNull();
    expect(started.cash.current).toBeCloseTo(1_000 - 300 / 7);
    expect(restarted.status === 'success' ? restarted.cash.current : NaN).toBeCloseTo(1_000 - 300 / 7 - 800 / 7);
    expect(restarted).toMatchObject({ status: 'success', state: { activeCampaign: { campaignId: 'growth-sprint' } } });
  });

  it('rejects invalid elapsed campaign durations without mutating active state', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');

    expect(() => advancePromotionCampaign(started.state, started.cash, catalog, { elapsedGameHours: -1, date })).toThrow('Campaign duration must be a non-negative finite number.');
    expect(() => advancePromotionCampaign(started.state, started.cash, catalog, { elapsedGameHours: Number.POSITIVE_INFINITY, date })).toThrow('Campaign duration must be a non-negative finite number.');
    expect(advancePromotionCampaign(started.state, started.cash, catalog, { elapsedGameHours: 0, date })).toEqual({ state: started.state, cash: started.cash });
  });
});
