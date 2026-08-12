import { createCostCatalog } from '../domain/CostCatalog';
import { createGeneralCustomerCatalog } from '../domain/CustomerOperations';
import { createFacilityCatalog, type FacilityCatalog, type InventoryItemDefinition } from '../domain/Facilities';
import { createModelBlockCatalog } from '../domain/ModelGraph';
import { createPromotionCampaignCatalog } from '../domain/PromotionCampaign';
import { createCompanyContractCatalog } from '../domain/CompanyContracts';
import { createLoanCatalog } from '../domain/Economy';
import { createResearchCatalog } from '../domain/Research';
import { createWorkforceCatalog } from '../domain/Workforce';
import { createServerCatalog, type ServerCatalog } from '../domain/ServerOperations';
import { createGameContent } from './GameContent';

/** Approved early-playtest values. Later chapters consume the other costs. */
export const INITIAL_STARTING_CASH = 1500;

/** Placeholder customer balance. Tune these values without changing customer rules. */
export const INITIAL_GENERAL_CUSTOMER_CATALOG = createGeneralCustomerCatalog({
  basePromotion: 1,
  wordOfMouthPromotionPerCustomer: 0.02,
  acquisitionPerPromotionPerDay: 12,
  qualityRetentionPerPointPerDay: 0.005,
  trustRetentionPerPointPerDay: 0.0001,
  hallucinationChurnPerPointPerDay: 0.002,
  generationSpeedRetentionPerPointPerDay: 0.002,
  contextWindowRetentionPerPointPerDay: 0.001,
  baseDailyChurnRate: 0.02,
  requestsPerCustomerPerDay: 1,
  minimumModelServerLoad: 1,
  fixedRevenuePerProcessedRequest: 3,
  capacityLimitedGrowthMultiplier: 0.5,
  initialTrust: 50,
  stableTrustPerGameHour: 0.02,
  overloadRecoveryPerGameHour: 1,
  overloadStages: [
    { id: 'response-delay', minimumOverloadRatio: 0.1, minimumConsecutiveGameHours: 24, customerChurnRatePerDay: 0.03, trustChangePerGameHour: -0.1 },
    { id: 'outage', minimumOverloadRatio: 0.5, minimumConsecutiveGameHours: 72, customerChurnRatePerDay: 0.12, trustChangePerGameHour: -0.3 },
  ],
});

export const INITIAL_COST_CATALOG = createCostCatalog([
  { contentId: 'research/tutorial-basic', amount: 100 },
  { contentId: 'research/general-first', amount: 600 },
  { contentId: 'researcher/hire', amount: 150 },
  { contentId: 'furniture/research-seat', amount: 300 },
  { contentId: 'furniture/sofa', amount: 200 },
  { contentId: 'furniture/coffee-machine', amount: 250 },
  { contentId: 'facility/starter-office', amount: 2_000 },
  { contentId: 'facility/expansion-office', amount: 5_000 },
  { contentId: 'equipment/basic-rack', amount: 400 },
  { contentId: 'equipment/basic-server', amount: 800 },
  { contentId: 'equipment/compact-rack', amount: 300 },
  { contentId: 'equipment/expansion-rack', amount: 900 },
  { contentId: 'equipment/efficient-server', amount: 600 },
  { contentId: 'equipment/compute-server', amount: 1_800 },
  { contentId: 'campaign/local-launch', amount: 300 },
  { contentId: 'campaign/growth-sprint', amount: 800 },
  { contentId: 'campaign/market-push', amount: 1_800 },
]);

/** Placeholder campaign templates. Add, remove, or rebalance entries without changing campaign rules. */
export const INITIAL_PROMOTION_CAMPAIGN_CATALOG = createPromotionCampaignCatalog([
  { id: 'local-launch', label: '지역 출시 홍보', costContentId: 'campaign/local-launch', durationGameHours: 72, promotionBonus: 2 },
  { id: 'growth-sprint', label: '성장 집중 홍보', costContentId: 'campaign/growth-sprint', durationGameHours: 120, promotionBonus: 5 },
  { id: 'market-push', label: '시장 확장 홍보', costContentId: 'campaign/market-push', durationGameHours: 168, promotionBonus: 10 },
], INITIAL_COST_CATALOG);

/** Placeholder company-contract board. Add, remove, or rebalance candidates without changing contract rules. */
export const INITIAL_COMPANY_CONTRACT_CATALOG = createCompanyContractCatalog({
  candidateCount: 3,
  refreshIntervalGameHours: 168,
  contracts: [
    { id: 'server-pilot', label: '서버 파일럿 운영', durationGameHours: 72, resource: { kind: 'server-capacity', amount: 5 }, minimumModel: { quality: 2, maximumHallucinationRate: 0, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 50, successCashReward: 1_000, successTrustBonus: 10, failureTrustPenalty: 10 },
    { id: 'research-partner', label: '연구 협력 프로젝트', durationGameHours: 96, resource: { kind: 'research-power', amount: 1 }, minimumModel: { quality: 2, maximumHallucinationRate: 0, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 55, successCashReward: 1_500, successTrustBonus: 12, failureTrustPenalty: 12 },
    { id: 'server-scale', label: '대규모 추론 운영', durationGameHours: 120, resource: { kind: 'server-capacity', amount: 10 }, minimumModel: { quality: 2, maximumHallucinationRate: -1, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 60, successCashReward: 2_400, successTrustBonus: 15, failureTrustPenalty: 15 },
    { id: 'research-accelerator', label: '고도화 연구 협업', durationGameHours: 144, resource: { kind: 'research-power', amount: 2 }, minimumModel: { quality: 2, maximumHallucinationRate: -1, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 65, successCashReward: 3_500, successTrustBonus: 18, failureTrustPenalty: 18 },
  ],
});

/** Placeholder loan templates. Amount, interest, and term stay fully data-driven for balancing. */
export const INITIAL_LOAN_CATALOG = createLoanCatalog([
  { id: 'small', label: '소액 대출', principal: 2_000, monthlyInterestRate: 0.05, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'medium', label: '중액 대출', principal: 8_000, monthlyInterestRate: 0.07, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: '대액 대출', principal: 20_000, monthlyInterestRate: 0.1, termMonths: 12, minimumRepaymentMonths: 3 },
]);

/** Adjust these placeholder values during balancing without changing workforce rules. */
export const INITIAL_WORKFORCE_CATALOG = createWorkforceCatalog({
  founderResearchPower: 1,
  candidateCount: 3,
  rerollCooldownGameHours: 24,
  ranks: [
    { rank: 1, researchPower: 1, monthlySalary: { min: 320, max: 320 }, hiringCostContentId: 'researcher/hire' },
    { rank: 2, researchPower: 2, monthlySalary: { min: 400, max: 480 }, hiringCostContentId: 'researcher/hire' },
    { rank: 3, researchPower: 3, monthlySalary: { min: 550, max: 650 }, hiringCostContentId: 'researcher/hire' },
    { rank: 4, researchPower: 4, monthlySalary: { min: 750, max: 850 }, hiringCostContentId: 'researcher/hire' },
    { rank: 5, researchPower: 5, monthlySalary: { min: 1_000, max: 1_200 }, hiringCostContentId: 'researcher/hire' },
  ],
}, INITIAL_COST_CATALOG);

/**
 * Adjust or extend these placeholder blocks as content data. The graph rules
 * only interpret each block's compatible slots and public direct stats.
 */
export const INITIAL_MODEL_BLOCK_CATALOG = createModelBlockCatalog({
  slots: [
    { id: 'input-representation', kind: 'main', label: '입력 표현' },
    { id: 'core-architecture', kind: 'main', label: '핵심 아키텍처' },
    { id: 'output-generation', kind: 'main', label: '출력 생성' },
    { id: 'input-auxiliary', kind: 'auxiliary', mainSlotId: 'input-representation', label: '입력 보조' },
    { id: 'core-auxiliary', kind: 'auxiliary', mainSlotId: 'core-architecture', label: '핵심 보조' },
    { id: 'output-auxiliary', kind: 'auxiliary', mainSlotId: 'output-generation', label: '출력 보조' },
  ],
  blocks: [
    { id: 'starter-input', contentId: 'model-block/starter-input', label: '시작 입력 표현', visualKey: 'block-starter-input', kind: 'main', compatibleSlotIds: ['input-representation'], sockets: [{ id: 'cache-1', label: '입력 소켓 1', compatibleEnhancementBlockIds: ['placeholder-cache-enhancement'] }, { id: 'cache-2', label: '입력 소켓 2', compatibleEnhancementBlockIds: ['placeholder-cache-enhancement'] }], stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1, serverLoad: 0 } },
    { id: 'starter-core', contentId: 'model-block/starter-core', label: '시작 핵심 아키텍처', visualKey: 'block-starter-core', kind: 'main', compatibleSlotIds: ['core-architecture'], sockets: [{ id: 'efficiency-1', label: '핵심 소켓 1', compatibleEnhancementBlockIds: ['placeholder-efficiency-enhancement'] }, { id: 'efficiency-2', label: '핵심 소켓 2', compatibleEnhancementBlockIds: ['placeholder-efficiency-enhancement'] }], enhancementStatsById: { 'core-v2': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 0 } }, stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0, serverLoad: 1 } },
    { id: 'starter-output', contentId: 'model-block/starter-output', label: '시작 출력 생성', visualKey: 'block-starter-output', kind: 'main', compatibleSlotIds: ['output-generation'], sockets: [{ id: 'output-1', label: '출력 소켓 1', compatibleEnhancementBlockIds: ['placeholder-efficiency-enhancement'] }, { id: 'output-2', label: '출력 소켓 2', compatibleEnhancementBlockIds: ['placeholder-efficiency-enhancement'] }], stats: { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0, serverLoad: 0 } },
    { id: 'placeholder-context-module', contentId: 'model-block/placeholder-context-module', label: '문맥 보조 모듈', visualKey: 'block-placeholder-context', kind: 'auxiliary', compatibleSlotIds: ['input-auxiliary', 'core-auxiliary'], compatibleParentBlockIds: ['starter-input', 'starter-core'], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 2, serverLoad: 1 } },
    { id: 'placeholder-safety-module', contentId: 'model-block/placeholder-safety-module', label: '안정성 보조 모듈', visualKey: 'block-placeholder-safety', kind: 'auxiliary', compatibleSlotIds: ['output-auxiliary'], stats: { quality: 0, hallucinationRate: -2, generationSpeed: -1, contextWindow: 0, serverLoad: 0 } },
    { id: 'placeholder-cache-enhancement', contentId: 'model-block/placeholder-cache-enhancement', label: '입력 캐시 강화', visualKey: 'block-placeholder-cache', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0, serverLoad: -0.5 } },
    { id: 'placeholder-efficiency-enhancement', contentId: 'model-block/placeholder-efficiency-enhancement', label: '핵심 효율 강화', visualKey: 'block-placeholder-efficiency', kind: 'socket-enhancement', compatibleSlotIds: [], stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1, serverLoad: -0.5 } },
  ],
});

/**
 * Research is content data: new nodes can declare prerequisites, cost, work,
 * and rewards here without changing the research rules. Block rewards start in
 * chapter 8, once the block identifiers are defined.
 */
export const INITIAL_RESEARCH_CATALOG = createResearchCatalog([
  {
    id: 'tutorial-basic',
    costContentId: 'research/tutorial-basic',
    requiredResearchPoints: 120,
    prerequisiteIds: [],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/starter-input' },
      { type: 'unlock-content', contentId: 'model-block/starter-core' },
      { type: 'unlock-content', contentId: 'model-block/starter-output' },
    ],
  },
], INITIAL_COST_CATALOG);

/** Placeholder furniture content; footprint, price, range, and bonuses are data, not rules. */
export const INITIAL_WORKFORCE_FURNITURE: readonly InventoryItemDefinition[] = [
  { id: 'research-seat', label: '연구 좌석', kind: 'furniture', visualKey: 'research-seat', render: { color: 0x527b9a, height: 14 }, purchaseCostContentId: 'furniture/research-seat', resaleValue: 150, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-seat' } },
  { id: 'sofa', label: '소파', kind: 'furniture', visualKey: 'sofa', render: { color: 0x6e945d, height: 20 }, purchaseCostContentId: 'furniture/sofa', resaleValue: 100, footprint: { width: 2, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 1, researchPowerBonus: 1 } },
  { id: 'coffee-machine', label: '커피 머신', kind: 'furniture', visualKey: 'coffee-machine', render: { color: 0x8d6f42, height: 20 }, purchaseCostContentId: 'furniture/coffee-machine', resaleValue: 125, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 2, researchPowerBonus: 1 } },
];

/**
 * Placeholder facility and equipment templates for the playable management
 * screen. Floor layout, costs, rent, footprints and visual keys all remain
 * content data so balancing and new offices do not require rule changes.
 */
export const INITIAL_FACILITY_CATALOG: FacilityCatalog = createFacilityCatalog({
  facilities: [
    { id: 'home', label: '가정 사무실', visualKey: 'home', releasable: false, monthlyRent: 0, floorTiles: rectangularTiles(7, 7) },
    { id: 'starter-office', label: '스타터 사무실', visualKey: 'starter-office', releasable: true, monthlyRent: 250, contractCostContentId: 'facility/starter-office', floorTiles: rectangularTiles(10, 8) },
    { id: 'expansion-office', label: '확장 사무실', visualKey: 'expansion-office', releasable: true, monthlyRent: 650, contractCostContentId: 'facility/expansion-office', floorTiles: rectangularTiles(12, 10) },
  ],
  inventoryItems: [
    ...INITIAL_WORKFORCE_FURNITURE,
    { id: 'compact-rack', label: '컴팩트 랙', kind: 'server-rack', visualKey: 'compact-rack', render: { color: 0x6f7f8f, height: 30 }, purchaseCostContentId: 'equipment/compact-rack', resaleValue: 150, footprint: { width: 1, height: 1 } },
    { id: 'basic-rack', label: '기본 랙', kind: 'server-rack', visualKey: 'basic-rack', render: { color: 0x8d6f42, height: 30 }, purchaseCostContentId: 'equipment/basic-rack', resaleValue: 200, footprint: { width: 2, height: 1 } },
    { id: 'expansion-rack', label: '확장 랙', kind: 'server-rack', visualKey: 'expansion-rack', render: { color: 0x5a6878, height: 30 }, purchaseCostContentId: 'equipment/expansion-rack', resaleValue: 450, footprint: { width: 2, height: 2 } },
    { id: 'efficient-server', label: '고효율 서버', kind: 'server', visualKey: 'efficient-server', purchaseCostContentId: 'equipment/efficient-server', resaleValue: 300 },
    { id: 'basic-server', label: '기본 서버', kind: 'server', visualKey: 'basic-server', purchaseCostContentId: 'equipment/basic-server', resaleValue: 400 },
    { id: 'compute-server', label: '컴퓨트 서버', kind: 'server', visualKey: 'compute-server', purchaseCostContentId: 'equipment/compute-server', resaleValue: 900 },
  ],
}, INITIAL_COST_CATALOG);

/** Placeholder server templates. Capacity, U demand, and power cost are data. */
export const INITIAL_SERVER_CATALOG: ServerCatalog = createServerCatalog({
  personalPcCapacityPerDay: 15,
  racks: [
    { definitionId: 'compact-rack', totalU: 6 },
    { definitionId: 'basic-rack', totalU: 12 },
    { definitionId: 'expansion-rack', totalU: 24 },
  ],
  servers: [
    { definitionId: 'efficient-server', requiredU: 2, capacityPerDay: 20, monthlyElectricity: 30 },
    { definitionId: 'basic-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 },
    { definitionId: 'compute-server', requiredU: 8, capacityPerDay: 80, monthlyElectricity: 180 },
  ],
}, INITIAL_FACILITY_CATALOG);

export const INITIAL_GAME_SETUP = {
  startingCash: INITIAL_STARTING_CASH,
  startingFacilityDefinitionId: 'home',
  founder: { id: 'founder', role: 'founder' },
  startingEquipment: [{ id: 'personal-pc', type: 'personal-pc', facilityId: 'home', sellable: false }],
} as const;

/** Single validated entry point consumed when a new game is assembled. */
export const INITIAL_GAME_CONTENT = createGameContent({
  setup: INITIAL_GAME_SETUP,
  costCatalog: INITIAL_COST_CATALOG,
  customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
  promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
  loanCatalog: INITIAL_LOAN_CATALOG,
  workforceCatalog: INITIAL_WORKFORCE_CATALOG,
  modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
  researchCatalog: INITIAL_RESEARCH_CATALOG,
  facilityCatalog: INITIAL_FACILITY_CATALOG,
  serverCatalog: INITIAL_SERVER_CATALOG,
});

function rectangularTiles(width: number, height: number) {
  return Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width),
  }));
}
