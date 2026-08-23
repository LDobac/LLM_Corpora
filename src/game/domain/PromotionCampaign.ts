import { attemptCashExpense, CashChangeReason, type CashState } from './Cash';
import type { CostCatalog } from './CostCatalog';
import { GAME_HOURS_PER_DAY, type GameDate } from './GameTime';

export const PROMOTION_CAMPAIGN_DURATION_DAYS = 7;
export const PROMOTION_CAMPAIGN_BILLING_INTERVAL_GAME_HOURS = GAME_HOURS_PER_DAY;
export const PROMOTION_CAMPAIGN_DURATION_GAME_HOURS = PROMOTION_CAMPAIGN_DURATION_DAYS * PROMOTION_CAMPAIGN_BILLING_INTERVAL_GAME_HOURS;
export const NO_ACTIVE_CAMPAIGN_PROMOTION_BONUS = 0;

export interface PromotionCampaignDefinition {
  readonly id: string;
  readonly label: string;
  readonly costContentId: string;
  readonly durationGameHours: number;
  readonly promotionBonus: number;
}

export interface PromotionCampaignCatalog {
  readonly campaigns: readonly PromotionCampaignDefinition[];
  readonly campaignsById: Readonly<Record<string, PromotionCampaignDefinition>>;
  readonly costs: CostCatalog;
}

export interface PromotionCampaignState {
  readonly activeCampaign: { readonly campaignId: string; readonly remainingGameHours: number } | null;
}

export type StartPromotionCampaignResult =
  | { readonly status: 'success'; readonly state: PromotionCampaignState; readonly cash: CashState }
  | { readonly status: 'rejected'; readonly reason: 'unknown-campaign' | 'campaign-already-active' | 'insufficient-cash'; readonly state: PromotionCampaignState; readonly cash: CashState };

export type CancelPromotionCampaignResult =
  | { readonly status: 'success'; readonly state: PromotionCampaignState }
  | { readonly status: 'rejected'; readonly reason: 'no-active-campaign'; readonly state: PromotionCampaignState };

/** Campaign definitions carry weekly costs and promotion bonuses as tunable content data. */
export function createPromotionCampaignCatalog(
  campaigns: readonly PromotionCampaignDefinition[],
  costs: CostCatalog,
): PromotionCampaignCatalog {
  const campaignsById: Record<string, PromotionCampaignDefinition> = {};
  for (const campaign of campaigns) {
    if (campaign.id.trim() === '' || campaignsById[campaign.id] !== undefined || campaign.label.trim() === '' || campaign.costContentId.trim() === '' || campaign.durationGameHours !== PROMOTION_CAMPAIGN_DURATION_GAME_HOURS || !Number.isFinite(campaign.promotionBonus) || campaign.promotionBonus <= 0 || costs.amountsByContentId[campaign.costContentId] === undefined) {
      throw new Error(`Invalid promotion campaign '${campaign.id}'.`);
    }
    campaignsById[campaign.id] = Object.freeze({ ...campaign });
  }
  return Object.freeze({ campaigns: Object.freeze(Object.values(campaignsById)), campaignsById: Object.freeze(campaignsById), costs });
}

export function createPromotionCampaignState(): PromotionCampaignState {
  return { activeCampaign: null };
}

export function startPromotionCampaign(
  state: PromotionCampaignState,
  cash: CashState,
  catalog: PromotionCampaignCatalog,
  command: { readonly campaignId: string; readonly date: GameDate },
): StartPromotionCampaignResult {
  const campaign = catalog.campaignsById[command.campaignId];
  if (campaign === undefined) return { status: 'rejected', reason: 'unknown-campaign', state, cash };
  if (state.activeCampaign !== null) return { status: 'rejected', reason: 'campaign-already-active', state, cash };
  const expense = attemptCashExpense(cash, {
    date: command.date,
    amount: getPromotionCampaignDailyCost(campaign, catalog),
    reason: CashChangeReason.Campaign,
    contentId: campaign.costContentId,
  });
  if (expense.status === 'rejected') return { status: 'rejected', reason: 'insufficient-cash', state, cash };
  return { status: 'success', state: { activeCampaign: { campaignId: campaign.id, remainingGameHours: campaign.durationGameHours } }, cash: expense.cash };
}

export function getPromotionCampaignDailyCost(
  campaign: PromotionCampaignDefinition,
  catalog: PromotionCampaignCatalog,
): number {
  const weeklyCost = catalog.costs.amountsByContentId[campaign.costContentId];
  if (weeklyCost === undefined) throw new Error(`Promotion campaign '${campaign.id}' has no cost.`);
  return weeklyCost / PROMOTION_CAMPAIGN_DURATION_DAYS;
}

/** Advances only with game time and collects each new day's installment after the paid day ends. */
export function advancePromotionCampaign(
  state: PromotionCampaignState,
  cash: CashState,
  catalog: PromotionCampaignCatalog,
  command: { readonly elapsedGameHours: number; readonly date: GameDate },
): { readonly state: PromotionCampaignState; readonly cash: CashState } {
  const { elapsedGameHours } = command;
  if (!Number.isFinite(elapsedGameHours) || elapsedGameHours < 0) throw new Error('Campaign duration must be a non-negative finite number.');
  if (state.activeCampaign === null || elapsedGameHours === 0) return { state, cash };
  const campaign = getActiveDefinition(state, catalog);
  const remainingGameHours = Math.max(0, state.activeCampaign.remainingGameHours - elapsedGameHours);
  const elapsedBefore = campaign.durationGameHours - state.activeCampaign.remainingGameHours;
  const elapsedAfter = campaign.durationGameHours - remainingGameHours;
  const maximumRenewals = PROMOTION_CAMPAIGN_DURATION_DAYS - 1;
  const renewalsBefore = Math.min(maximumRenewals, Math.floor(elapsedBefore / PROMOTION_CAMPAIGN_BILLING_INTERVAL_GAME_HOURS));
  const renewalsAfter = Math.min(maximumRenewals, Math.floor(elapsedAfter / PROMOTION_CAMPAIGN_BILLING_INTERVAL_GAME_HOURS));
  let nextCash = cash;
  for (let renewal = renewalsBefore; renewal < renewalsAfter; renewal += 1) {
    const expense = attemptCashExpense(nextCash, {
      date: command.date,
      amount: getPromotionCampaignDailyCost(campaign, catalog),
      reason: CashChangeReason.Campaign,
      contentId: campaign.costContentId,
    });
    if (expense.status === 'rejected') return { state: { activeCampaign: null }, cash: nextCash };
    nextCash = expense.cash;
  }
  return {
    state: remainingGameHours === 0
      ? { activeCampaign: null }
      : { activeCampaign: { ...state.activeCampaign, remainingGameHours } },
    cash: nextCash,
  };
}

/** Cancelling ends the campaign immediately; paid daily installments are intentionally not refunded. */
export function cancelPromotionCampaign(state: PromotionCampaignState): CancelPromotionCampaignResult {
  return state.activeCampaign === null
    ? { status: 'rejected', reason: 'no-active-campaign', state }
    : { status: 'success', state: { activeCampaign: null } };
}

export function getCampaignPromotionBonus(state: PromotionCampaignState, catalog: PromotionCampaignCatalog): number {
  return state.activeCampaign === null
    ? NO_ACTIVE_CAMPAIGN_PROMOTION_BONUS
    : getActiveDefinition(state, catalog).promotionBonus;
}

function getActiveDefinition(state: PromotionCampaignState, catalog: PromotionCampaignCatalog): PromotionCampaignDefinition {
  const campaign = state.activeCampaign === null ? undefined : catalog.campaignsById[state.activeCampaign.campaignId];
  if (campaign === undefined) throw new Error('Active promotion campaign is not defined in the catalog.');
  return campaign;
}
