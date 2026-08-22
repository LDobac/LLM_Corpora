import { createCostCatalog } from '../domain/CostCatalog';
import { createGeneralCustomerCatalog } from '../domain/CustomerOperations';
import { createFacilityCatalog, type FacilityCatalog, type InventoryItemDefinition } from '../domain/Facilities';
import { createModelBlockCatalog } from '../domain/ModelGraph';
import { createPromotionCampaignCatalog, PROMOTION_CAMPAIGN_DURATION_GAME_HOURS } from '../domain/PromotionCampaign';
import { createCompanyContractCatalog } from '../domain/CompanyContracts';
import { createLoanCatalog } from '../domain/Economy';
import { createResearchCatalog, type ResearchDefinition } from '../domain/Research';
import { createWorkforceCatalog } from '../domain/Workforce';
import { createServerCatalog, type ServerCatalog } from '../domain/ServerOperations';
import { createGameContent } from './GameContent';
import { createTutorialDefinition } from '../domain/Tutorial';
import { createDemandEventCatalog } from '../domain/DemandEvents';
import { createModelOperationsCatalog } from '../domain/ModelOperations';

/** Approved early-playtest values. Later chapters consume the other costs. */
export const INITIAL_STARTING_CASH = 1500;

/** General-customer balance baseline for the full first-play progression. */
export const INITIAL_GENERAL_CUSTOMER_CATALOG = createGeneralCustomerCatalog({
  basePromotion: 1,
  wordOfMouthPromotionPerCustomer: 0.002,
  acquisitionPerPromotionPerDay: 12,
  trustRetentionPerPointPerDay: 0.0004,
  hallucinationChurnPerPointPerDay: 0.01,
  contextWindowRetentionPerPointPerDay: 0.002,
  baseDailyChurnRate: 0.12,
  requestsPerCustomerPerDay: 1,
  capacityLimitedGrowthMultiplier: 0.35,
  initialTrust: 50,
  stableTrustPerGameHour: 0.01,
  overloadRecoveryPerGameHour: 2,
  overloadStages: [
    { id: 'response-delay', minimumOverloadRatio: 0.15, minimumConsecutiveGameHours: 24, customerChurnRatePerDay: 0.02, trustChangePerGameHour: -0.02 },
    { id: 'outage', minimumOverloadRatio: 0.75, minimumConsecutiveGameHours: 72, customerChurnRatePerDay: 0.08, trustChangePerGameHour: -0.08 },
  ],
});

export const INITIAL_COST_CATALOG = createCostCatalog([
  { contentId: 'research/tutorial-basic', amount: 100 },
  { contentId: 'research/general-first', amount: 600 },
  { contentId: 'research/serving-foundations', amount: 700 },
  { contentId: 'research/evaluation-foundations', amount: 800 },
  { contentId: 'research/scaling-foundations', amount: 900 },
  { contentId: 'research/compact-inference', amount: 1_100 },
  { contentId: 'research/quantized-serving', amount: 1_800 },
  { contentId: 'research/response-cache', amount: 2_600 },
  { contentId: 'research/batched-inference', amount: 6_000 },
  { contentId: 'research/speculative-decoding', amount: 8_000 },
  { contentId: 'research/distributed-serving', amount: 4_200 },
  { contentId: 'research/elastic-inference', amount: 12_000 },
  { contentId: 'research/systematic-evaluation', amount: 2_000 },
  { contentId: 'research/curated-training-data', amount: 1_300 },
  { contentId: 'research/instruction-tuning', amount: 2_900 },
  { contentId: 'research/retrieval-grounding', amount: 6_500 },
  { contentId: 'research/human-feedback-alignment', amount: 4_800 },
  { contentId: 'research/constitutional-alignment', amount: 8_500 },
  { contentId: 'research/trustworthy-service', amount: 13_000 },
  { contentId: 'research/transformer-scaling', amount: 1_500 },
  { contentId: 'research/long-context', amount: 2_200 },
  { contentId: 'research/dense-scaling', amount: 3_300 },
  { contentId: 'research/mixture-of-experts', amount: 5_500 },
  { contentId: 'research/multimodal-reasoning', amount: 7_000 },
  { contentId: 'research/autonomous-reasoning', amount: 9_000 },
  { contentId: 'research/frontier-intelligence', amount: 15_000 },
  { contentId: 'research/efficient-retrieval', amount: 9_500 },
  { contentId: 'research/verified-inference', amount: 16_000 },
  { contentId: 'research/sparse-alignment', amount: 20_000 },
  { contentId: 'research/scalable-context', amount: 7_500 },
  { contentId: 'research/aligned-agents', amount: 22_000 },
  { contentId: 'research/production-mastery', amount: 25_000 },
  { contentId: 'research/alignment-mastery', amount: 27_000 },
  { contentId: 'research/intelligence-mastery', amount: 32_000 },
  { contentId: 'research/singularity', amount: 60_000 },
  { contentId: 'researcher/hire', amount: 150 },
  { contentId: 'researcher/hire-rank-2', amount: 350 },
  { contentId: 'researcher/hire-rank-3', amount: 700 },
  { contentId: 'researcher/hire-rank-4', amount: 1_300 },
  { contentId: 'researcher/hire-rank-5', amount: 2_200 },
  { contentId: 'furniture/research-seat', amount: 300 },
  { contentId: 'furniture/sofa', amount: 700 },
  { contentId: 'furniture/coffee-machine', amount: 500 },
  { contentId: 'facility/starter-office', amount: 2_000 },
  { contentId: 'facility/expansion-office', amount: 7_000 },
  { contentId: 'facility/data-center', amount: 20_000 },
  { contentId: 'facility/ocean-facility', amount: 60_000 },
  { contentId: 'facility/space-facility', amount: 150_000 },
  { contentId: 'equipment/basic-rack', amount: 400 },
  { contentId: 'equipment/basic-server', amount: 900 },
  { contentId: 'equipment/compact-rack', amount: 450 },
  { contentId: 'equipment/expansion-rack', amount: 3_000 },
  { contentId: 'equipment/high-density-rack', amount: 8_000 },
  { contentId: 'equipment/efficient-server', amount: 850 },
  { contentId: 'equipment/compute-server', amount: 1_800 },
  { contentId: 'equipment/efficient-server-v2', amount: 2_000 },
  { contentId: 'equipment/efficient-server-v3', amount: 6_500 },
  { contentId: 'equipment/balanced-server-v2', amount: 2_800 },
  { contentId: 'equipment/balanced-server-v3', amount: 9_000 },
  { contentId: 'equipment/compute-server-v2', amount: 6_000 },
  { contentId: 'equipment/compute-server-v3', amount: 20_000 },
  { contentId: 'campaign/local-launch', amount: 170 },
  { contentId: 'campaign/growth-sprint', amount: 600 },
  { contentId: 'campaign/creator-partnership', amount: 2_000 },
  { contentId: 'campaign/market-push', amount: 4_700 },
  { contentId: 'campaign/national-campaign', amount: 9_200 },
  { contentId: 'campaign/global-launch', amount: 16_000 },
  { contentId: 'campaign/singularity-preview', amount: 29_000 },
]);

/** Campaign tiers convert spare server capacity into faster customer growth. */
export const INITIAL_PROMOTION_CAMPAIGN_CATALOG = createPromotionCampaignCatalog([
  { id: 'local-launch', label: '지역 커뮤니티 공개', costContentId: 'campaign/local-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 0.5 },
  { id: 'growth-sprint', label: '초기 사용자 모집', costContentId: 'campaign/growth-sprint', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 1 },
  { id: 'creator-partnership', label: '크리에이터 체험단', costContentId: 'campaign/creator-partnership', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 1.5 },
  { id: 'market-push', label: '산업 박람회 시연', costContentId: 'campaign/market-push', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 2 },
  { id: 'national-campaign', label: '전국 브랜드 캠페인', costContentId: 'campaign/national-campaign', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 2.5 },
  { id: 'global-launch', label: '글로벌 서비스 런칭', costContentId: 'campaign/global-launch', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 3 },
  { id: 'singularity-preview', label: '특이점 기술 프리뷰', costContentId: 'campaign/singularity-preview', durationGameHours: PROMOTION_CAMPAIGN_DURATION_GAME_HOURS, promotionBonus: 4 },
], INITIAL_COST_CATALOG);

/** Contracts exchange reserved operating capacity for a risk-adjusted lump-sum reward. */
export const INITIAL_COMPANY_CONTRACT_CATALOG = createCompanyContractCatalog({
  candidateCount: 3,
  refreshIntervalGameHours: 168,
  contracts: [
    { id: 'local-api-pilot', label: '지역 상점 API 파일럿', durationGameHours: 96, resource: { kind: 'server-capacity', amount: 10 }, minimumModel: { quality: 2, maximumHallucinationRate: -1, generationSpeed: 1, contextWindow: 1 }, minimumTrust: 50, successCashReward: 170, successTrustBonus: 3, failureTrustPenalty: 5 },
    { id: 'data-labeling-review', label: '공개 데이터 검수 협력', durationGameHours: 72, resource: { kind: 'research-power', amount: 1 }, minimumModel: { quality: 2, maximumHallucinationRate: 0, generationSpeed: 0, contextWindow: 1 }, minimumTrust: 50, successCashReward: 400, successTrustBonus: 4, failureTrustPenalty: 5 },
    { id: 'education-lab-trial', label: '교육 연구실 시범 운영', durationGameHours: 120, resource: { kind: 'server-capacity', amount: 15 }, minimumModel: { quality: 3, maximumHallucinationRate: -2, generationSpeed: 0, contextWindow: 1 }, minimumTrust: 52, successCashReward: 340, successTrustBonus: 4, failureTrustPenalty: 6 },
    { id: 'campus-safety-study', label: '캠퍼스 안전성 공동 연구', durationGameHours: 120, resource: { kind: 'research-power', amount: 1 }, minimumModel: { quality: 4, maximumHallucinationRate: -3, generationSpeed: 0, contextWindow: 1 }, minimumTrust: 55, successCashReward: 750, successTrustBonus: 5, failureTrustPenalty: 7 },
    { id: 'retail-chat-launch', label: '유통 상담 챗봇 런칭', durationGameHours: 144, resource: { kind: 'server-capacity', amount: 65 }, minimumModel: { quality: 3, maximumHallucinationRate: 2, generationSpeed: 8, contextWindow: 0 }, minimumTrust: 58, successCashReward: 1_600, successTrustBonus: 7, failureTrustPenalty: 10 },
    { id: 'workflow-adaptation-study', label: '업무 적응형 모델 연구', durationGameHours: 144, resource: { kind: 'research-power', amount: 2 }, minimumModel: { quality: 5, maximumHallucinationRate: -2, generationSpeed: 0, contextWindow: 2 }, minimumTrust: 60, successCashReward: 2_700, successTrustBonus: 8, failureTrustPenalty: 11 },
    { id: 'document-search-service', label: '기업 문서 검색 서비스', durationGameHours: 192, resource: { kind: 'server-capacity', amount: 90 }, minimumModel: { quality: 7, maximumHallucinationRate: -4, generationSpeed: -2, contextWindow: 4 }, minimumTrust: 62, successCashReward: 1_600, successTrustBonus: 9, failureTrustPenalty: 12 },
    { id: 'retrieval-evaluation-partner', label: '검색 증강 평가 파트너십', durationGameHours: 192, resource: { kind: 'research-power', amount: 3 }, minimumModel: { quality: 8, maximumHallucinationRate: -6, generationSpeed: -4, contextWindow: 4 }, minimumTrust: 65, successCashReward: 5_700, successTrustBonus: 10, failureTrustPenalty: 14 },
    { id: 'festival-traffic-window', label: '대형 행사 트래픽 운영', durationGameHours: 192, resource: { kind: 'server-capacity', amount: 330 }, minimumModel: { quality: 3, maximumHallucinationRate: 2, generationSpeed: 8, contextWindow: 0 }, minimumTrust: 68, successCashReward: 12_500, successTrustBonus: 12, failureTrustPenalty: 18 },
    { id: 'alignment-red-team', label: '정렬 모델 레드팀 검증', durationGameHours: 192, resource: { kind: 'research-power', amount: 6 }, minimumModel: { quality: 10, maximumHallucinationRate: -7, generationSpeed: -4, contextWindow: 4 }, minimumTrust: 72, successCashReward: 18_000, successTrustBonus: 14, failureTrustPenalty: 20 },
    { id: 'regulated-inference-hosting', label: '규제 산업 추론 호스팅', durationGameHours: 240, resource: { kind: 'server-capacity', amount: 360 }, minimumModel: { quality: 10, maximumHallucinationRate: -8, generationSpeed: -4, contextWindow: 4 }, minimumTrust: 74, successCashReward: 9_000, successTrustBonus: 14, failureTrustPenalty: 22 },
    { id: 'sparse-systems-study', label: '희소 시스템 확장 연구', durationGameHours: 240, resource: { kind: 'research-power', amount: 7 }, minimumModel: { quality: 16, maximumHallucinationRate: 3, generationSpeed: -2, contextWindow: 12 }, minimumTrust: 72, successCashReward: 28_000, successTrustBonus: 15, failureTrustPenalty: 22 },
    { id: 'frontier-benchmark-hosting', label: '프런티어 벤치마크 호스팅', durationGameHours: 288, resource: { kind: 'server-capacity', amount: 440 }, minimumModel: { quality: 18, maximumHallucinationRate: 3, generationSpeed: -2, contextWindow: 14 }, minimumTrust: 76, successCashReward: 5_900, successTrustBonus: 16, failureTrustPenalty: 24 },
    { id: 'autonomous-agent-audit', label: '자율 에이전트 안전 감사', durationGameHours: 288, resource: { kind: 'research-power', amount: 7 }, minimumModel: { quality: 18, maximumHallucinationRate: 0, generationSpeed: -4, contextWindow: 14 }, minimumTrust: 78, successCashReward: 34_000, successTrustBonus: 17, failureTrustPenalty: 25 },
    { id: 'global-assistant-capacity', label: '글로벌 비서 서비스 증설', durationGameHours: 288, resource: { kind: 'server-capacity', amount: 900 }, minimumModel: { quality: 12, maximumHallucinationRate: -8, generationSpeed: -4, contextWindow: 6 }, minimumTrust: 82, successCashReward: 16_000, successTrustBonus: 18, failureTrustPenalty: 26 },
    { id: 'frontier-alignment-consortium', label: '프런티어 정렬 컨소시엄', durationGameHours: 288, resource: { kind: 'research-power', amount: 10 }, minimumModel: { quality: 18, maximumHallucinationRate: -8, generationSpeed: -4, contextWindow: 8 }, minimumTrust: 85, successCashReward: 55_000, successTrustBonus: 20, failureTrustPenalty: 28 },
    { id: 'singularity-compute-reservation', label: '특이점 연산 사전 예약', durationGameHours: 336, resource: { kind: 'server-capacity', amount: 1_400 }, minimumModel: { quality: 20, maximumHallucinationRate: 3, generationSpeed: -2, contextWindow: 16 }, minimumTrust: 88, successCashReward: 17_500, successTrustBonus: 22, failureTrustPenalty: 30 },
    { id: 'singularity-theory-consortium', label: '특이점 이론 공동 연구', durationGameHours: 336, resource: { kind: 'research-power', amount: 12 }, minimumModel: { quality: 20, maximumHallucinationRate: -5, generationSpeed: -4, contextWindow: 14 }, minimumTrust: 90, successCashReward: 80_000, successTrustBonus: 24, failureTrustPenalty: 32 },
  ],
});

/** Loan tiers for emergency, growth, and aggressive late-facility expansion. */
export const INITIAL_LOAN_CATALOG = createLoanCatalog([
  { id: 'small', label: '소액 대출', principal: 3_000, monthlyInterestRate: 0.02, termMonths: 6, minimumRepaymentMonths: 1 },
  { id: 'medium', label: '중액 대출', principal: 15_000, monthlyInterestRate: 0.03, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: '대액 대출', principal: 60_000, monthlyInterestRate: 0.04, termMonths: 12, minimumRepaymentMonths: 6 },
]);

/** Workforce grades trade salary efficiency for seat efficiency. */
export const INITIAL_WORKFORCE_CATALOG = createWorkforceCatalog({
  founderResearchPower: 1,
  founderIdentity: { displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' },
  researcherIdentities: [
    { displayName: '서윤아', gender: 'female' },
    { displayName: '한지민', gender: 'female' },
    { displayName: '오민서', gender: 'female' },
    { displayName: '김태오', gender: 'male' },
    { displayName: '박준호', gender: 'male' },
    { displayName: '이도윤', gender: 'male' },
    { displayName: '최현우', gender: 'male' },
    { displayName: '강민재', gender: 'male' },
    { displayName: '임시온', gender: 'male' },
    { displayName: '배지훈', gender: 'male' },
  ],
  researcherAppearanceProfiles: [
    { id: 'researcher-seo-yuna', gender: 'female' },
    { id: 'researcher-han-jimin', gender: 'female' },
    { id: 'researcher-oh-minseo', gender: 'female' },
    { id: 'researcher-kim-taeo', gender: 'male' },
    { id: 'researcher-park-junho', gender: 'male' },
    { id: 'researcher-lee-doyun', gender: 'male' },
    { id: 'researcher-choi-hyunwoo', gender: 'male' },
    { id: 'researcher-kang-minjae', gender: 'male' },
    { id: 'researcher-lim-sion', gender: 'male' },
    { id: 'researcher-bae-jihun', gender: 'male' },
  ],
  candidateCount: 3,
  rerollCooldownGameHours: 24,
  ranks: [
    { rank: 1, researchPower: 1, monthlySalary: { min: 300, max: 340 }, hiringCostContentId: 'researcher/hire' },
    { rank: 2, researchPower: 2, monthlySalary: { min: 660, max: 740 }, hiringCostContentId: 'researcher/hire-rank-2' },
    { rank: 3, researchPower: 3, monthlySalary: { min: 1_080, max: 1_200 }, hiringCostContentId: 'researcher/hire-rank-3' },
    { rank: 4, researchPower: 4, monthlySalary: { min: 1_600, max: 1_760 }, hiringCostContentId: 'researcher/hire-rank-4' },
    { rank: 5, researchPower: 5, monthlySalary: { min: 2_300, max: 2_500 }, hiringCostContentId: 'researcher/hire-rank-5' },
  ],
}, INITIAL_COST_CATALOG);

/**
 * Adjust or extend these blocks as content data. The graph rules
 * only interpret each block's compatible slots and public direct stats.
 */
export const INITIAL_MODEL_BLOCK_CATALOG = createModelBlockCatalog({
  slots: [
    { id: 'input-representation', kind: 'main', label: '입력 표현' },
    { id: 'core-architecture', kind: 'main', label: '핵심 아키텍처' },
    { id: 'output-generation', kind: 'main', label: '출력 생성' },
  ],
  blocks: [
    {
      id: 'starter-input', contentId: 'model-block/starter-input', label: '기초 토큰 표현', visualKey: 'block-starter-input', kind: 'main', compatibleSlotIds: ['input-representation'],
      sockets: [
        { id: 'input-efficiency', label: '입력 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization', 'retrieval-cache'] },
        { id: 'input-context', label: '입력 문맥', compatibleEnhancementBlockIds: ['context-extension', 'dense-scaling', 'frontier-scaling'] },
      ],
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
    },
    {
      id: 'starter-core', contentId: 'model-block/starter-core', label: '기초 순환형 코어', visualKey: 'block-starter-core', kind: 'main', compatibleSlotIds: ['core-architecture'],
      sockets: [
        { id: 'core-efficiency', label: '코어 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization', 'verified-batching'] },
        { id: 'core-capability', label: '코어 역량', compatibleEnhancementBlockIds: ['instruction-tuning', 'dense-scaling', 'speculative-decoding'] },
      ],
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
    },
    {
      id: 'starter-output', contentId: 'model-block/starter-output', label: '기초 자동회귀 출력', visualKey: 'block-starter-output', kind: 'main', compatibleSlotIds: ['output-generation'],
      sockets: [
        { id: 'output-speed', label: '출력 속도', compatibleEnhancementBlockIds: ['speculative-decoding', 'kv-cache', 'elastic-serving'] },
        { id: 'output-safety', label: '출력 안정성', compatibleEnhancementBlockIds: ['instruction-tuning', 'constitutional-guardrails', 'verified-batching'] },
      ],
      stats: { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 },
    },
    {
      id: 'kv-cache', contentId: 'model-block/kv-cache', label: 'KV 캐시', visualKey: 'block-kv-cache', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1 },
    },
    {
      id: 'safety-evaluator', contentId: 'model-block/safety-evaluator', label: '안전성 평가기', visualKey: 'block-safety-evaluator', kind: 'auxiliary', compatibleSlotIds: ['core-architecture', 'output-generation'],
      compatibleParentBlockIds: ['starter-core', 'compact-transformer', 'aligned-transformer', 'transformer-core', 'sparse-moe', 'starter-output', 'fast-decoder', 'verified-decoder', 'reasoning-decoder'],
      stats: { quality: 1, hallucinationRate: -2, generationSpeed: -1, contextWindow: 0 },
    },
    {
      id: 'context-extension', contentId: 'model-block/context-extension', label: '문맥 확장', visualKey: 'block-context-extension', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: -1, contextWindow: 4 },
    },
    {
      id: 'compact-transformer', contentId: 'model-block/compact-transformer', label: '경량 Transformer', visualKey: 'block-compact-transformer', kind: 'main', compatibleSlotIds: ['core-architecture'],
      sockets: [
        { id: 'compact-efficiency', label: '경량 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization', 'elastic-serving'] },
        { id: 'compact-speed', label: '경량 속도', compatibleEnhancementBlockIds: ['speculative-decoding', 'verified-batching', 'retrieval-cache'] },
      ],
      enhancementStatsById: { 'production-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 2, contextWindow: 0 } },
      stats: { quality: 2, hallucinationRate: 1, generationSpeed: 3, contextWindow: -1 },
    },
    {
      id: 'int8-quantization', contentId: 'model-block/int8-quantization', label: 'INT8 양자화', visualKey: 'block-int8-quantization', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: -1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
    },
    {
      id: 'semantic-cache', contentId: 'model-block/semantic-cache', label: '의미 기반 캐시', visualKey: 'block-semantic-cache', kind: 'auxiliary', compatibleSlotIds: ['input-representation', 'core-architecture'],
      compatibleParentBlockIds: ['starter-input', 'curated-embedding', 'long-context-embedding', 'starter-core', 'compact-transformer', 'aligned-transformer', 'transformer-core', 'sparse-moe'],
      stats: { quality: 1, hallucinationRate: -1, generationSpeed: 2, contextWindow: 1 },
    },
    {
      id: 'dynamic-batching', contentId: 'model-block/dynamic-batching', label: '동적 배치 처리', visualKey: 'block-dynamic-batching', kind: 'auxiliary', compatibleSlotIds: ['core-architecture', 'output-generation'],
      compatibleParentBlockIds: ['starter-core', 'compact-transformer', 'aligned-transformer', 'transformer-core', 'sparse-moe', 'starter-output', 'fast-decoder', 'verified-decoder', 'reasoning-decoder'],
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: 3, contextWindow: 0 },
    },
    {
      id: 'speculative-decoding', contentId: 'model-block/speculative-decoding', label: '추측 디코딩', visualKey: 'block-speculative-decoding', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: 3, contextWindow: 0 },
    },
    {
      id: 'fast-decoder', contentId: 'model-block/fast-decoder', label: '고속 디코더', visualKey: 'block-fast-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      sockets: [
        { id: 'fast-path', label: '고속 경로', compatibleEnhancementBlockIds: ['speculative-decoding', 'kv-cache', 'elastic-serving'] },
        { id: 'fast-quality', label: '출력 보정', compatibleEnhancementBlockIds: ['verified-batching', 'retrieval-cache', 'constitutional-guardrails'] },
      ],
      enhancementStatsById: { 'production-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 2, contextWindow: 0 } },
      stats: { quality: 0, hallucinationRate: 1, generationSpeed: 6, contextWindow: 0 },
    },
    {
      id: 'elastic-serving', contentId: 'model-block/elastic-serving', label: '탄력적 서빙', visualKey: 'block-elastic-serving', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: 2, contextWindow: 0 },
    },
    {
      id: 'evaluation-harness', contentId: 'model-block/evaluation-harness', label: '평가 하네스', visualKey: 'block-evaluation-harness', kind: 'auxiliary', compatibleSlotIds: ['core-architecture', 'output-generation'],
      compatibleParentBlockIds: ['starter-core', 'compact-transformer', 'aligned-transformer', 'transformer-core', 'sparse-moe', 'starter-output', 'fast-decoder', 'verified-decoder', 'reasoning-decoder'],
      stats: { quality: 2, hallucinationRate: -2, generationSpeed: -1, contextWindow: 1 },
    },
    {
      id: 'curated-embedding', contentId: 'model-block/curated-embedding', label: '정제 데이터 임베딩', visualKey: 'block-curated-embedding', kind: 'main', compatibleSlotIds: ['input-representation'],
      sockets: [
        { id: 'curated-quality', label: '데이터 품질', compatibleEnhancementBlockIds: ['instruction-tuning', 'constitutional-guardrails', 'retrieval-cache'] },
        { id: 'curated-context', label: '정제 문맥', compatibleEnhancementBlockIds: ['context-extension', 'aligned-routing', 'frontier-scaling'] },
      ],
      stats: { quality: 3, hallucinationRate: -2, generationSpeed: -1, contextWindow: 2 },
    },
    {
      id: 'instruction-tuning', contentId: 'model-block/instruction-tuning', label: '지시 미세조정', visualKey: 'block-instruction-tuning', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 2, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
    },
    {
      id: 'retrieval-grounding', contentId: 'model-block/retrieval-grounding', label: '검색 기반 근거화', visualKey: 'block-retrieval-grounding', kind: 'auxiliary', compatibleSlotIds: ['input-representation', 'core-architecture'],
      compatibleParentBlockIds: ['starter-input', 'curated-embedding', 'long-context-embedding', 'starter-core', 'compact-transformer', 'aligned-transformer', 'transformer-core', 'sparse-moe'],
      stats: { quality: 3, hallucinationRate: -3, generationSpeed: -2, contextWindow: 3 },
    },
    {
      id: 'aligned-transformer', contentId: 'model-block/aligned-transformer', label: '정렬형 Transformer', visualKey: 'block-aligned-transformer', kind: 'main', compatibleSlotIds: ['core-architecture'],
      sockets: [
        { id: 'aligned-training', label: '정렬 학습', compatibleEnhancementBlockIds: ['instruction-tuning', 'constitutional-guardrails', 'aligned-routing'] },
        { id: 'aligned-service', label: '정렬 서비스', compatibleEnhancementBlockIds: ['retrieval-cache', 'verified-batching', 'kv-cache'] },
      ],
      enhancementStatsById: { 'alignment-mastery': { quality: 2, hallucinationRate: -1, generationSpeed: 0, contextWindow: 1 } },
      stats: { quality: 5, hallucinationRate: -3, generationSpeed: -1, contextWindow: 2 },
    },
    {
      id: 'constitutional-guardrails', contentId: 'model-block/constitutional-guardrails', label: '원칙 기반 가드레일', visualKey: 'block-constitutional-guardrails', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 1, hallucinationRate: -3, generationSpeed: -1, contextWindow: 0 },
    },
    {
      id: 'verified-decoder', contentId: 'model-block/verified-decoder', label: '검증형 디코더', visualKey: 'block-verified-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      sockets: [
        { id: 'verify-policy', label: '검증 정책', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'instruction-tuning', 'aligned-routing'] },
        { id: 'verify-runtime', label: '검증 실행', compatibleEnhancementBlockIds: ['verified-batching', 'retrieval-cache', 'kv-cache'] },
      ],
      enhancementStatsById: { 'alignment-mastery': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 } },
      stats: { quality: 2, hallucinationRate: -4, generationSpeed: -2, contextWindow: 0 },
    },
    {
      id: 'transformer-core', contentId: 'model-block/transformer-core', label: '범용 Transformer', visualKey: 'block-transformer-core', kind: 'main', compatibleSlotIds: ['core-architecture'],
      sockets: [
        { id: 'transformer-scale', label: 'Transformer 규모', compatibleEnhancementBlockIds: ['dense-scaling', 'frontier-scaling', 'context-extension'] },
        { id: 'transformer-runtime', label: 'Transformer 실행', compatibleEnhancementBlockIds: ['kv-cache', 'speculative-decoding', 'int8-quantization'] },
      ],
      stats: { quality: 4, hallucinationRate: 1, generationSpeed: 1, contextWindow: 2 },
    },
    {
      id: 'long-context-embedding', contentId: 'model-block/long-context-embedding', label: '장문 문맥 임베딩', visualKey: 'block-long-context-embedding', kind: 'main', compatibleSlotIds: ['input-representation'],
      sockets: [
        { id: 'long-context', label: '문맥 규모', compatibleEnhancementBlockIds: ['context-extension', 'dense-scaling', 'frontier-scaling'] },
        { id: 'long-runtime', label: '문맥 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization', 'retrieval-cache'] },
      ],
      stats: { quality: 3, hallucinationRate: 0, generationSpeed: -1, contextWindow: 7 },
    },
    {
      id: 'dense-scaling', contentId: 'model-block/dense-scaling', label: '밀집 확장', visualKey: 'block-dense-scaling', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 3, hallucinationRate: 1, generationSpeed: 0, contextWindow: 1 },
    },
    {
      id: 'sparse-moe', contentId: 'model-block/sparse-moe', label: '희소 전문가 코어', visualKey: 'block-sparse-moe', kind: 'main', compatibleSlotIds: ['core-architecture'],
      sockets: [
        { id: 'moe-routing', label: '전문가 라우팅', compatibleEnhancementBlockIds: ['aligned-routing', 'dense-scaling', 'int8-quantization'] },
        { id: 'moe-frontier', label: '전문가 확장', compatibleEnhancementBlockIds: ['frontier-scaling', 'elastic-serving', 'verified-batching'] },
      ],
      enhancementStatsById: { 'intelligence-mastery': { quality: 3, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1 } },
      stats: { quality: 8, hallucinationRate: 2, generationSpeed: 2, contextWindow: 3 },
    },
    {
      id: 'multimodal-adapter', contentId: 'model-block/multimodal-adapter', label: '멀티모달 어댑터', visualKey: 'block-multimodal-adapter', kind: 'auxiliary', compatibleSlotIds: ['input-representation'],
      compatibleParentBlockIds: ['starter-input', 'curated-embedding', 'long-context-embedding'],
      stats: { quality: 4, hallucinationRate: 1, generationSpeed: -1, contextWindow: 4 },
    },
    {
      id: 'reasoning-decoder', contentId: 'model-block/reasoning-decoder', label: '추론형 디코더', visualKey: 'block-reasoning-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      sockets: [
        { id: 'reasoning-depth', label: '추론 깊이', compatibleEnhancementBlockIds: ['dense-scaling', 'frontier-scaling', 'context-extension'] },
        { id: 'reasoning-safety', label: '추론 검증', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'aligned-routing', 'verified-batching'] },
      ],
      enhancementStatsById: { 'intelligence-mastery': { quality: 3, hallucinationRate: -1, generationSpeed: 0, contextWindow: 1 } },
      stats: { quality: 7, hallucinationRate: 1, generationSpeed: -3, contextWindow: 4 },
    },
    {
      id: 'frontier-scaling', contentId: 'model-block/frontier-scaling', label: '프런티어 확장', visualKey: 'block-frontier-scaling', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 5, hallucinationRate: 1, generationSpeed: -1, contextWindow: 2 },
    },
    {
      id: 'retrieval-cache', contentId: 'model-block/retrieval-cache', label: '검색 캐시 결합', visualKey: 'block-retrieval-cache', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 2, hallucinationRate: -2, generationSpeed: 1, contextWindow: 2 },
    },
    {
      id: 'verified-batching', contentId: 'model-block/verified-batching', label: '검증형 배치 처리', visualKey: 'block-verified-batching', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 1, hallucinationRate: -1, generationSpeed: 2, contextWindow: 0 },
    },
    {
      id: 'aligned-routing', contentId: 'model-block/aligned-routing', label: '정렬형 전문가 라우팅', visualKey: 'block-aligned-routing', kind: 'socket-enhancement', compatibleSlotIds: [],
      stats: { quality: 2, hallucinationRate: -2, generationSpeed: 0, contextWindow: 0 },
    },
    {
      id: 'distributed-context', contentId: 'model-block/distributed-context', label: '분산 문맥 처리', visualKey: 'block-distributed-context', kind: 'auxiliary', compatibleSlotIds: ['input-representation', 'core-architecture'],
      compatibleParentBlockIds: ['long-context-embedding', 'transformer-core', 'sparse-moe'],
      stats: { quality: 3, hallucinationRate: 0, generationSpeed: -1, contextWindow: 6 },
    },
    {
      id: 'reasoning-verifier', contentId: 'model-block/reasoning-verifier', label: '추론 검증기', visualKey: 'block-reasoning-verifier', kind: 'auxiliary', compatibleSlotIds: ['core-architecture', 'output-generation'],
      compatibleParentBlockIds: ['aligned-transformer', 'transformer-core', 'sparse-moe', 'verified-decoder', 'reasoning-decoder'],
      stats: { quality: 3, hallucinationRate: -4, generationSpeed: -2, contextWindow: 1 },
    },
  ],
});

export type InitialResearchPhase = 'introduction' | 'foundation' | 'growth' | 'survival' | 'maturity' | 'singularity';
export type InitialResearchBranch = 'common' | 'efficiency' | 'trust' | 'scale' | 'cross' | 'convergence' | 'singularity';

/**
 * Content metadata is kept beside the executable research values. Player-facing
 * copy and reward visibility flow through the research display model, while model
 * connections are explicit unlock or enhancement rewards on each definition.
 */
export interface InitialResearchDefinition extends ResearchDefinition {
  readonly label: string;
  readonly phase: InitialResearchPhase;
  readonly branch: InitialResearchBranch;
}

export const INITIAL_RESEARCH_DEFINITIONS = [
  {
    id: 'tutorial-basic',
    label: '기초 언어 모델 연구',
    phase: 'introduction',
    branch: 'common',
    costContentId: 'research/tutorial-basic',
    requiredResearchPoints: 24,
    prerequisiteIds: [],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/starter-input' },
      { type: 'unlock-content', contentId: 'model-block/starter-core' },
      { type: 'unlock-content', contentId: 'model-block/starter-output' },
    ],
  },
  {
    id: 'data-foundations',
    label: '데이터 기초 공학',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/general-first',
    requiredResearchPoints: 384,
    prerequisiteIds: ['tutorial-basic'],
    rewards: [{ type: 'increase-research-power', amount: 1 }],
  },
  {
    id: 'serving-foundations',
    label: '추론 서비스 기초',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/serving-foundations',
    requiredResearchPoints: 432,
    prerequisiteIds: ['tutorial-basic'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/kv-cache' },
      { type: 'increase-server-capacity', mode: 'flat', amount: 5 },
    ],
  },
  {
    id: 'evaluation-foundations',
    label: '모델 평가 기초',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/evaluation-foundations',
    requiredResearchPoints: 480,
    prerequisiteIds: ['tutorial-basic'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/safety-evaluator' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'scaling-foundations',
    label: '확장 법칙 탐구',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/scaling-foundations',
    requiredResearchPoints: 528,
    prerequisiteIds: ['tutorial-basic'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/context-extension' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 5 },
    ],
  },
  {
    id: 'compact-inference',
    label: '경량 추론 아키텍처',
    phase: 'foundation',
    branch: 'efficiency',
    costContentId: 'research/compact-inference',
    requiredResearchPoints: 720,
    prerequisiteIds: ['serving-foundations'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/compact-transformer' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
    ],
  },
  {
    id: 'quantized-serving',
    label: '정밀도 양자화',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/quantized-serving',
    requiredResearchPoints: 1_320,
    prerequisiteIds: ['compact-inference'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/int8-quantization' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 5 },
    ],
  },
  {
    id: 'response-cache',
    label: '응답 캐시 계층',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/response-cache',
    requiredResearchPoints: 2_016,
    prerequisiteIds: ['quantized-serving'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/semantic-cache' },
      { type: 'increase-server-capacity', mode: 'flat', amount: 10 },
    ],
  },
  {
    id: 'batched-inference',
    label: '동적 배치 추론',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/batched-inference',
    requiredResearchPoints: 4_056,
    prerequisiteIds: ['distributed-serving'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/dynamic-batching' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
    ],
  },
  {
    id: 'speculative-decoding',
    label: '추측 디코딩',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/speculative-decoding',
    requiredResearchPoints: 5_376,
    prerequisiteIds: ['batched-inference'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/speculative-decoding' },
      { type: 'increase-server-capacity', mode: 'flat', amount: 20 },
    ],
  },
  {
    id: 'distributed-serving',
    label: '분산 서빙',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/distributed-serving',
    requiredResearchPoints: 2_880,
    prerequisiteIds: ['response-cache'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/fast-decoder' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 15 },
    ],
  },
  {
    id: 'elastic-inference',
    label: '탄력적 추론 플랫폼',
    phase: 'maturity',
    branch: 'efficiency',
    costContentId: 'research/elastic-inference',
    requiredResearchPoints: 7_680,
    prerequisiteIds: ['speculative-decoding'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/elastic-serving' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 15 },
    ],
  },
  {
    id: 'systematic-evaluation',
    label: '체계적 모델 평가',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/systematic-evaluation',
    requiredResearchPoints: 1_320,
    prerequisiteIds: ['curated-training-data'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/evaluation-harness' }],
  },
  {
    id: 'curated-training-data',
    label: '고품질 데이터 큐레이션',
    phase: 'foundation',
    branch: 'trust',
    costContentId: 'research/curated-training-data',
    requiredResearchPoints: 720,
    prerequisiteIds: ['data-foundations', 'evaluation-foundations'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/curated-embedding' }],
  },
  {
    id: 'instruction-tuning',
    label: '지시 미세조정',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/instruction-tuning',
    requiredResearchPoints: 2_016,
    prerequisiteIds: ['systematic-evaluation'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/instruction-tuning' }],
  },
  {
    id: 'retrieval-grounding',
    label: '검색 기반 생성',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/retrieval-grounding',
    requiredResearchPoints: 4_056,
    prerequisiteIds: ['human-feedback-alignment'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/retrieval-grounding' }],
  },
  {
    id: 'human-feedback-alignment',
    label: '인간 피드백 정렬',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/human-feedback-alignment',
    requiredResearchPoints: 2_880,
    prerequisiteIds: ['instruction-tuning'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/aligned-transformer' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'constitutional-alignment',
    label: '원칙 기반 정렬',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/constitutional-alignment',
    requiredResearchPoints: 5_376,
    prerequisiteIds: ['retrieval-grounding'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/constitutional-guardrails' }],
  },
  {
    id: 'trustworthy-service',
    label: '검증 가능한 서비스',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/trustworthy-service',
    requiredResearchPoints: 7_680,
    prerequisiteIds: ['constitutional-alignment'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/verified-decoder' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'transformer-scaling',
    label: 'Transformer 확장',
    phase: 'foundation',
    branch: 'scale',
    costContentId: 'research/transformer-scaling',
    requiredResearchPoints: 720,
    prerequisiteIds: ['scaling-foundations'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/transformer-core' }],
  },
  {
    id: 'long-context',
    label: '장문 컨텍스트',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/long-context',
    requiredResearchPoints: 1_320,
    prerequisiteIds: ['transformer-scaling'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/long-context-embedding' }],
  },
  {
    id: 'dense-scaling',
    label: '밀집 모델 확장',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/dense-scaling',
    requiredResearchPoints: 2_016,
    prerequisiteIds: ['long-context'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/dense-scaling' }],
  },
  {
    id: 'mixture-of-experts',
    label: '희소 전문가 모델',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/mixture-of-experts',
    requiredResearchPoints: 2_880,
    prerequisiteIds: ['dense-scaling'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/sparse-moe' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 5 },
    ],
  },
  {
    id: 'multimodal-reasoning',
    label: '멀티모달 추론',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/multimodal-reasoning',
    requiredResearchPoints: 4_056,
    prerequisiteIds: ['mixture-of-experts'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/multimodal-adapter' }],
  },
  {
    id: 'autonomous-reasoning',
    label: '자율 추론',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/autonomous-reasoning',
    requiredResearchPoints: 5_376,
    prerequisiteIds: ['multimodal-reasoning'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/reasoning-decoder' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'frontier-intelligence',
    label: '프런티어 지능',
    phase: 'maturity',
    branch: 'scale',
    costContentId: 'research/frontier-intelligence',
    requiredResearchPoints: 7_680,
    prerequisiteIds: ['autonomous-reasoning'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/frontier-scaling' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'efficient-retrieval',
    label: '효율적 검색 증강',
    phase: 'survival',
    branch: 'cross',
    costContentId: 'research/efficient-retrieval',
    requiredResearchPoints: 5_376,
    prerequisiteIds: ['response-cache', 'retrieval-grounding'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/retrieval-cache' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
    ],
  },
  {
    id: 'verified-inference',
    label: '검증형 고속 추론',
    phase: 'survival',
    branch: 'cross',
    costContentId: 'research/verified-inference',
    requiredResearchPoints: 7_680,
    prerequisiteIds: ['batched-inference', 'human-feedback-alignment', 'efficient-retrieval'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/verified-batching' },
      { type: 'increase-server-capacity', mode: 'flat', amount: 15 },
    ],
  },
  {
    id: 'sparse-alignment',
    label: '희소 전문가 정렬',
    phase: 'maturity',
    branch: 'cross',
    costContentId: 'research/sparse-alignment',
    requiredResearchPoints: 10_368,
    prerequisiteIds: ['constitutional-alignment', 'mixture-of-experts', 'verified-inference'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/aligned-routing' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'scalable-context',
    label: '대규모 컨텍스트 서빙',
    phase: 'survival',
    branch: 'cross',
    costContentId: 'research/scalable-context',
    requiredResearchPoints: 4_056,
    prerequisiteIds: ['distributed-serving', 'long-context'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/distributed-context' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
    ],
  },
  {
    id: 'aligned-agents',
    label: '정렬된 자율 에이전트',
    phase: 'maturity',
    branch: 'cross',
    costContentId: 'research/aligned-agents',
    requiredResearchPoints: 10_368,
    prerequisiteIds: ['trustworthy-service', 'autonomous-reasoning'],
    rewards: [
      { type: 'unlock-content', contentId: 'model-block/reasoning-verifier' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'production-mastery',
    label: '프로덕션 시스템 수렴',
    phase: 'maturity',
    branch: 'efficiency',
    costContentId: 'research/production-mastery',
    requiredResearchPoints: 10_368,
    prerequisiteIds: ['elastic-inference'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-mastery' },
      { type: 'enhance-content', contentId: 'model-block/fast-decoder', enhancementId: 'production-mastery' },
      { type: 'increase-server-capacity', mode: 'percent', amount: 15 },
    ],
  },
  {
    id: 'alignment-mastery',
    label: '신뢰 시스템 수렴',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/alignment-mastery',
    requiredResearchPoints: 10_368,
    prerequisiteIds: ['trustworthy-service'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/aligned-transformer', enhancementId: 'alignment-mastery' },
      { type: 'enhance-content', contentId: 'model-block/verified-decoder', enhancementId: 'alignment-mastery' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'intelligence-mastery',
    label: '지능 시스템 수렴',
    phase: 'maturity',
    branch: 'scale',
    costContentId: 'research/intelligence-mastery',
    requiredResearchPoints: 10_368,
    prerequisiteIds: ['frontier-intelligence'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/sparse-moe', enhancementId: 'intelligence-mastery' },
      { type: 'enhance-content', contentId: 'model-block/reasoning-decoder', enhancementId: 'intelligence-mastery' },
      { type: 'increase-research-power', amount: 1 },
    ],
  },
  {
    id: 'singularity',
    label: '특이점',
    description: '축적된 연구가 하나로 수렴하며, 인간의 예측과 통제를 넘어서는 새로운 지능의 경계에 다가갑니다.',
    hideRewardsInUi: true,
    phase: 'singularity',
    branch: 'singularity',
    costContentId: 'research/singularity',
    requiredResearchPoints: 14_400,
    prerequisiteIds: ['production-mastery', 'alignment-mastery', 'intelligence-mastery'],
    rewards: [],
  },
] as const satisfies readonly InitialResearchDefinition[];

export const INITIAL_RESEARCH_CATALOG = createResearchCatalog(INITIAL_RESEARCH_DEFINITIONS, INITIAL_COST_CATALOG);

/** Research furniture; footprint, price, range, and bonuses are data, not rules. */
export const INITIAL_WORKFORCE_FURNITURE: readonly InventoryItemDefinition[] = [
  { id: 'research-seat', label: '연구 좌석', kind: 'furniture', visualKey: 'research-seat', render: { color: 0x527b9a, height: 14 }, purchaseCostContentId: 'furniture/research-seat', resaleValue: 150, footprint: { width: 2, height: 2 }, workforceEffect: { type: 'research-seat' } },
  { id: 'sofa', label: '소파', kind: 'furniture', visualKey: 'sofa', render: { color: 0x6e945d, height: 20 }, purchaseCostContentId: 'furniture/sofa', resaleValue: 350, footprint: { width: 2, height: 2 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 2, researchPowerBonus: 1 } },
  { id: 'coffee-machine', label: '커피 머신', kind: 'furniture', visualKey: 'coffee-machine', render: { color: 0x8d6f42, height: 20 }, purchaseCostContentId: 'furniture/coffee-machine', resaleValue: 250, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'manhattan', rangeTiles: 1, researchPowerBonus: 1 } },
];

/**
 * Facility and equipment tiers for the playable management
 * screen. Floor layout, costs, rent, footprints and visual keys all remain
 * content data so balancing and new offices do not require rule changes.
 */
export const INITIAL_FACILITY_CATALOG: FacilityCatalog = createFacilityCatalog({
  facilities: [
    { id: 'home', label: '가정 사무실', visualKey: 'home', selectorIcon: 'home-office', backgroundGradient: { topLeft: 0x244b55, topRight: 0x3f6f4c, bottomLeft: 0x6d4732, bottomRight: 0x9a6137 }, releasable: false, monthlyRent: 0, floorTiles: rectangularTiles(6, 5) },
    { id: 'starter-office', label: '스타터 사무실', visualKey: 'starter-office', selectorIcon: 'city-office', backgroundGradient: { topLeft: 0x162b3a, topRight: 0x244858, bottomLeft: 0x293b4d, bottomRight: 0x3f6270 }, releasable: true, monthlyRent: 250, contractCostContentId: 'facility/starter-office', floorTiles: rectangularTiles(10, 8) },
    { id: 'expansion-office', label: '확장 사무실', visualKey: 'expansion-office', selectorIcon: 'expanding-office', backgroundGradient: { topLeft: 0x20263f, topRight: 0x35415e, bottomLeft: 0x34304f, bottomRight: 0x536176 }, releasable: true, monthlyRent: 850, contractCostContentId: 'facility/expansion-office', floorTiles: rectangularTiles(14, 10) },
    { id: 'data-center', label: '도심 데이터센터', visualKey: 'data-center', selectorIcon: 'data-center', backgroundGradient: { topLeft: 0x111c29, topRight: 0x163643, bottomLeft: 0x202d3b, bottomRight: 0x245466 }, releasable: true, monthlyRent: 2_200, contractCostContentId: 'facility/data-center', floorTiles: rectangularTiles(16, 12) },
    { id: 'ocean-facility', label: '해양 연구 시설', visualKey: 'ocean-facility', selectorIcon: 'ocean-research', backgroundGradient: { topLeft: 0x102d38, topRight: 0x155061, bottomLeft: 0x173c4c, bottomRight: 0x247784 }, releasable: true, monthlyRent: 5_000, contractCostContentId: 'facility/ocean-facility', floorTiles: rectangularTiles(20, 14) },
    { id: 'space-facility', label: '우주 연산 시설', visualKey: 'space-facility', selectorIcon: 'space-compute', backgroundGradient: { topLeft: 0x101329, topRight: 0x29254d, bottomLeft: 0x1b2342, bottomRight: 0x4c3f68 }, releasable: true, monthlyRent: 10_000, contractCostContentId: 'facility/space-facility', floorTiles: rectangularTiles(24, 16) },
  ],
  inventoryItems: [
    { id: 'personal-pc-desk', label: '개인 PC 책상', kind: 'furniture', visualKey: 'personal-pc-desk', render: { color: 0x8a684b, height: 18 }, footprint: { width: 2, height: 2 }, fixtureRole: 'founder-workstation' },
    ...INITIAL_WORKFORCE_FURNITURE,
    { id: 'compact-rack', label: '컴팩트 랙', kind: 'server-rack', visualKey: 'compact-rack', render: { color: 0x6f7f8f, height: 30 }, purchaseCostContentId: 'equipment/compact-rack', resaleValue: 225, footprint: { width: 1, height: 1 } },
    { id: 'basic-rack', label: '기본 랙', kind: 'server-rack', visualKey: 'basic-rack', render: { color: 0x8d6f42, height: 30 }, purchaseCostContentId: 'equipment/basic-rack', resaleValue: 200, footprint: { width: 2, height: 1 } },
    { id: 'expansion-rack', label: '확장 랙', kind: 'server-rack', visualKey: 'expansion-rack', render: { color: 0x5a6878, height: 30 }, purchaseCostContentId: 'equipment/expansion-rack', resaleValue: 1_500, footprint: { width: 2, height: 2 } },
    { id: 'high-density-rack', label: '고밀도 랙', kind: 'server-rack', visualKey: 'high-density-rack', render: { color: 0x44566a, height: 34 }, purchaseCostContentId: 'equipment/high-density-rack', resaleValue: 4_000, footprint: { width: 2, height: 2 } },
    { id: 'efficient-server', label: '고효율 서버', kind: 'server', visualKey: 'efficient-server', purchaseCostContentId: 'equipment/efficient-server', resaleValue: 425 },
    { id: 'basic-server', label: '기본 서버', kind: 'server', visualKey: 'basic-server', purchaseCostContentId: 'equipment/basic-server', resaleValue: 450 },
    { id: 'compute-server', label: '컴퓨트 서버', kind: 'server', visualKey: 'compute-server', purchaseCostContentId: 'equipment/compute-server', resaleValue: 900 },
    { id: 'efficient-server-v2', label: '고효율 서버 II', kind: 'server', visualKey: 'efficient-server-v2', purchaseCostContentId: 'equipment/efficient-server-v2', resaleValue: 1_000 },
    { id: 'efficient-server-v3', label: '고효율 서버 III', kind: 'server', visualKey: 'efficient-server-v3', purchaseCostContentId: 'equipment/efficient-server-v3', resaleValue: 3_250 },
    { id: 'balanced-server-v2', label: '균형 서버 II', kind: 'server', visualKey: 'balanced-server-v2', purchaseCostContentId: 'equipment/balanced-server-v2', resaleValue: 1_400 },
    { id: 'balanced-server-v3', label: '균형 서버 III', kind: 'server', visualKey: 'balanced-server-v3', purchaseCostContentId: 'equipment/balanced-server-v3', resaleValue: 4_500 },
    { id: 'compute-server-v2', label: '고밀도 서버 II', kind: 'server', visualKey: 'compute-server-v2', purchaseCostContentId: 'equipment/compute-server-v2', resaleValue: 3_000 },
    { id: 'compute-server-v3', label: '고밀도 서버 III', kind: 'server', visualKey: 'compute-server-v3', purchaseCostContentId: 'equipment/compute-server-v3', resaleValue: 10_000 },
  ],
}, INITIAL_COST_CATALOG);

/** Server tiers. Capacity, U demand, and power cost are data. */
export const INITIAL_SERVER_CATALOG: ServerCatalog = createServerCatalog({
  personalPcCapacityPerDay: 15,
  racks: [
    { definitionId: 'compact-rack', totalU: 6 },
    { definitionId: 'basic-rack', totalU: 12 },
    { definitionId: 'expansion-rack', totalU: 36 },
    { definitionId: 'high-density-rack', totalU: 60 },
  ],
  servers: [
    { definitionId: 'efficient-server', requiredU: 2, capacityPerDay: 20, monthlyElectricity: 30 },
    { definitionId: 'basic-server', requiredU: 4, capacityPerDay: 30, monthlyElectricity: 60 },
    { definitionId: 'compute-server', requiredU: 6, capacityPerDay: 70, monthlyElectricity: 160 },
    { definitionId: 'efficient-server-v2', requiredU: 4, capacityPerDay: 60, monthlyElectricity: 60 },
    { definitionId: 'balanced-server-v2', requiredU: 8, capacityPerDay: 110, monthlyElectricity: 180 },
    { definitionId: 'compute-server-v2', requiredU: 12, capacityPerDay: 240, monthlyElectricity: 600 },
    { definitionId: 'efficient-server-v3', requiredU: 8, capacityPerDay: 180, monthlyElectricity: 120 },
    { definitionId: 'balanced-server-v3', requiredU: 16, capacityPerDay: 330, monthlyElectricity: 500 },
    { definitionId: 'compute-server-v3', requiredU: 24, capacityPerDay: 720, monthlyElectricity: 1_800 },
  ],
}, INITIAL_FACILITY_CATALOG);

export const INITIAL_GAME_SETUP = {
  startingCash: INITIAL_STARTING_CASH,
  startingFacilityDefinitionId: 'home',
  founder: { id: 'founder', role: 'founder' },
  startingEquipment: [{ id: 'personal-pc', type: 'personal-pc', facilityId: 'home', sellable: false }],
  startingPlacedItems: [
    { itemId: 'home-personal-pc-desk', definitionId: 'personal-pc-desk', facilityId: 'home', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'fixed' },
    { itemId: 'home-compact-rack', definitionId: 'compact-rack', facilityId: 'home', origin: { x: 0, y: 2 }, orientation: 'o000', placementPolicy: 'fixed' },
  ],
} as const;

export const INITIAL_TUTORIAL_DEFINITION = createTutorialDefinition({
  startDelayMilliseconds: 2_500,
  serverPressureThresholdRatio: 0.8,
  basicResearchId: 'tutorial-basic',
  starterModelPlacements: [
    { slotId: 'input-representation', blockId: 'starter-input' },
    { slotId: 'core-architecture', blockId: 'starter-core' },
    { slotId: 'output-generation', blockId: 'starter-output' },
  ],
  serverDefinitionId: 'basic-server',
  starterRackDefinitionId: 'compact-rack',
  researchSeatDefinitionId: 'research-seat',
  researcherRank: 1,
});

/** Hidden daily traffic rhythm and public, immediately announced demand events. */
export const INITIAL_DEMAND_EVENT_CATALOG = createDemandEventCatalog({
  initialPublicEventDelayGameHours: 72,
  publicEventCooldownGameHours: 120,
  historyLimit: 120,
  dailyDemandBands: [
    { id: 'dawn', startHourInclusive: 0, endHourExclusive: 6, demandMultiplier: 0.6 },
    { id: 'work-hours', startHourInclusive: 9, endHourExclusive: 18, demandMultiplier: 1.35 },
  ],
  publicEvents: [
    {
      id: 'viral-work-trend',
      label: 'AI 업무 활용 열풍',
      durationGameHours: 48,
      demandMultiplier: 2,
      socialPost: {
        displayName: '트렌드 데스크',
        handle: '@trend_desk',
        body: 'AI 업무 활용 챌린지가 빠르게 퍼지고 있습니다. API 요청이 당분간 크게 늘어날 전망입니다.',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    },
    {
      id: 'digital-detox-wave',
      label: '디지털 휴식 운동',
      durationGameHours: 48,
      demandMultiplier: 0.5,
      socialPost: {
        displayName: '시장 관측소',
        handle: '@market_watch',
        body: 'AI 서비스 사용을 잠시 줄이자는 움직임이 확산 중입니다. 관련 요청이 당분간 감소할 전망입니다.',
        appearanceProfileId: 'researcher-lee-doyun',
      },
    },
  ],
});

/** Placeholder conversion values preserve the starter economy; balance tuning follows implementation. */
export const INITIAL_MODEL_OPERATIONS_CATALOG = createModelOperationsCatalog({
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

/** Single validated entry point consumed when a new game is assembled. */
export const INITIAL_GAME_CONTENT = createGameContent({
  setup: INITIAL_GAME_SETUP,
  costCatalog: INITIAL_COST_CATALOG,
  customerCatalog: INITIAL_GENERAL_CUSTOMER_CATALOG,
  demandEventCatalog: INITIAL_DEMAND_EVENT_CATALOG,
  promotionCampaignCatalog: INITIAL_PROMOTION_CAMPAIGN_CATALOG,
  companyContractCatalog: INITIAL_COMPANY_CONTRACT_CATALOG,
  loanCatalog: INITIAL_LOAN_CATALOG,
  workforceCatalog: INITIAL_WORKFORCE_CATALOG,
  modelBlockCatalog: INITIAL_MODEL_BLOCK_CATALOG,
  modelOperationsCatalog: INITIAL_MODEL_OPERATIONS_CATALOG,
  researchCatalog: INITIAL_RESEARCH_CATALOG,
  facilityCatalog: INITIAL_FACILITY_CATALOG,
  serverCatalog: INITIAL_SERVER_CATALOG,
  tutorial: INITIAL_TUTORIAL_DEFINITION,
});

function rectangularTiles(width: number, height: number) {
  return Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width),
  }));
}
