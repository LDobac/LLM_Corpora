import { describe, expect, it } from 'vitest';
import { createCashState } from './Cash';
import { createCostCatalog } from './CostCatalog';
import {
  advancePromotionCampaign,
  cancelPromotionCampaign,
  createPromotionCampaignCatalog,
  createPromotionCampaignState,
  getCampaignPromotionBonus,
  startPromotionCampaign,
} from './PromotionCampaign';

const costs = createCostCatalog([
  { contentId: 'campaign/local-launch', amount: 300 },
  { contentId: 'campaign/growth-sprint', amount: 800 },
]);
const catalog = createPromotionCampaignCatalog([
  { id: 'local-launch', label: '지역 출시 홍보', costContentId: 'campaign/local-launch', durationGameHours: 72, promotionBonus: 2 },
  { id: 'growth-sprint', label: '성장 집중 홍보', costContentId: 'campaign/growth-sprint', durationGameHours: 120, promotionBonus: 6 },
], costs);
const date = { year: 2026, month: 1, day: 3, weekday: 'saturday' } as const;

describe('promotion campaigns', () => {
  it('rejects duplicate, unpriced, fractional-duration, and non-positive-bonus campaign definitions', () => {
    expect(() => createPromotionCampaignCatalog([
      { id: 'duplicate', label: 'A', costContentId: 'campaign/local-launch', durationGameHours: 24, promotionBonus: 1 },
      { id: 'duplicate', label: 'B', costContentId: 'campaign/local-launch', durationGameHours: 24, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'duplicate'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'unpriced', label: '미가격', costContentId: 'campaign/unknown', durationGameHours: 24, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'unpriced'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'fractional', label: '분할', costContentId: 'campaign/local-launch', durationGameHours: 1.5, promotionBonus: 1 },
    ], costs)).toThrow("Invalid promotion campaign 'fractional'");
    expect(() => createPromotionCampaignCatalog([
      { id: 'empty-bonus', label: '무효', costContentId: 'campaign/local-launch', durationGameHours: 24, promotionBonus: 0 },
    ], costs)).toThrow("Invalid promotion campaign 'empty-bonus'");
  });

  it('starts a data-defined campaign by charging its content cost and exposes only its active promotion bonus', () => {
    const result = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (result.status !== 'success') throw new Error('test setup failed');

    expect(result.cash.current).toBe(700);
    expect(result.state.activeCampaign).toEqual({ campaignId: 'local-launch', remainingGameHours: 72 });
    expect(getCampaignPromotionBonus(result.state, catalog)).toBe(2);
  });

  it('keeps campaign and cash unchanged when funds are insufficient, a campaign is already active, or the campaign id is unknown', () => {
    const initial = createPromotionCampaignState();
    const insufficient = startPromotionCampaign(initial, createCashState(299), catalog, { campaignId: 'local-launch', date });
    const unknown = startPromotionCampaign(initial, createCashState(1_000), catalog, { campaignId: 'unknown', date });
    const started = startPromotionCampaign(initial, createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const concurrent = startPromotionCampaign(started.state, started.cash, catalog, { campaignId: 'growth-sprint', date });

    expect(insufficient).toMatchObject({ status: 'rejected', reason: 'insufficient-cash', state: initial, cash: createCashState(299) });
    expect(unknown).toMatchObject({ status: 'rejected', reason: 'unknown-campaign', state: initial, cash: createCashState(1_000) });
    expect(concurrent).toMatchObject({ status: 'rejected', reason: 'campaign-already-active', state: started.state, cash: started.cash });
  });

  it('removes the whole bonus exactly when the game-time duration ends and allows a new campaign after cancellation without a refund', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');
    const almostFinished = advancePromotionCampaign(started.state, catalog, 71);
    const finished = advancePromotionCampaign(almostFinished, catalog, 1);
    const cancelled = cancelPromotionCampaign(started.state);
    if (cancelled.status !== 'success') throw new Error('test setup failed');
    const restarted = startPromotionCampaign(cancelled.state, createCashState(1_000), catalog, { campaignId: 'growth-sprint', date });

    expect(getCampaignPromotionBonus(almostFinished, catalog)).toBe(2);
    expect(finished.activeCampaign).toBeNull();
    expect(getCampaignPromotionBonus(finished, catalog)).toBe(0);
    expect(cancelled.state.activeCampaign).toBeNull();
    expect(started.cash.current).toBe(700);
    expect(restarted).toMatchObject({ status: 'success', state: { activeCampaign: { campaignId: 'growth-sprint' } } });
  });

  it('rejects invalid elapsed campaign durations without mutating active state', () => {
    const started = startPromotionCampaign(createPromotionCampaignState(), createCashState(1_000), catalog, { campaignId: 'local-launch', date });
    if (started.status !== 'success') throw new Error('test setup failed');

    expect(() => advancePromotionCampaign(started.state, catalog, -1)).toThrow('Campaign duration must be a non-negative finite number.');
    expect(() => advancePromotionCampaign(started.state, catalog, Number.POSITIVE_INFINITY)).toThrow('Campaign duration must be a non-negative finite number.');
    expect(advancePromotionCampaign(started.state, catalog, 0)).toBe(started.state);
  });
});
