import { attemptContentExpense, CashChangeReason, type CashState } from './Cash';
import type { CostCatalog } from './CostCatalog';
import type { GameDate } from './GameTime';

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

/** Campaign definitions carry all costs, durations, and promotion bonuses as tunable content data. */
export function createPromotionCampaignCatalog(
  campaigns: readonly PromotionCampaignDefinition[],
  costs: CostCatalog,
): PromotionCampaignCatalog {
  const campaignsById: Record<string, PromotionCampaignDefinition> = {};
  for (const campaign of campaigns) {
    if (campaign.id.trim() === '' || campaignsById[campaign.id] !== undefined || campaign.label.trim() === '' || campaign.costContentId.trim() === '' || !Number.isInteger(campaign.durationGameHours) || campaign.durationGameHours <= 0 || !Number.isFinite(campaign.promotionBonus) || campaign.promotionBonus <= 0 || costs.amountsByContentId[campaign.costContentId] === undefined) {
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
  const expense = attemptContentExpense(cash, catalog.costs, { date: command.date, reason: CashChangeReason.Campaign, contentId: campaign.costContentId });
  if (expense.status === 'rejected') return { status: 'rejected', reason: 'insufficient-cash', state, cash };
  return { status: 'success', state: { activeCampaign: { campaignId: campaign.id, remainingGameHours: campaign.durationGameHours } }, cash: expense.cash };
}

/** Advances only with game time. When time reaches zero the bonus vanishes in full. */
export function advancePromotionCampaign(
  state: PromotionCampaignState,
  catalog: PromotionCampaignCatalog,
  elapsedGameHours: number,
): PromotionCampaignState {
  if (!Number.isFinite(elapsedGameHours) || elapsedGameHours < 0) throw new Error('Campaign duration must be a non-negative finite number.');
  if (state.activeCampaign === null || elapsedGameHours === 0) return state;
  getActiveDefinition(state, catalog);
  const remainingGameHours = Math.max(0, state.activeCampaign.remainingGameHours - elapsedGameHours);
  return remainingGameHours === 0 ? { activeCampaign: null } : { activeCampaign: { ...state.activeCampaign, remainingGameHours } };
}

/** Cancelling ends the campaign immediately; the start expense is intentionally not refunded. */
export function cancelPromotionCampaign(state: PromotionCampaignState): CancelPromotionCampaignResult {
  return state.activeCampaign === null
    ? { status: 'rejected', reason: 'no-active-campaign', state }
    : { status: 'success', state: { activeCampaign: null } };
}

export function getCampaignPromotionBonus(state: PromotionCampaignState, catalog: PromotionCampaignCatalog): number {
  return state.activeCampaign === null ? 0 : getActiveDefinition(state, catalog).promotionBonus;
}

function getActiveDefinition(state: PromotionCampaignState, catalog: PromotionCampaignCatalog): PromotionCampaignDefinition {
  const campaign = state.activeCampaign === null ? undefined : catalog.campaignsById[state.activeCampaign.campaignId];
  if (campaign === undefined) throw new Error('Active promotion campaign is not defined in the catalog.');
  return campaign;
}
