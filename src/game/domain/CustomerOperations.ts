import { CashChangeReason, recordCashIncome, type CashState } from './Cash';
import type { GameDate } from './GameTime';
import type { ModelBlockStats } from './ModelGraph';

export type OverloadStageId = 'normal' | string;

export interface OverloadStageDefinition {
  readonly id: Exclude<OverloadStageId, 'normal'>;
  readonly minimumOverloadRatio: number;
  readonly minimumConsecutiveGameHours: number;
  readonly customerChurnRatePerDay: number;
  readonly trustChangePerGameHour: number;
}

/** All first-pass customer, revenue, trust, and overload tuning values live here. */
export interface GeneralCustomerCatalog {
  readonly basePromotion: number;
  readonly wordOfMouthPromotionPerCustomer: number;
  readonly acquisitionPerPromotionPerDay: number;
  readonly qualityRetentionPerPointPerDay: number;
  readonly trustRetentionPerPointPerDay: number;
  readonly hallucinationChurnPerPointPerDay: number;
  readonly generationSpeedRetentionPerPointPerDay: number;
  readonly contextWindowRetentionPerPointPerDay: number;
  readonly baseDailyChurnRate: number;
  readonly requestsPerCustomerPerDay: number;
  readonly minimumModelServerLoad: number;
  readonly fixedRevenuePerProcessedRequest: number;
  readonly capacityLimitedGrowthMultiplier: number;
  readonly initialTrust: number;
  readonly stableTrustPerGameHour: number;
  readonly overloadRecoveryPerGameHour: number;
  readonly overloadStages: readonly OverloadStageDefinition[];
}

export interface GeneralCustomerState {
  readonly customerCount: number;
  readonly trust: number;
  readonly history: readonly DailyGeneralCustomerHistoryEntry[];
  readonly overload: { readonly consecutiveGameHours: number; readonly stage: OverloadStageId };
  readonly lastDemandRequestsPerDay: number;
  readonly lastProcessedRequestsPerDay: number;
  readonly lastUnprocessedRequestsPerDay: number;
  readonly lastRevenuePerDay: number;
}

export interface DailyGeneralCustomerHistoryEntry {
  readonly date: GameDate;
  readonly customerCount: number;
  readonly trust: number;
  readonly demandRequestsPerDay: number;
  readonly processedRequestsPerDay: number;
  readonly unprocessedRequestsPerDay: number;
  readonly revenuePerDay: number;
}

export interface GeneralCustomerDisplay {
  readonly basePromotion: number;
  readonly wordOfMouthPromotion: number;
  readonly campaignPromotionBonus: number;
  readonly promotion: number;
  readonly customerCount: number;
  readonly demandRequestsPerDay: number;
  readonly processedRequestsPerDay: number;
  readonly unprocessedRequestsPerDay: number;
  readonly revenuePerDay: number;
  readonly trust: number;
  readonly overloadStage: OverloadStageId;
  readonly overloadConsecutiveGameHours: number;
}

export function createGeneralCustomerCatalog(input: GeneralCustomerCatalog): GeneralCustomerCatalog {
  const nonNegative = ['basePromotion', 'wordOfMouthPromotionPerCustomer', 'acquisitionPerPromotionPerDay', 'qualityRetentionPerPointPerDay', 'trustRetentionPerPointPerDay', 'hallucinationChurnPerPointPerDay', 'generationSpeedRetentionPerPointPerDay', 'contextWindowRetentionPerPointPerDay', 'baseDailyChurnRate', 'stableTrustPerGameHour', 'overloadRecoveryPerGameHour'] as const;
  for (const key of nonNegative) if (!Number.isFinite(input[key]) || input[key] < 0) throw new Error(`Invalid customer balance '${key}'.`);
  if (!Number.isFinite(input.requestsPerCustomerPerDay) || input.requestsPerCustomerPerDay <= 0 || !Number.isFinite(input.minimumModelServerLoad) || input.minimumModelServerLoad <= 0 || !Number.isFinite(input.fixedRevenuePerProcessedRequest) || input.fixedRevenuePerProcessedRequest <= 0 || !Number.isFinite(input.capacityLimitedGrowthMultiplier) || input.capacityLimitedGrowthMultiplier < 0 || input.capacityLimitedGrowthMultiplier > 1 || !Number.isFinite(input.initialTrust)) throw new Error('Invalid general customer balance.');
  const ids = new Set<string>();
  let previousRatio = -1;
  let previousHours = -1;
  for (const stage of input.overloadStages) {
    if (stage.id.trim() === '' || ids.has(stage.id) || !Number.isFinite(stage.minimumOverloadRatio) || stage.minimumOverloadRatio <= 0 || !Number.isFinite(stage.minimumConsecutiveGameHours) || stage.minimumConsecutiveGameHours <= 0 || !Number.isFinite(stage.customerChurnRatePerDay) || stage.customerChurnRatePerDay < 0 || !Number.isFinite(stage.trustChangePerGameHour) || stage.trustChangePerGameHour >= 0 || stage.minimumOverloadRatio < previousRatio || stage.minimumConsecutiveGameHours < previousHours) throw new Error(`Invalid overload stage '${stage.id}'.`);
    ids.add(stage.id); previousRatio = stage.minimumOverloadRatio; previousHours = stage.minimumConsecutiveGameHours;
  }
  return Object.freeze({ ...input, overloadStages: Object.freeze(input.overloadStages.map((stage) => Object.freeze({ ...stage }))) });
}

export function createGeneralCustomerState(catalog: GeneralCustomerCatalog): GeneralCustomerState {
  return { customerCount: 0, trust: catalog.initialTrust, history: [], overload: { consecutiveGameHours: 0, stage: 'normal' }, lastDemandRequestsPerDay: 0, lastProcessedRequestsPerDay: 0, lastUnprocessedRequestsPerDay: 0, lastRevenuePerDay: 0 };
}

/** Converts current customer request demand into the server-capacity units consumed by the serving model. */
export function getGeneralCustomerServerDemandPerDay(
  state: Pick<GeneralCustomerState, 'customerCount'>,
  catalog: Pick<GeneralCustomerCatalog, 'requestsPerCustomerPerDay' | 'minimumModelServerLoad'>,
  serviceModel: ModelBlockStats | null,
): number {
  if (serviceModel === null) return 0;
  const requestDemandPerDay = state.customerCount * catalog.requestsPerCustomerPerDay;
  return requestDemandPerDay * Math.max(catalog.minimumModelServerLoad, serviceModel.serverLoad);
}

/** Advances the single aggregate customer market; individual customer objects are deliberately not stored. */
export function advanceGeneralCustomers(
  state: GeneralCustomerState,
  cash: CashState,
  catalog: GeneralCustomerCatalog,
  input: { readonly date: GameDate; readonly elapsedGameHours: number; readonly serviceModel: ModelBlockStats | null; readonly serverCapacityPerDay: number; readonly reservedServerCapacityPerDay: number; readonly campaignPromotionBonus?: number },
): { readonly state: GeneralCustomerState; readonly cash: CashState } {
  if (input.serviceModel === null || !Number.isFinite(input.elapsedGameHours) || input.elapsedGameHours <= 0) return { state, cash };
  if (!Number.isFinite(input.serverCapacityPerDay) || input.serverCapacityPerDay < 0 || !Number.isFinite(input.reservedServerCapacityPerDay) || input.reservedServerCapacityPerDay < 0) throw new Error('Invalid server capacity for general customers.');
  const elapsedDays = input.elapsedGameHours / 24;
  const availableServerCapacity = Math.max(0, input.serverCapacityPerDay - input.reservedServerCapacityPerDay);
  const serverLoad = Math.max(catalog.minimumModelServerLoad, input.serviceModel.serverLoad);
  const demand = state.customerCount * catalog.requestsPerCustomerPerDay;
  const serverDemand = getGeneralCustomerServerDemandPerDay(state, catalog, input.serviceModel);
  const processed = Math.min(demand, availableServerCapacity / serverLoad);
  const unprocessed = Math.max(0, demand - processed);
  const overloadRatio = availableServerCapacity === 0 ? (serverDemand > 0 ? Number.POSITIVE_INFINITY : 0) : Math.max(0, serverDemand - availableServerCapacity) / availableServerCapacity;
  const consecutiveGameHours = unprocessed > 0 ? state.overload.consecutiveGameHours + input.elapsedGameHours : Math.max(0, state.overload.consecutiveGameHours - catalog.overloadRecoveryPerGameHour * input.elapsedGameHours);
  const stage = getOverloadStage(catalog, overloadRatio, consecutiveGameHours);
  const campaignPromotionBonus = input.campaignPromotionBonus ?? 0;
  if (!Number.isFinite(campaignPromotionBonus) || campaignPromotionBonus < 0) throw new Error('Invalid campaign promotion bonus.');
  const promotion = getPromotion(state, catalog, campaignPromotionBonus);
  const growth = promotion * catalog.acquisitionPerPromotionPerDay * elapsedDays * (unprocessed > 0 ? catalog.capacityLimitedGrowthMultiplier : 1);
  const retentionChurn = Math.max(0,
    catalog.baseDailyChurnRate
      - input.serviceModel.quality * catalog.qualityRetentionPerPointPerDay
      - state.trust * catalog.trustRetentionPerPointPerDay
      + input.serviceModel.hallucinationRate * catalog.hallucinationChurnPerPointPerDay
      - input.serviceModel.generationSpeed * catalog.generationSpeedRetentionPerPointPerDay
      - input.serviceModel.contextWindow * catalog.contextWindowRetentionPerPointPerDay,
  );
  const stageChurn = stage === 'normal' ? 0 : catalog.overloadStages.find((item) => item.id === stage)!.customerChurnRatePerDay;
  const customerCount = Math.max(0, state.customerCount + growth - state.customerCount * (retentionChurn + stageChurn) * elapsedDays);
  const trustChange = stage === 'normal'
    ? (demand > 0 && unprocessed === 0 ? catalog.stableTrustPerGameHour * input.elapsedGameHours : 0)
    : catalog.overloadStages.find((item) => item.id === stage)!.trustChangePerGameHour * input.elapsedGameHours;
  const snapshot: DailyGeneralCustomerHistoryEntry = {
    date: input.date,
    customerCount,
    trust: Math.max(0, state.trust + trustChange),
    demandRequestsPerDay: demand,
    processedRequestsPerDay: processed,
    unprocessedRequestsPerDay: unprocessed,
    revenuePerDay: processed * catalog.fixedRevenuePerProcessedRequest,
  };
  const matchingHistoryIndex = state.history.findIndex((entry) => isSameDate(entry.date, input.date));
  const history = matchingHistoryIndex === -1
    ? [...state.history, snapshot]
    : state.history.map((entry, index) => index === matchingHistoryIndex ? snapshot : entry);
  const nextState: GeneralCustomerState = {
    customerCount,
    trust: snapshot.trust,
    history,
    overload: { consecutiveGameHours, stage },
    lastDemandRequestsPerDay: demand,
    lastProcessedRequestsPerDay: processed,
    lastUnprocessedRequestsPerDay: unprocessed,
    lastRevenuePerDay: processed * catalog.fixedRevenuePerProcessedRequest,
  };
  const revenue = processed * catalog.fixedRevenuePerProcessedRequest * elapsedDays;
  return { state: nextState, cash: revenue > 0 ? recordCashIncome(cash, { date: input.date, amount: revenue, reason: CashChangeReason.GeneralCustomerRevenue, contentId: 'general-customers', details: { processedRequests: processed * elapsedDays } }) : cash };
}

export function getGeneralCustomerDisplay(state: GeneralCustomerState, catalog: GeneralCustomerCatalog, campaignPromotionBonus = 0): GeneralCustomerDisplay {
  if (!Number.isFinite(campaignPromotionBonus) || campaignPromotionBonus < 0) throw new Error('Invalid campaign promotion bonus.');
  const wordOfMouthPromotion = getWordOfMouthPromotion(state, catalog);
  return { basePromotion: catalog.basePromotion, wordOfMouthPromotion, campaignPromotionBonus, promotion: catalog.basePromotion + wordOfMouthPromotion + campaignPromotionBonus, customerCount: state.customerCount, demandRequestsPerDay: state.lastDemandRequestsPerDay, processedRequestsPerDay: state.lastProcessedRequestsPerDay, unprocessedRequestsPerDay: state.lastUnprocessedRequestsPerDay, revenuePerDay: state.lastRevenuePerDay, trust: state.trust, overloadStage: state.overload.stage, overloadConsecutiveGameHours: state.overload.consecutiveGameHours };
}

function getPromotion(state: GeneralCustomerState, catalog: GeneralCustomerCatalog, campaignPromotionBonus = 0): number { return catalog.basePromotion + getWordOfMouthPromotion(state, catalog) + campaignPromotionBonus; }
function getWordOfMouthPromotion(state: GeneralCustomerState, catalog: GeneralCustomerCatalog): number { return state.customerCount * catalog.wordOfMouthPromotionPerCustomer; }
function getOverloadStage(catalog: GeneralCustomerCatalog, overloadRatio: number, hours: number): OverloadStageId { return catalog.overloadStages.reduce<OverloadStageId>((current, stage) => overloadRatio >= stage.minimumOverloadRatio && hours >= stage.minimumConsecutiveGameHours ? stage.id : current, 'normal'); }
function isSameDate(left: GameDate, right: GameDate): boolean { return left.year === right.year && left.month === right.month && left.day === right.day; }
