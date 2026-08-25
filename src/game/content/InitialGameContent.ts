import { createCostCatalog } from '../domain/CostCatalog';
import { createGeneralCustomerCatalog } from '../domain/CustomerOperations';
import { createCustomerSocialReviewCatalog } from '../domain/CustomerSocialReviews';
import { createFacilityCatalog, type FacilityCatalog, type InventoryItemDefinition } from '../domain/Facilities';
import { createModelBlockCatalog } from '../domain/ModelGraph';
import { createPromotionCampaignCatalog, PROMOTION_CAMPAIGN_DURATION_GAME_HOURS } from '../domain/PromotionCampaign';
import { createCompanyContractCatalog } from '../domain/CompanyContracts';
import { createLoanCatalog } from '../domain/Economy';
import { createResearchCatalog, type ResearchDefinition } from '../domain/Research';
import { createWorkforceCatalog, FOUNDER_PERSON_ID } from '../domain/Workforce';
import { createServerCatalog, type ServerCatalog } from '../domain/ServerOperations';
import { createGameContent } from './GameContent';
import { createTutorialDefinition } from '../domain/Tutorial';
import { createDemandEventCatalog } from '../domain/DemandEvents';
import { createModelOperationsCatalog } from '../domain/ModelOperations';

/** Approved early-playtest values. Later chapters consume the other costs. */
export const INITIAL_STARTING_CASH = 1_100;

/** General-customer balance baseline for the full first-play progression. */
export const INITIAL_GENERAL_CUSTOMER_CATALOG = createGeneralCustomerCatalog({
  revenueContentId: 'general-customers',
  normalOverloadStageLabel: '정상',
  unknownOverloadStageLabel: '부하 경고',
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
    { id: 'response-delay', label: '응답 지연', minimumOverloadRatio: 0.15, minimumConsecutiveGameHours: 24, customerChurnRatePerDay: 0.02, trustChangePerGameHour: -0.02 },
    { id: 'outage', label: '서비스 중단', minimumOverloadRatio: 0.75, minimumConsecutiveGameHours: 72, customerChurnRatePerDay: 0.08, trustChangePerGameHour: -0.08 },
  ],
});

/** Player-facing customer review authors, evaluation thresholds, and copy variants. */
export const INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG = createCustomerSocialReviewCatalog({
  historyLimit: 30,
  reviews: {
    answer: {
      id: 'customer-review-answer',
      author: {
        displayName: '서윤아',
        handle: '@yuna_notes',
        appearanceProfileId: 'researcher-seo-yuna',
      },
    },
    conversation: {
      id: 'customer-review-conversation',
      author: {
        displayName: '이도윤',
        handle: '@doyun_builds',
        appearanceProfileId: 'researcher-lee-doyun',
      },
    },
    service: {
      id: 'customer-review-service',
      author: {
        displayName: '오민서',
        handle: '@minseo_here',
        appearanceProfileId: 'researcher-oh-minseo',
      },
    },
  },
  thresholds: {
    quality: { positive: 6, negative: 2 },
    hallucinationRate: { positive: -2, negative: 1 },
    generationSpeed: { positive: 2, negative: 0 },
    contextWindow: { positive: 3, negative: 1 },
    trust: { positive: 70, negative: 40 },
    severeUnprocessedRatio: 0.2,
    congestedServerUsageRatio: 0.8,
  },
  copy: {
    answer: {
      highQualityAccurate: [
        '질문 의도를 잘 알아듣고 답도 정확해서 요즘 자주 쓰고 있어요.',
        '자료를 정리해 달라고 했는데 핵심을 잘 잡고 사실관계도 꼼꼼했어요.',
        '업무 질문을 던지면 맥락에 맞는 답을 줘서 바로 활용하기 편해요.',
      ],
      lowQualityHallucinating: [
        '질문과 엇나간 답에 사실과 다른 내용까지 섞여서 아쉬웠어요.',
        '모르는 내용을 자신 있게 단정하고 질문의 핵심도 빗나가서 다시 확인했어요.',
        '답을 그대로 썼다가 틀린 정보를 발견했어요. 요청한 방향과도 조금 달랐고요.',
      ],
      hallucinationConcern: [
        '답변은 그럴듯한데 사실과 다른 내용이 섞일 때가 있어요.',
        '근거를 다시 물어보면 앞뒤가 맞지 않는 경우가 있어 조심해서 쓰고 있어요.',
        '세부 사실을 확신하듯 말할 때가 있어서 출처 확인은 꼭 필요하네요.',
      ],
      lowQuality: [
        '질문 의도를 놓칠 때가 있어 원하는 답을 받으려면 다시 물어봐야 해요.',
        '설명은 길지만 정작 궁금했던 부분이 빠져서 질문을 바꿔야 했어요.',
        '요청한 형식과 다른 답이 자주 와서 손으로 다시 정리하는 일이 많아요.',
      ],
      highQuality: [
        '질문의 요점을 잘 짚어줘서 복잡한 내용도 정리하기 편했어요.',
        '막연하게 물어봐도 필요한 쟁점을 나눠 설명해 주는 점이 마음에 들어요.',
        '복잡한 아이디어를 이해하기 쉬운 순서로 풀어줘서 생각 정리에 도움 됐어요.',
      ],
      accurate: [
        '중요한 내용을 물어봐도 사실관계가 꽤 믿을 만했어요.',
        '몇 가지 내용을 따로 대조해 봤는데 답변이 대부분 정확해서 안심됐어요.',
        '날짜나 용어처럼 틀리기 쉬운 부분도 차분하게 구분해 주네요.',
      ],
      neutral: [
        '답변은 대체로 괜찮았지만 중요한 내용은 한 번 더 확인해봤어요.',
        '간단한 질문에는 무난했어요. 깊이 있는 내용은 조금 더 물어봐야겠네요.',
        '기본적인 정리는 잘 해주지만 결과를 그대로 쓰기보다는 다듬어 쓰고 있어요.',
      ],
    },
    conversation: {
      fastLongContext: [
        '답변이 금방 오고 긴 대화에서도 앞에서 나눈 이야기를 잘 이어가네요.',
        '여러 조건을 차례로 추가해도 맥락을 놓치지 않고 바로바로 답해줘요.',
        '오래 대화해도 처음 정한 방향을 기억해서 작업 흐름이 끊기지 않았어요.',
      ],
      slowShortContext: [
        '답이 늦게 오고 대화가 길어지면 앞에서 한 말을 자주 놓쳐요.',
        '기다려서 받은 답인데 방금 정한 조건을 잊어버려 처음부터 설명했어요.',
        '대화가 조금만 길어져도 반응은 느려지고 맥락은 끊겨서 답답했어요.',
      ],
      slow: [
        '답변을 받기까지 기다리는 시간이 조금 길어요.',
        '간단한 질문도 한참 생각하는 편이라 급할 때는 쓰기 어렵네요.',
        '대화 내용은 따라오지만 답이 늦어서 작업 템포가 자꾸 끊겨요.',
      ],
      shortContext: [
        '대화가 길어지면 앞에서 말한 내용을 놓칠 때가 있어요.',
        '몇 번 주고받고 나면 처음 정한 조건을 다시 알려줘야 하네요.',
        '짧게 묻고 답할 때는 괜찮지만 긴 작업을 이어가기에는 기억이 아쉬워요.',
      ],
      fast: [
        '질문을 보내면 답변이 금방 와서 흐름이 끊기지 않아 좋아요.',
        '짧은 아이디어를 빠르게 주고받을 수 있어서 브레인스토밍할 때 편해요.',
        '수정 요청을 연달아 보내도 바로 반응해줘서 작업 속도가 붙네요.',
      ],
      longContext: [
        '여러 번 이어서 물어봐도 앞에서 나눈 이야기를 잘 기억하네요.',
        '긴 문서를 함께 다듬는 동안 처음 정한 기준을 계속 유지해 줬어요.',
        '대화 중간에 다른 이야기를 해도 이전 작업으로 자연스럽게 돌아오네요.',
      ],
      neutral: [
        '몇 번 이어서 물어봐도 무난하게 대화를 이어갈 수 있었어요.',
        '일상적인 대화는 큰 불편 없이 주고받을 수 있는 정도예요.',
        '반응 속도와 기억력 모두 특별하진 않지만 가벼운 작업에는 충분했어요.',
      ],
    },
    service: {
      overloaded: [
        '요즘 요청이 몰리는지 답변을 못 받거나 한참 기다릴 때가 있어요.',
        '몇 번이나 다시 시도해야 연결돼서 급한 작업은 결국 다른 방법으로 했어요.',
        '사용 중간에 응답이 끊기는 일이 반복돼서 작업 내용을 따로 저장하고 있어요.',
      ],
      congested: [
        '요즘 이용자가 몰리는지 붐빌 때는 답변이 조금 늦어져요.',
        '평소에는 괜찮은데 바쁜 시간대에는 반응이 눈에 띄게 굼떠지네요.',
        '접속은 되지만 요청이 몰릴 때 잠시 기다려야 하는 경우가 늘었어요.',
      ],
      trusted: [
        '언제 써도 안정적이라 중요한 작업에도 안심하고 이용하고 있어요.',
        '필요할 때 꾸준히 잘 작동해서 이제는 일상적인 업무 도구로 자리 잡았어요.',
        '여러 날 계속 사용해도 큰 문제가 없어서 주변에도 추천하고 있어요.',
      ],
      untrusted: [
        '간단한 일에는 쓰지만 중요한 작업을 맡기기엔 아직 불안해요.',
        '잘될 때와 아닐 때 차이가 커서 꼭 필요한 순간에는 선뜻 기대기 어렵네요.',
        '가벼운 용도로는 괜찮지만 결과와 접속 상태를 계속 확인하게 돼요.',
      ],
      neutral: [
        '대체로 잘 되지만 중요한 내용은 결과를 한 번 더 확인하고 있어요.',
        '평소 사용에는 무리가 없고 특별히 불편한 점도 아직은 없었어요.',
        '기본적인 작업은 무난하게 처리해서 필요할 때 종종 이용하고 있어요.',
      ],
    },
  },
});

export const INITIAL_COST_CATALOG = createCostCatalog([
  { contentId: 'research/tutorial-basic', amount: 100 },
  { contentId: 'research/general-first', amount: 600 },
  { contentId: 'research/starter-input-refinement', amount: 200 },
  { contentId: 'research/starter-core-refinement', amount: 200 },
  { contentId: 'research/starter-output-refinement', amount: 200 },
  { contentId: 'research/serving-foundations', amount: 700 },
  { contentId: 'research/starter-input-optimization', amount: 300 },
  { contentId: 'research/starter-core-optimization', amount: 300 },
  { contentId: 'research/starter-output-optimization', amount: 300 },
  { contentId: 'research/evaluation-foundations', amount: 800 },
  { contentId: 'research/edge-capacity-reserve', amount: 400 },
  { contentId: 'research/open-research-network', amount: 400 },
  { contentId: 'research/hardware-virtualization', amount: 400 },
  { contentId: 'research/scaling-foundations', amount: 900 },
  { contentId: 'research/burst-capacity-planning', amount: 500 },
  { contentId: 'research/research-automation', amount: 500 },
  { contentId: 'research/compute-scaling-policy', amount: 500 },
  { contentId: 'research/compact-representation', amount: 1_100 },
  { contentId: 'research/curated-training-data', amount: 1_300 },
  { contentId: 'research/long-context', amount: 1_500 },
  { contentId: 'research/starter-input-mastery', amount: 800 },
  { contentId: 'research/starter-core-mastery', amount: 800 },
  { contentId: 'research/compact-inference', amount: 1_800 },
  { contentId: 'research/human-feedback-alignment', amount: 2_000 },
  { contentId: 'research/transformer-scaling', amount: 2_200 },
  { contentId: 'research/compact-token-packing', amount: 1_200 },
  { contentId: 'research/curated-data-deduplication', amount: 1_200 },
  { contentId: 'research/fast-generation', amount: 2_600 },
  { contentId: 'research/trustworthy-service', amount: 2_900 },
  { contentId: 'research/autonomous-reasoning', amount: 3_300 },
  { contentId: 'research/positional-interpolation', amount: 1_600 },
  { contentId: 'research/kernel-fusion', amount: 6_000 },
  { contentId: 'research/kv-cache-architecture', amount: 4_200 },
  { contentId: 'research/retrieval-grounding', amount: 4_800 },
  { contentId: 'research/context-extension', amount: 5_500 },
  { contentId: 'research/preference-regularization', amount: 2_200 },
  { contentId: 'research/attention-sharding', amount: 6_000 },
  { contentId: 'research/quantized-serving', amount: 6_000 },
  { contentId: 'research/constitutional-alignment', amount: 6_500 },
  { contentId: 'research/multimodal-reasoning', amount: 7_000 },
  { contentId: 'research/speculative-draft-policy', amount: 8_000 },
  { contentId: 'research/candidate-reranking', amount: 3_000 },
  { contentId: 'research/production-optimization', amount: 12_000 },
  { contentId: 'research/alignment-evaluation', amount: 5_300 },
  { contentId: 'research/sparse-computation', amount: 12_000 },
  { contentId: 'research/deliberation-budgeting', amount: 8_000 },
  { contentId: 'research/paged-kv-memory', amount: 4_000 },
  { contentId: 'research/latency-engineering', amount: 6_500 },
  { contentId: 'research/verified-generation', amount: 7_000 },
  { contentId: 'research/reasoning-verification', amount: 17_500 },
  { contentId: 'research/retrieval-reranking', amount: 5_500 },
  { contentId: 'research/sliding-window-attention', amount: 5_500 },
  { contentId: 'research/efficient-infrastructure', amount: 19_000 },
  { contentId: 'research/trust-research-network', amount: 19_000 },
  { contentId: 'research/frontier-infrastructure', amount: 19_000 },
  { contentId: 'research/quantization-calibration', amount: 7_500 },
  { contentId: 'research/policy-critique-loop', amount: 7_500 },
  { contentId: 'research/production-mastery', amount: 25_000 },
  { contentId: 'research/alignment-mastery', amount: 27_000 },
  { contentId: 'research/intelligence-mastery', amount: 32_000 },
  { contentId: 'research/modality-alignment', amount: 9_600 },
  { contentId: 'research/starter-output-mastery', amount: 9_600 },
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
  { contentId: 'equipment/compact-rack', amount: 300 },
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
  { id: 'small', label: '지역 신용조합', principal: 3_000, monthlyInterestRate: 0.02, termMonths: 6, minimumRepaymentMonths: 1 },
  { id: 'medium', label: '시중은행', principal: 15_000, monthlyInterestRate: 0.03, termMonths: 12, minimumRepaymentMonths: 3 },
  { id: 'large', label: '기업전문금융사', principal: 60_000, monthlyInterestRate: 0.04, termMonths: 12, minimumRepaymentMonths: 6 },
]);

/** Workforce grades trade salary efficiency for seat efficiency. */
export const INITIAL_WORKFORCE_CATALOG = createWorkforceCatalog({
  founderResearchPower: 1,
  founderIdentity: { displayName: '강도현', appearanceProfileId: 'founder-kang-dohyeon' },
  researchPowerPolicy: {
    nearbyFurnitureBonusAggregation: 'maximum',
    founderNearbyFurnitureBonus: 'excluded',
  },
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
  candidateCount: 5,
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
export const INITIAL_MODEL_SLOT_PRESENTATIONS = {
  input: {
    displayOrder: 0,
    accentColor: 0x1fb6a6,
    node: { x: 100, y: 75.5, width: 124, height: 112 },
  },
  core: {
    displayOrder: 1,
    accentColor: 0x7957d5,
    node: { x: 302, y: 114.5, width: 144, height: 124 },
  },
  output: {
    displayOrder: 2,
    accentColor: 0x258bc7,
    node: { x: 504, y: 75.5, width: 124, height: 112 },
  },
} as const;

export const INITIAL_MODEL_BLOCK_CATALOG = createModelBlockCatalog({
  slots: [
    { id: 'input-representation', kind: 'main', label: '입력 표현', presentation: INITIAL_MODEL_SLOT_PRESENTATIONS.input },
    { id: 'core-architecture', kind: 'main', label: '핵심 아키텍처', presentation: INITIAL_MODEL_SLOT_PRESENTATIONS.core },
    { id: 'output-generation', kind: 'main', label: '출력 생성', presentation: INITIAL_MODEL_SLOT_PRESENTATIONS.output },
  ],
  blocks: [
    {
      id: 'starter-input', contentId: 'model-block/starter-input', label: '기초 토큰 표현', visualKey: 'block-starter-input', kind: 'main', compatibleSlotIds: ['input-representation'],
      roleDescription: '입력을 기본 벡터로 바꿔 모델 품질과 처리 가능한 문맥을 조금 높이는 입문용 메인 블럭입니다.',
      technicalDescription: '텍스트를 토큰으로 나눈 뒤 각 토큰을 학습된 임베딩 벡터로 변환해 신경망이 계산할 수 있는 표현을 만듭니다.',
      sockets: [
        { id: 'input-efficiency', label: '입력 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'input-context', label: '입력 문맥', compatibleEnhancementBlockIds: ['context-extension', 'constitutional-guardrails'] },
      ],
      enhancementStatsById: {
        'starter-input-refinement': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
        'starter-input-optimization': { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
        'starter-input-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      },
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
    },
    {
      id: 'starter-core', contentId: 'model-block/starter-core', label: '기초 순환형 코어', visualKey: 'block-starter-core', kind: 'main', compatibleSlotIds: ['core-architecture'],
      roleDescription: '입력 표현을 순서대로 처리해 기본적인 모델 품질을 확보하는 입문용 핵심 블럭입니다.',
      technicalDescription: '순환 신경망은 이전 단계의 은닉 상태를 다음 단계 계산에 넘겨 토큰 순서의 정보를 축적합니다.',
      sockets: [
        { id: 'core-efficiency', label: '코어 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'core-capability', label: '코어 역량', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
      ],
      enhancementStatsById: {
        'starter-core-refinement': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
        'starter-core-optimization': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'starter-core-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
      },
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
    },
    {
      id: 'starter-output', contentId: 'model-block/starter-output', label: '기초 자동회귀 출력', visualKey: 'block-starter-output', kind: 'main', compatibleSlotIds: ['output-generation'],
      roleDescription: '기본 생성 속도를 높이면서 환각을 조금 줄여 안정적인 출력을 만드는 입문용 메인 블럭입니다.',
      technicalDescription: '자동회귀 생성은 지금까지 나온 토큰을 조건으로 다음 토큰의 확률을 계산하고 하나씩 이어 붙입니다.',
      sockets: [
        { id: 'output-speed', label: '출력 속도', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'output-safety', label: '출력 안정성', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
      ],
      enhancementStatsById: {
        'starter-output-refinement': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'starter-output-optimization': { quality: 0, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
        'starter-output-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      },
      stats: { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 },
    },
    {
      id: 'compact-embedding', contentId: 'model-block/compact-embedding', label: '압축 토큰 임베딩', visualKey: 'block-compact-embedding', kind: 'main', compatibleSlotIds: ['input-representation'],
      roleDescription: '표현 크기를 줄여 입력 처리 속도를 높이는 대신 품질과 문맥 확장 여유가 제한되는 효율 중심 메인 블럭입니다.',
      technicalDescription: '토큰 임베딩의 차원과 어휘 표현을 압축해 메모리 이동량과 입력 단계 계산량을 줄입니다.',
      sockets: [
        { id: 'compact-input-runtime', label: '압축 입력 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'compact-input-balance', label: '압축 입력 보정', compatibleEnhancementBlockIds: ['context-extension', 'constitutional-guardrails'] },
      ],
      enhancementStatsById: {
        'compact-token-packing': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'production-input-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      },
      stats: { quality: 1, hallucinationRate: 0, generationSpeed: 2, contextWindow: 0 },
    },
    {
      id: 'compact-transformer', contentId: 'model-block/compact-transformer', label: '경량 Transformer', visualKey: 'block-compact-transformer', kind: 'main', compatibleSlotIds: ['core-architecture'],
      roleDescription: '품질과 생성 속도를 높이는 대신 문맥 폭이 좁아지고 환각 위험이 커지는 효율 중심 메인 블럭입니다.',
      technicalDescription: 'Transformer의 층·차원·파라미터 수를 줄여 어텐션 구조를 유지하면서 계산량과 지연 시간을 낮춥니다.',
      sockets: [
        { id: 'compact-efficiency', label: '경량 효율', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'compact-speed', label: '경량 속도', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
      ],
      enhancementStatsById: {
        'kernel-fusion': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'production-core-optimization': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'production-core-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      },
      stats: { quality: 2, hallucinationRate: 1, generationSpeed: 3, contextWindow: -1 },
    },
    {
      id: 'fast-decoder', contentId: 'model-block/fast-decoder', label: '고속 디코더', visualKey: 'block-fast-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      roleDescription: '압도적인 생성 속도를 제공하지만 더 많은 환각을 감수해야 하는 처리량 중심 메인 블럭입니다.',
      technicalDescription: '디코더의 연산 경로와 토큰 선택 절차를 단순화해 응답 지연을 줄이고 높은 처리량을 목표로 합니다.',
      sockets: [
        { id: 'fast-path', label: '고속 경로', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
        { id: 'fast-quality', label: '출력 보정', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
      ],
      enhancementStatsById: {
        'speculative-draft-policy': { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 },
        'latency-control': { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 },
        'production-output-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
      },
      stats: { quality: 0, hallucinationRate: 1, generationSpeed: 6, contextWindow: 0 },
    },
    {
      id: 'kv-cache', contentId: 'model-block/kv-cache', label: 'KV 캐시', visualKey: 'block-kv-cache', kind: 'socket-enhancement', compatibleSlotIds: [],
      roleDescription: '이미 처리한 문맥 계산을 재사용해 생성 속도와 실용 문맥 길이를 함께 높이는 서브 블럭입니다.',
      technicalDescription: '어텐션의 Key·Value 텐서를 토큰 생성 단계 사이에 보관해 과거 토큰을 매번 다시 계산하지 않습니다.',
      enhancementStatsById: {
        'paged-kv-memory': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1 },
      },
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1 },
    },
    {
      id: 'int8-quantization', contentId: 'model-block/int8-quantization', label: 'INT8 양자화', visualKey: 'block-int8-quantization', kind: 'socket-enhancement', compatibleSlotIds: [],
      roleDescription: '약간의 품질 손실을 감수하고 생성 속도를 높이는 경량화 서브 블럭입니다.',
      technicalDescription: '모델 가중치와 일부 연산을 32비트 부동소수점 대신 8비트 정수로 표현해 메모리 사용량과 계산 비용을 줄입니다.',
      enhancementStatsById: {
        'quantization-calibration': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: -1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
    },
    {
      id: 'curated-embedding', contentId: 'model-block/curated-embedding', label: '정제 데이터 임베딩', visualKey: 'block-curated-embedding', kind: 'main', compatibleSlotIds: ['input-representation'],
      roleDescription: '정제된 입력 표현으로 품질과 문맥 이해를 높이고 환각을 줄이지만 처리 속도는 다소 느려지는 메인 블럭입니다.',
      technicalDescription: '중복·오류·잡음을 제거한 데이터로 임베딩을 학습해 의미적으로 가까운 입력이 안정된 벡터 공간에 모이도록 합니다.',
      sockets: [
        { id: 'curated-quality', label: '데이터 품질', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
        { id: 'curated-runtime', label: '정제 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'curated-data-deduplication': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
        'alignment-input-mastery': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 3, hallucinationRate: -2, generationSpeed: -1, contextWindow: 2 },
    },
    {
      id: 'retrieval-grounding', contentId: 'model-block/retrieval-grounding', label: '검색 기반 근거화', visualKey: 'block-retrieval-grounding', kind: 'auxiliary', compatibleSlotIds: ['input-representation', 'core-architecture'],
      roleDescription: '검색한 근거를 문맥에 보태 품질과 문맥 범위를 높이고 환각을 크게 줄이지만 생성 속도는 느려지는 서브 블럭입니다.',
      technicalDescription: '질의와 관련된 외부 문서를 검색해 프롬프트에 결합하고 모델이 검색 근거를 바탕으로 답하도록 합니다.',
      compatibleParentBlockIds: ['starter-input', 'starter-core', 'curated-embedding', 'aligned-transformer'],
      enhancementStatsById: {
        'retrieval-reranking': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 3, hallucinationRate: -3, generationSpeed: -2, contextWindow: 3 },
    },
    {
      id: 'aligned-transformer', contentId: 'model-block/aligned-transformer', label: '정렬형 Transformer', visualKey: 'block-aligned-transformer', kind: 'main', compatibleSlotIds: ['core-architecture'],
      roleDescription: '응답 품질과 문맥 이해를 크게 높이고 환각을 줄이는 대신 생성 속도가 조금 느려지는 신뢰 중심 메인 블럭입니다.',
      technicalDescription: '사람의 선호나 명시된 행동 기준을 추가 학습해 Transformer의 응답이 사용자의 의도와 안전 기준에 맞도록 조정합니다.',
      sockets: [
        { id: 'aligned-training', label: '정렬 학습', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
        { id: 'aligned-service', label: '정렬 서비스', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'preference-regularization': { quality: 0, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
        'alignment-core-evaluation': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
        'alignment-core-mastery': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 5, hallucinationRate: -3, generationSpeed: -1, contextWindow: 2 },
    },
    {
      id: 'constitutional-guardrails', contentId: 'model-block/constitutional-guardrails', label: '원칙 기반 가드레일', visualKey: 'block-constitutional-guardrails', kind: 'socket-enhancement', compatibleSlotIds: [],
      roleDescription: '응답 속도를 조금 희생해 품질을 높이고 환각을 크게 줄이는 안전성 강화 서브 블럭입니다.',
      technicalDescription: '명문화된 원칙 목록으로 응답을 비평하고 수정하거나 차단해 일관된 안전 기준을 적용합니다.',
      enhancementStatsById: {
        'policy-critique-loop': { quality: 0, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 1, hallucinationRate: -3, generationSpeed: -1, contextWindow: 0 },
    },
    {
      id: 'verified-decoder', contentId: 'model-block/verified-decoder', label: '검증형 디코더', visualKey: 'block-verified-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      roleDescription: '출력 전에 후보를 검증해 품질을 높이고 환각을 크게 줄이지만 생성 속도가 느려지는 메인 블럭입니다.',
      technicalDescription: '하나 이상의 후보 응답을 생성한 뒤 사실성이나 제약 충족 여부를 검사해 통과한 결과만 최종 출력합니다.',
      sockets: [
        { id: 'verify-policy', label: '검증 정책', compatibleEnhancementBlockIds: ['constitutional-guardrails', 'context-extension'] },
        { id: 'verify-runtime', label: '검증 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'candidate-reranking': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 0 },
        'verified-generation-control': { quality: 0, hallucinationRate: -1, generationSpeed: 1, contextWindow: 0 },
        'alignment-output-mastery': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 2, hallucinationRate: -4, generationSpeed: -2, contextWindow: 0 },
    },
    {
      id: 'long-context-embedding', contentId: 'model-block/long-context-embedding', label: '장문 문맥 임베딩', visualKey: 'block-long-context-embedding', kind: 'main', compatibleSlotIds: ['input-representation'],
      roleDescription: '생성 속도를 조금 희생해 품질을 높이고 매우 긴 문맥을 다룰 수 있게 하는 입력 메인 블럭입니다.',
      technicalDescription: '긴 시퀀스에서도 토큰의 위치와 의미를 구분할 수 있도록 위치 표현과 임베딩 학습 범위를 확장합니다.',
      sockets: [
        { id: 'long-context', label: '문맥 규모', compatibleEnhancementBlockIds: ['context-extension', 'constitutional-guardrails'] },
        { id: 'long-runtime', label: '문맥 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'positional-interpolation': { quality: 0, hallucinationRate: 0, generationSpeed: 0, contextWindow: 2 },
        'intelligence-input-mastery': { quality: 1, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
      },
      stats: { quality: 3, hallucinationRate: 0, generationSpeed: -1, contextWindow: 7 },
    },
    {
      id: 'transformer-core', contentId: 'model-block/transformer-core', label: '확장형 Transformer', visualKey: 'block-transformer-core', kind: 'main', compatibleSlotIds: ['core-architecture'],
      roleDescription: '품질·속도·문맥을 고르게 높이는 대신 환각 위험이 조금 커지는 확장 중심 핵심 메인 블럭입니다.',
      technicalDescription: 'Self-Attention으로 시퀀스 안의 토큰 관계를 병렬 계산해 멀리 떨어진 정보까지 유연하게 결합합니다.',
      sockets: [
        { id: 'transformer-scale', label: 'Transformer 규모', compatibleEnhancementBlockIds: ['context-extension', 'constitutional-guardrails'] },
        { id: 'transformer-runtime', label: 'Transformer 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'attention-sharding': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 1 },
        'sparse-computation': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'intelligence-core-mastery': { quality: 2, hallucinationRate: 0, generationSpeed: 0, contextWindow: 1 },
      },
      stats: { quality: 4, hallucinationRate: 1, generationSpeed: 1, contextWindow: 2 },
    },
    {
      id: 'multimodal-adapter', contentId: 'model-block/multimodal-adapter', label: '멀티모달 어댑터', visualKey: 'block-multimodal-adapter', kind: 'auxiliary', compatibleSlotIds: ['input-representation'],
      roleDescription: '다양한 입력에서 더 풍부한 품질과 문맥을 얻지만 처리 속도가 느려지고 환각 위험이 조금 늘어나는 서브 블럭입니다.',
      technicalDescription: '이미지·음성 등 다른 모달리티의 특징을 언어 모델이 이해하는 임베딩 공간으로 투영해 함께 처리합니다.',
      compatibleParentBlockIds: ['starter-input', 'long-context-embedding'],
      enhancementStatsById: {
        'modality-alignment': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 4, hallucinationRate: 1, generationSpeed: -1, contextWindow: 4 },
    },
    {
      id: 'reasoning-decoder', contentId: 'model-block/reasoning-decoder', label: '추론형 디코더', visualKey: 'block-reasoning-decoder', kind: 'main', compatibleSlotIds: ['output-generation'],
      roleDescription: '긴 문맥을 활용한 다단계 추론으로 품질을 크게 높이지만 생성이 매우 느리고 환각 위험도 조금 커지는 메인 블럭입니다.',
      technicalDescription: '답을 바로 출력하지 않고 중간 추론 단계를 전개하거나 여러 경로를 탐색한 뒤 최종 응답을 생성합니다.',
      sockets: [
        { id: 'reasoning-depth', label: '추론 깊이', compatibleEnhancementBlockIds: ['context-extension', 'constitutional-guardrails'] },
        { id: 'reasoning-runtime', label: '추론 실행', compatibleEnhancementBlockIds: ['kv-cache', 'int8-quantization'] },
      ],
      enhancementStatsById: {
        'deliberation-budgeting': { quality: 1, hallucinationRate: 0, generationSpeed: 1, contextWindow: 0 },
        'reasoning-verification': { quality: 1, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
        'intelligence-output-mastery': { quality: 2, hallucinationRate: -1, generationSpeed: 0, contextWindow: 0 },
      },
      stats: { quality: 7, hallucinationRate: 1, generationSpeed: -3, contextWindow: 4 },
    },
    {
      id: 'context-extension', contentId: 'model-block/context-extension', label: '문맥 확장', visualKey: 'block-context-extension', kind: 'socket-enhancement', compatibleSlotIds: [],
      roleDescription: '생성 속도를 일부 희생해 한 번에 참고할 수 있는 문맥 범위를 크게 넓히는 서브 블럭입니다.',
      technicalDescription: '위치 표현과 어텐션 범위를 확장해 학습 때보다 긴 토큰 시퀀스를 처리할 수 있게 합니다.',
      enhancementStatsById: {
        'sliding-window-attention': { quality: 0, hallucinationRate: 0, generationSpeed: 1, contextWindow: 2 },
      },
      stats: { quality: 0, hallucinationRate: 0, generationSpeed: -1, contextWindow: 4 },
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

/** Expected total company research power used to tune each graph depth at 1x speed. */
export const INITIAL_RESEARCH_STANDARD_POWER_BY_DEPTH = Object.freeze([
  1, 2, 3, 4, 5, 7, 9, 11, 13, 15, 17, 20, 23, 26, 30,
]);

const GAME_HOURS_PER_REAL_MINUTE_AT_ONE_X = 48;

function researchPointsFor(depth: number, targetRealMinutes: number): number {
  const standardPower = INITIAL_RESEARCH_STANDARD_POWER_BY_DEPTH[depth];
  if (standardPower === undefined) throw new Error(`Missing standard research power for depth '${depth}'.`);
  return standardPower * GAME_HOURS_PER_REAL_MINUTE_AT_ONE_X * targetRealMinutes;
}

export const INITIAL_RESEARCH_DEFINITIONS = [
  {
    id: 'tutorial-basic',
    label: '기초 언어 모델 연구',
    phase: 'introduction',
    branch: 'common',
    costContentId: 'research/tutorial-basic',
    requiredResearchPoints: researchPointsFor(0, 0.5),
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
    requiredResearchPoints: researchPointsFor(1, 1.5),
    prerequisiteIds: ['tutorial-basic'],
    rewards: [{ type: 'increase-research-power', amount: 1 }],
  },
  {
    id: 'starter-input-refinement',
    label: '기초 입력 표현 정제',
    phase: 'foundation',
    branch: 'efficiency',
    costContentId: 'research/starter-input-refinement',
    requiredResearchPoints: researchPointsFor(1, 2.5),
    prerequisiteIds: ['tutorial-basic'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-input', enhancementId: 'starter-input-refinement' }],
  },
  {
    id: 'starter-core-refinement',
    label: '기초 코어 순환 정제',
    phase: 'foundation',
    branch: 'trust',
    costContentId: 'research/starter-core-refinement',
    requiredResearchPoints: researchPointsFor(1, 2.5),
    prerequisiteIds: ['tutorial-basic'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-core', enhancementId: 'starter-core-refinement' }],
  },
  {
    id: 'starter-output-refinement',
    label: '기초 출력 흐름 정제',
    phase: 'foundation',
    branch: 'scale',
    costContentId: 'research/starter-output-refinement',
    requiredResearchPoints: researchPointsFor(1, 2.5),
    prerequisiteIds: ['tutorial-basic'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-output', enhancementId: 'starter-output-refinement' }],
  },
  {
    id: 'serving-foundations',
    label: '추론 서비스 기초',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/serving-foundations',
    requiredResearchPoints: researchPointsFor(2, 1.5),
    prerequisiteIds: ['data-foundations'],
    rewards: [{ type: 'increase-server-capacity', mode: 'flat', amount: 10 }],
  },
  {
    id: 'starter-input-optimization',
    label: '기초 입력 표현 최적화',
    phase: 'foundation',
    branch: 'efficiency',
    costContentId: 'research/starter-input-optimization',
    requiredResearchPoints: researchPointsFor(2, 2.5),
    prerequisiteIds: ['starter-input-refinement'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-input', enhancementId: 'starter-input-optimization' }],
  },
  {
    id: 'starter-core-optimization',
    label: '기초 코어 실행 최적화',
    phase: 'foundation',
    branch: 'trust',
    costContentId: 'research/starter-core-optimization',
    requiredResearchPoints: researchPointsFor(2, 2.5),
    prerequisiteIds: ['starter-core-refinement'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-core', enhancementId: 'starter-core-optimization' }],
  },
  {
    id: 'starter-output-optimization',
    label: '기초 출력 안정화',
    phase: 'foundation',
    branch: 'scale',
    costContentId: 'research/starter-output-optimization',
    requiredResearchPoints: researchPointsFor(2, 2.5),
    prerequisiteIds: ['starter-output-refinement'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-output', enhancementId: 'starter-output-optimization' }],
  },
  {
    id: 'evaluation-foundations',
    label: '모델 평가 기초',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/evaluation-foundations',
    requiredResearchPoints: researchPointsFor(3, 1.5),
    prerequisiteIds: ['serving-foundations'],
    rewards: [{ type: 'increase-research-power', amount: 1 }],
  },
  {
    id: 'edge-capacity-reserve',
    label: '엣지 처리량 예비분',
    phase: 'foundation',
    branch: 'efficiency',
    costContentId: 'research/edge-capacity-reserve',
    requiredResearchPoints: researchPointsFor(3, 2.5),
    prerequisiteIds: ['starter-input-optimization'],
    rewards: [{ type: 'increase-server-capacity', mode: 'flat', amount: 10 }],
  },
  {
    id: 'open-research-network',
    label: '개방형 연구 협력망',
    phase: 'foundation',
    branch: 'trust',
    costContentId: 'research/open-research-network',
    requiredResearchPoints: researchPointsFor(3, 2.5),
    prerequisiteIds: ['starter-core-optimization'],
    rewards: [{ type: 'increase-research-power', amount: 3 }],
  },
  {
    id: 'hardware-virtualization',
    label: '하드웨어 가상화',
    phase: 'foundation',
    branch: 'scale',
    costContentId: 'research/hardware-virtualization',
    requiredResearchPoints: researchPointsFor(3, 2.5),
    prerequisiteIds: ['starter-output-optimization'],
    rewards: [{ type: 'increase-server-capacity', mode: 'percent', amount: 20 }],
  },
  {
    id: 'scaling-foundations',
    label: '확장 법칙 탐구',
    phase: 'foundation',
    branch: 'common',
    costContentId: 'research/scaling-foundations',
    requiredResearchPoints: researchPointsFor(4, 1.5),
    prerequisiteIds: ['evaluation-foundations'],
    rewards: [{ type: 'increase-server-capacity', mode: 'percent', amount: 20 }],
  },
  {
    id: 'burst-capacity-planning',
    label: '순간 처리량 계획',
    phase: 'foundation',
    branch: 'efficiency',
    costContentId: 'research/burst-capacity-planning',
    requiredResearchPoints: researchPointsFor(4, 2.5),
    prerequisiteIds: ['edge-capacity-reserve'],
    rewards: [{ type: 'increase-server-capacity', mode: 'flat', amount: 15 }],
  },
  {
    id: 'research-automation',
    label: '연구 자동화 도구',
    phase: 'foundation',
    branch: 'trust',
    costContentId: 'research/research-automation',
    requiredResearchPoints: researchPointsFor(4, 2.5),
    prerequisiteIds: ['open-research-network'],
    rewards: [{ type: 'increase-research-power', amount: 3 }],
  },
  {
    id: 'compute-scaling-policy',
    label: '연산 확장 정책',
    phase: 'foundation',
    branch: 'scale',
    costContentId: 'research/compute-scaling-policy',
    requiredResearchPoints: researchPointsFor(4, 2.5),
    prerequisiteIds: ['hardware-virtualization'],
    rewards: [{ type: 'increase-server-capacity', mode: 'percent', amount: 20 }],
  },
  {
    id: 'compact-representation',
    label: '압축 토큰 표현',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/compact-representation',
    requiredResearchPoints: researchPointsFor(5, 4),
    prerequisiteIds: ['scaling-foundations'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/compact-embedding' }],
  },
  {
    id: 'curated-training-data',
    label: '고품질 데이터 큐레이션',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/curated-training-data',
    requiredResearchPoints: researchPointsFor(5, 4),
    prerequisiteIds: ['scaling-foundations'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/curated-embedding' }],
  },
  {
    id: 'long-context',
    label: '장문 컨텍스트',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/long-context',
    requiredResearchPoints: researchPointsFor(5, 4),
    prerequisiteIds: ['scaling-foundations'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/long-context-embedding' }],
  },
  {
    id: 'starter-input-mastery',
    label: '기초 입력 표현 숙련',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/starter-input-mastery',
    requiredResearchPoints: researchPointsFor(5, 2.5),
    prerequisiteIds: ['burst-capacity-planning'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-input', enhancementId: 'starter-input-mastery' }],
  },
  {
    id: 'starter-core-mastery',
    label: '기초 코어 숙련',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/starter-core-mastery',
    requiredResearchPoints: researchPointsFor(5, 2.5),
    prerequisiteIds: ['research-automation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-core', enhancementId: 'starter-core-mastery' }],
  },
  {
    id: 'compact-inference',
    label: '경량 추론 아키텍처',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/compact-inference',
    requiredResearchPoints: researchPointsFor(6, 4.25),
    prerequisiteIds: ['compact-representation'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/compact-transformer' }],
  },
  {
    id: 'human-feedback-alignment',
    label: '인간 피드백 정렬',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/human-feedback-alignment',
    requiredResearchPoints: researchPointsFor(6, 4.25),
    prerequisiteIds: ['curated-training-data'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/aligned-transformer' }],
  },
  {
    id: 'transformer-scaling',
    label: 'Transformer 확장',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/transformer-scaling',
    requiredResearchPoints: researchPointsFor(6, 4.25),
    prerequisiteIds: ['long-context'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/transformer-core' }],
  },
  {
    id: 'compact-token-packing',
    label: '압축 토큰 패킹',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/compact-token-packing',
    requiredResearchPoints: researchPointsFor(6, 2.5),
    prerequisiteIds: ['compact-representation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/compact-embedding', enhancementId: 'compact-token-packing' }],
  },
  {
    id: 'curated-data-deduplication',
    label: '정제 데이터 중복 제거',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/curated-data-deduplication',
    requiredResearchPoints: researchPointsFor(6, 2.5),
    prerequisiteIds: ['curated-training-data'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/curated-embedding', enhancementId: 'curated-data-deduplication' }],
  },
  {
    id: 'fast-generation',
    label: '고속 생성 경로',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/fast-generation',
    requiredResearchPoints: researchPointsFor(7, 4.5),
    prerequisiteIds: ['compact-inference'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/fast-decoder' }],
  },
  {
    id: 'trustworthy-service',
    label: '검증 가능한 서비스',
    phase: 'growth',
    branch: 'trust',
    costContentId: 'research/trustworthy-service',
    requiredResearchPoints: researchPointsFor(7, 4.5),
    prerequisiteIds: ['human-feedback-alignment'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/verified-decoder' }],
  },
  {
    id: 'autonomous-reasoning',
    label: '자율 추론',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/autonomous-reasoning',
    requiredResearchPoints: researchPointsFor(7, 4.5),
    prerequisiteIds: ['transformer-scaling'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/reasoning-decoder' }],
  },
  {
    id: 'positional-interpolation',
    label: '위치 표현 보간',
    phase: 'growth',
    branch: 'scale',
    costContentId: 'research/positional-interpolation',
    requiredResearchPoints: researchPointsFor(7, 2.5),
    prerequisiteIds: ['transformer-scaling'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/long-context-embedding', enhancementId: 'positional-interpolation' }],
  },
  {
    id: 'kernel-fusion',
    label: '추론 커널 융합',
    phase: 'growth',
    branch: 'efficiency',
    costContentId: 'research/kernel-fusion',
    requiredResearchPoints: researchPointsFor(8, 4.75),
    prerequisiteIds: ['fast-generation', 'trustworthy-service'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'kernel-fusion' }],
  },
  {
    id: 'kv-cache-architecture',
    label: 'KV 캐시 아키텍처',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/kv-cache-architecture',
    requiredResearchPoints: researchPointsFor(8, 4),
    prerequisiteIds: ['fast-generation'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/kv-cache' }],
  },
  {
    id: 'retrieval-grounding',
    label: '검색 기반 생성',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/retrieval-grounding',
    requiredResearchPoints: researchPointsFor(8, 4),
    prerequisiteIds: ['trustworthy-service'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/retrieval-grounding' }],
  },
  {
    id: 'context-extension',
    label: '문맥 확장 기법',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/context-extension',
    requiredResearchPoints: researchPointsFor(8, 4),
    prerequisiteIds: ['autonomous-reasoning'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/context-extension' }],
  },
  {
    id: 'preference-regularization',
    label: '선호 정규화',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/preference-regularization',
    requiredResearchPoints: researchPointsFor(8, 2.5),
    prerequisiteIds: ['trustworthy-service'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/aligned-transformer', enhancementId: 'preference-regularization' }],
  },
  {
    id: 'attention-sharding',
    label: '어텐션 샤딩',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/attention-sharding',
    requiredResearchPoints: researchPointsFor(8, 4.75),
    prerequisiteIds: ['autonomous-reasoning', 'trustworthy-service'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/transformer-core', enhancementId: 'attention-sharding' }],
  },
  {
    id: 'quantized-serving',
    label: '정밀도 양자화',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/quantized-serving',
    requiredResearchPoints: researchPointsFor(9, 4.5),
    prerequisiteIds: ['kv-cache-architecture'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/int8-quantization' }],
  },
  {
    id: 'constitutional-alignment',
    label: '원칙 기반 정렬',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/constitutional-alignment',
    requiredResearchPoints: researchPointsFor(9, 4.5),
    prerequisiteIds: ['retrieval-grounding'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/constitutional-guardrails' }],
  },
  {
    id: 'multimodal-reasoning',
    label: '멀티모달 추론',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/multimodal-reasoning',
    requiredResearchPoints: researchPointsFor(9, 4.5),
    prerequisiteIds: ['context-extension'],
    rewards: [{ type: 'unlock-content', contentId: 'model-block/multimodal-adapter' }],
  },
  {
    id: 'speculative-draft-policy',
    label: '추측 초안 정책',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/speculative-draft-policy',
    requiredResearchPoints: researchPointsFor(9, 4.25),
    prerequisiteIds: ['kernel-fusion'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/fast-decoder', enhancementId: 'speculative-draft-policy' }],
  },
  {
    id: 'candidate-reranking',
    label: '응답 후보 재정렬',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/candidate-reranking',
    requiredResearchPoints: researchPointsFor(9, 2.5),
    prerequisiteIds: ['retrieval-grounding'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/verified-decoder', enhancementId: 'candidate-reranking' }],
  },
  {
    id: 'production-optimization',
    label: '프로덕션 코어 최적화',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/production-optimization',
    requiredResearchPoints: researchPointsFor(10, 4),
    prerequisiteIds: ['speculative-draft-policy'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-core-optimization' }],
  },
  {
    id: 'alignment-evaluation',
    label: '정렬 코어 평가',
    phase: 'survival',
    branch: 'trust',
    costContentId: 'research/alignment-evaluation',
    requiredResearchPoints: researchPointsFor(10, 1.5),
    prerequisiteIds: ['constitutional-alignment'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/aligned-transformer', enhancementId: 'alignment-core-evaluation' }],
  },
  {
    id: 'sparse-computation',
    label: '희소 연산 경로',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/sparse-computation',
    requiredResearchPoints: researchPointsFor(10, 4),
    prerequisiteIds: ['deliberation-budgeting'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/transformer-core', enhancementId: 'sparse-computation' }],
  },
  {
    id: 'deliberation-budgeting',
    label: '숙고 예산 제어',
    phase: 'survival',
    branch: 'scale',
    costContentId: 'research/deliberation-budgeting',
    requiredResearchPoints: researchPointsFor(9, 4.25),
    prerequisiteIds: ['attention-sharding'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/reasoning-decoder', enhancementId: 'deliberation-budgeting' }],
  },
  {
    id: 'paged-kv-memory',
    label: '페이지드 KV 메모리',
    phase: 'survival',
    branch: 'efficiency',
    costContentId: 'research/paged-kv-memory',
    requiredResearchPoints: researchPointsFor(10, 2.5),
    prerequisiteIds: ['quantized-serving'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/kv-cache', enhancementId: 'paged-kv-memory' }],
  },
  {
    id: 'latency-engineering',
    label: '지연 시간 공학',
    phase: 'maturity',
    branch: 'efficiency',
    costContentId: 'research/latency-engineering',
    requiredResearchPoints: researchPointsFor(11, 1.5),
    prerequisiteIds: ['production-optimization'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/fast-decoder', enhancementId: 'latency-control' }],
  },
  {
    id: 'verified-generation',
    label: '검증 생성 제어',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/verified-generation',
    requiredResearchPoints: researchPointsFor(11, 1.5),
    prerequisiteIds: ['alignment-evaluation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/verified-decoder', enhancementId: 'verified-generation-control' }],
  },
  {
    id: 'reasoning-verification',
    label: '추론 경로 검증',
    phase: 'maturity',
    branch: 'cross',
    costContentId: 'research/reasoning-verification',
    requiredResearchPoints: researchPointsFor(11, 3.5),
    prerequisiteIds: ['production-optimization', 'sparse-computation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/reasoning-decoder', enhancementId: 'reasoning-verification' }],
  },
  {
    id: 'retrieval-reranking',
    label: '검색 근거 재정렬',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/retrieval-reranking',
    requiredResearchPoints: researchPointsFor(11, 2.5),
    prerequisiteIds: ['alignment-evaluation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/retrieval-grounding', enhancementId: 'retrieval-reranking' }],
  },
  {
    id: 'sliding-window-attention',
    label: '슬라이딩 윈도 어텐션',
    phase: 'maturity',
    branch: 'scale',
    costContentId: 'research/sliding-window-attention',
    requiredResearchPoints: researchPointsFor(11, 2.5),
    prerequisiteIds: ['sparse-computation', 'context-extension'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/context-extension', enhancementId: 'sliding-window-attention' }],
  },
  {
    id: 'efficient-infrastructure',
    label: '효율 인프라 표준화',
    phase: 'maturity',
    branch: 'efficiency',
    costContentId: 'research/efficient-infrastructure',
    requiredResearchPoints: researchPointsFor(12, 3.2),
    prerequisiteIds: ['reasoning-verification'],
    rewards: [
      { type: 'increase-server-capacity', mode: 'flat', amount: 5 },
      { type: 'increase-server-capacity', mode: 'percent', amount: 20 },
    ],
  },
  {
    id: 'trust-research-network',
    label: '신뢰 연구 네트워크',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/trust-research-network',
    requiredResearchPoints: researchPointsFor(12, 3.2),
    prerequisiteIds: ['reasoning-verification'],
    rewards: [{ type: 'increase-research-power', amount: 2 }],
  },
  {
    id: 'frontier-infrastructure',
    label: '프런티어 연산 기반',
    phase: 'maturity',
    branch: 'scale',
    costContentId: 'research/frontier-infrastructure',
    requiredResearchPoints: researchPointsFor(12, 3.2),
    prerequisiteIds: ['reasoning-verification'],
    rewards: [
      { type: 'increase-server-capacity', mode: 'flat', amount: 10 },
      { type: 'increase-server-capacity', mode: 'percent', amount: 20 },
    ],
  },
  {
    id: 'quantization-calibration',
    label: '양자화 보정',
    phase: 'maturity',
    branch: 'efficiency',
    costContentId: 'research/quantization-calibration',
    requiredResearchPoints: researchPointsFor(12, 2.5),
    prerequisiteIds: ['latency-engineering', 'quantized-serving'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/int8-quantization', enhancementId: 'quantization-calibration' }],
  },
  {
    id: 'policy-critique-loop',
    label: '정책 비평 루프',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/policy-critique-loop',
    requiredResearchPoints: researchPointsFor(12, 2.5),
    prerequisiteIds: ['verified-generation'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/constitutional-guardrails', enhancementId: 'policy-critique-loop' }],
  },
  {
    id: 'production-mastery',
    label: '프로덕션 시스템 수렴',
    phase: 'maturity',
    branch: 'convergence',
    costContentId: 'research/production-mastery',
    requiredResearchPoints: researchPointsFor(13, 2.95),
    prerequisiteIds: ['efficient-infrastructure', 'trust-research-network'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/compact-embedding', enhancementId: 'production-input-mastery' },
      { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-core-mastery' },
      { type: 'enhance-content', contentId: 'model-block/fast-decoder', enhancementId: 'production-output-mastery' },
    ],
  },
  {
    id: 'alignment-mastery',
    label: '신뢰 시스템 수렴',
    phase: 'maturity',
    branch: 'trust',
    costContentId: 'research/alignment-mastery',
    requiredResearchPoints: researchPointsFor(13, 2),
    prerequisiteIds: ['trust-research-network'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/curated-embedding', enhancementId: 'alignment-input-mastery' },
      { type: 'enhance-content', contentId: 'model-block/aligned-transformer', enhancementId: 'alignment-core-mastery' },
      { type: 'enhance-content', contentId: 'model-block/verified-decoder', enhancementId: 'alignment-output-mastery' },
    ],
  },
  {
    id: 'intelligence-mastery',
    label: '지능 시스템 수렴',
    phase: 'maturity',
    branch: 'convergence',
    costContentId: 'research/intelligence-mastery',
    requiredResearchPoints: researchPointsFor(13, 2.95),
    prerequisiteIds: ['trust-research-network', 'frontier-infrastructure'],
    rewards: [
      { type: 'enhance-content', contentId: 'model-block/long-context-embedding', enhancementId: 'intelligence-input-mastery' },
      { type: 'enhance-content', contentId: 'model-block/transformer-core', enhancementId: 'intelligence-core-mastery' },
      { type: 'enhance-content', contentId: 'model-block/reasoning-decoder', enhancementId: 'intelligence-output-mastery' },
    ],
  },
  {
    id: 'modality-alignment',
    label: '모달리티 정렬',
    phase: 'maturity',
    branch: 'scale',
    costContentId: 'research/modality-alignment',
    requiredResearchPoints: researchPointsFor(13, 2.5),
    prerequisiteIds: ['frontier-infrastructure', 'multimodal-reasoning'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/multimodal-adapter', enhancementId: 'modality-alignment' }],
  },
  {
    id: 'starter-output-mastery',
    label: '기초 출력 완성',
    phase: 'maturity',
    branch: 'cross',
    costContentId: 'research/starter-output-mastery',
    requiredResearchPoints: researchPointsFor(13, 2.5),
    prerequisiteIds: ['efficient-infrastructure', 'trust-research-network', 'frontier-infrastructure'],
    rewards: [{ type: 'enhance-content', contentId: 'model-block/starter-output', enhancementId: 'starter-output-mastery' }],
  },
  {
    id: 'singularity',
    label: '특이점',
    description: '축적된 연구가 하나로 수렴하며, 인간의 예측과 통제를 넘어서는 새로운 지능의 경계에 다가갑니다.',
    hideRewardsInUi: true,
    phase: 'singularity',
    branch: 'singularity',
    costContentId: 'research/singularity',
    requiredResearchPoints: researchPointsFor(14, 10),
    prerequisiteIds: ['production-mastery', 'intelligence-mastery'],
    rewards: [],
    completionEffect: { type: 'start-game-ending', ending: 'singularity' },
  },
] as const satisfies readonly InitialResearchDefinition[];

export const INITIAL_RESEARCH_CATALOG = createResearchCatalog(INITIAL_RESEARCH_DEFINITIONS, INITIAL_COST_CATALOG);

/** Research furniture; footprint, price, range, and bonuses are data, not rules. */
export const INITIAL_WORKFORCE_FURNITURE: readonly InventoryItemDefinition[] = [
  { id: 'research-seat', label: '연구 좌석', kind: 'furniture', visualKey: 'research-seat', render: { color: 0x527b9a, height: 14 }, purchaseCostContentId: 'furniture/research-seat', resaleValue: 150, footprint: { width: 2, height: 2 }, workforceEffect: { type: 'research-seat' } },
  { id: 'sofa', label: '소파', kind: 'furniture', visualKey: 'sofa', render: { color: 0x6e945d, height: 20 }, purchaseCostContentId: 'furniture/sofa', resaleValue: 350, footprint: { width: 2, height: 2 }, workforceEffect: { type: 'research-bonus', distance: 'euclidean', rangeTiles: 2, researchPowerBonus: 1 } },
  { id: 'coffee-machine', label: '커피 머신', kind: 'furniture', visualKey: 'coffee-machine', render: { color: 0x8d6f42, height: 20 }, purchaseCostContentId: 'furniture/coffee-machine', resaleValue: 250, footprint: { width: 1, height: 1 }, workforceEffect: { type: 'research-bonus', distance: 'euclidean', rangeTiles: 1, researchPowerBonus: 1 } },
];

/** Facility-space gradients stay independently named even when two office sizes share one concept. */
export const INITIAL_FACILITY_BACKGROUND_GRADIENTS = Object.freeze({
  home: Object.freeze({ topLeft: 0x244b55, topRight: 0x3f6f4c, bottomLeft: 0x6d4732, bottomRight: 0x9a6137 }),
  modernWhiteOffice: Object.freeze({ topLeft: 0xdce7eb, topRight: 0xf3f7f8, bottomLeft: 0xaebfc8, bottomRight: 0xd8e2e6 }),
  sealedWhiteDataCenter: Object.freeze({ topLeft: 0xbfcbd0, topRight: 0xdbe4e7, bottomLeft: 0x7f929b, bottomRight: 0xaebec5 }),
  oceanFacility: Object.freeze({ topLeft: 0x102d38, topRight: 0x155061, bottomLeft: 0x173c4c, bottomRight: 0x247784 }),
  solarSpace: Object.freeze({ topLeft: 0x070b1c, topRight: 0x5b2f1d, bottomLeft: 0x101936, bottomRight: 0xe28b35 }),
});

/** Development fallback geometry for non-purchasable facility fixtures. */
export const INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID = Object.freeze({
  'data-center-hvac': Object.freeze({ color: 0xe8eef2, height: 36 }),
  'data-center-vent': Object.freeze({ color: 0xc7d2d8, height: 12 }),
  'ocean-support-column': Object.freeze({ color: 0x347789, height: 48 }),
});

/**
 * Facility and equipment tiers for the playable management
 * screen. Floor layout, costs, rent, footprints and visual keys all remain
 * content data so balancing and new offices do not require rule changes.
 */
export const INITIAL_FACILITY_CATALOG: FacilityCatalog = createFacilityCatalog({
  facilities: [
    { id: 'home', label: '가정 사무실', visualKey: 'home', selectorIcon: 'home-office', backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.home, ambientEffect: 'window-morning-light', monthlyRent: 0, floorTiles: rectangularTiles(6, 5) },
    { id: 'starter-office', label: '스타터 사무실', visualKey: 'starter-office', selectorIcon: 'city-office', backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.modernWhiteOffice, monthlyRent: 250, contractCostContentId: 'facility/starter-office', floorTiles: rectangularTiles(10, 8) },
    { id: 'expansion-office', label: '일반 사무실', visualKey: 'expansion-office', selectorIcon: 'expanding-office', backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.modernWhiteOffice, monthlyRent: 850, contractCostContentId: 'facility/expansion-office', floorTiles: rectangularTiles(14, 10) },
    {
      id: 'data-center', label: '도심 데이터센터', visualKey: 'data-center', selectorIcon: 'data-center',
      backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.sealedWhiteDataCenter,
      serverCapacityPercentBonus: 10, monthlyRent: 2_200, contractCostContentId: 'facility/data-center',
      floorTiles: rectangularTiles(16, 12),
      fixedFixtures: [
        { itemId: 'data-center-hvac-left', definitionId: 'data-center-hvac', origin: { x: 1, y: 0 }, orientation: 'o000' },
        { itemId: 'data-center-hvac-right', definitionId: 'data-center-hvac', origin: { x: 13, y: 0 }, orientation: 'o000' },
        { itemId: 'data-center-vent-west-upper', definitionId: 'data-center-vent', origin: { x: 0, y: 4 }, orientation: 'o000' },
        { itemId: 'data-center-vent-west-lower', definitionId: 'data-center-vent', origin: { x: 0, y: 8 }, orientation: 'o000' },
        { itemId: 'data-center-vent-north-left', definitionId: 'data-center-vent', origin: { x: 5, y: 0 }, orientation: 'o000' },
        { itemId: 'data-center-vent-north-right', definitionId: 'data-center-vent', origin: { x: 10, y: 0 }, orientation: 'o000' },
      ],
    },
    {
      id: 'ocean-facility', label: '해양 연구 시설', visualKey: 'ocean-facility', selectorIcon: 'ocean-research',
      backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.oceanFacility,
      serverCapacityPercentBonus: 20, monthlyRent: 5_000, contractCostContentId: 'facility/ocean-facility',
      floorTiles: rectangularTiles(20, 14),
      fixedFixtures: [
        { itemId: 'ocean-support-column-north-west', definitionId: 'ocean-support-column', origin: { x: 3, y: 3 }, orientation: 'o000' },
        { itemId: 'ocean-support-column-north-east', definitionId: 'ocean-support-column', origin: { x: 16, y: 3 }, orientation: 'o000' },
        { itemId: 'ocean-support-column-south-west', definitionId: 'ocean-support-column', origin: { x: 3, y: 10 }, orientation: 'o000' },
        { itemId: 'ocean-support-column-south-east', definitionId: 'ocean-support-column', origin: { x: 16, y: 10 }, orientation: 'o000' },
      ],
    },
    { id: 'space-facility', label: '우주 연산 시설', visualKey: 'space-facility', selectorIcon: 'space-compute', backgroundGradient: INITIAL_FACILITY_BACKGROUND_GRADIENTS.solarSpace, ambientEffect: 'space-starfield', serverCapacityPercentBonus: 30, monthlyRent: 10_000, contractCostContentId: 'facility/space-facility', floorTiles: rectangularTiles(24, 16) },
  ],
  inventoryItems: [
    { id: 'personal-pc-desk', label: '개인 PC 책상', kind: 'furniture', visualKey: 'personal-pc-desk', render: { color: 0x8a684b, height: 18 }, footprint: { width: 2, height: 2 }, fixtureRole: 'founder-workstation' },
    ...INITIAL_WORKFORCE_FURNITURE,
    { id: 'data-center-hvac', label: '항온항습기', kind: 'furniture', visualKey: 'data-center-hvac', render: INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID['data-center-hvac'], footprint: { width: 2, height: 1 } },
    { id: 'data-center-vent', label: '벤트', kind: 'furniture', visualKey: 'data-center-vent', render: INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID['data-center-vent'], footprint: { width: 1, height: 1 } },
    { id: 'ocean-support-column', label: '해양 지지 기둥', kind: 'furniture', visualKey: 'ocean-support-column', render: INITIAL_FIXED_FIXTURE_RENDER_BY_DEFINITION_ID['ocean-support-column'], footprint: { width: 1, height: 1 } },
    { id: 'compact-rack', label: '컴팩트 랙', kind: 'server-rack', visualKey: 'compact-rack', render: { color: 0x6f7f8f, height: 30 }, purchaseCostContentId: 'equipment/compact-rack', resaleValue: 150, footprint: { width: 1, height: 1 } },
    { id: 'basic-rack', label: '기본 랙', kind: 'server-rack', visualKey: 'basic-rack', render: { color: 0x8d6f42, height: 30 }, purchaseCostContentId: 'equipment/basic-rack', resaleValue: 200, footprint: { width: 2, height: 1 } },
    { id: 'expansion-rack', label: '확장 랙', kind: 'server-rack', visualKey: 'expansion-rack', render: { color: 0x5a6878, height: 30 }, purchaseCostContentId: 'equipment/expansion-rack', resaleValue: 1_500, footprint: { width: 2, height: 2 } },
    { id: 'high-density-rack', label: '하이퍼덴스 랙', kind: 'server-rack', visualKey: 'high-density-rack', render: { color: 0x44566a, height: 34 }, purchaseCostContentId: 'equipment/high-density-rack', resaleValue: 4_000, footprint: { width: 2, height: 2 } },
    { id: 'efficient-server', label: '고효율 서버', kind: 'server', visualKey: 'efficient-server', purchaseCostContentId: 'equipment/efficient-server', resaleValue: 425 },
    { id: 'basic-server', label: '기본 서버', kind: 'server', visualKey: 'basic-server', purchaseCostContentId: 'equipment/basic-server', resaleValue: 450 },
    { id: 'compute-server', label: '컴퓨트 서버', kind: 'server', visualKey: 'compute-server', purchaseCostContentId: 'equipment/compute-server', resaleValue: 900 },
    { id: 'efficient-server-v2', label: '고효율 서버 II', kind: 'server', visualKey: 'efficient-server-v2', purchaseCostContentId: 'equipment/efficient-server-v2', resaleValue: 1_000 },
    { id: 'efficient-server-v3', label: '고효율 서버 III', kind: 'server', visualKey: 'efficient-server-v3', purchaseCostContentId: 'equipment/efficient-server-v3', resaleValue: 3_250 },
    { id: 'balanced-server-v2', label: '균형 서버 II', kind: 'server', visualKey: 'balanced-server-v2', purchaseCostContentId: 'equipment/balanced-server-v2', resaleValue: 1_400 },
    { id: 'balanced-server-v3', label: '균형 서버 III', kind: 'server', visualKey: 'balanced-server-v3', purchaseCostContentId: 'equipment/balanced-server-v3', resaleValue: 4_500 },
    { id: 'compute-server-v2', label: '고밀도 서버 II', kind: 'server', visualKey: 'compute-server-v2', purchaseCostContentId: 'equipment/compute-server-v2', resaleValue: 3_000 },
    { id: 'compute-server-v3', label: '랙스케일 AI 시스템', kind: 'server', visualKey: 'compute-server-v3', purchaseCostContentId: 'equipment/compute-server-v3', resaleValue: 10_000 },
  ],
}, INITIAL_COST_CATALOG);

/** Server tiers. Capacity, U demand, and power cost are data. */
export const INITIAL_SERVER_CATALOG: ServerCatalog = createServerCatalog({
  personalPcCapacityPerDay: 15,
  racks: [
    { definitionId: 'compact-rack', totalU: 6 },
    { definitionId: 'basic-rack', totalU: 12 },
    { definitionId: 'expansion-rack', totalU: 36 },
    { definitionId: 'high-density-rack', totalU: 60, installationBayCapacityU: 30, monthlyElectricityDiscountPercent: 20 },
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
  founder: { id: FOUNDER_PERSON_ID, role: 'founder' },
  startingEquipment: [{ id: 'personal-pc', type: 'personal-pc', facilityId: 'home', sellable: false }],
  startingPlacedItems: [
    { itemId: 'home-personal-pc-desk', definitionId: 'personal-pc-desk', facilityId: 'home', origin: { x: 0, y: 0 }, orientation: 'o000', placementPolicy: 'fixed' },
    { itemId: 'home-compact-rack', definitionId: 'compact-rack', facilityId: 'home', origin: { x: 0, y: 2 }, orientation: 'o000', placementPolicy: 'fixed' },
  ],
} as const;

export const INITIAL_TUTORIAL_DEFINITION = createTutorialDefinition({
  startDelayMilliseconds: 2_500,
  basicResearchId: 'tutorial-basic',
  nextResearchId: 'data-foundations',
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
        bodyVariants: [
          'AI 업무 활용 챌린지가 빠르게 퍼지고 있습니다. API 요청이 당분간 크게 늘어날 전망입니다.',
          '업무 자동화 사례를 공유하는 게시물이 연이어 화제가 되고 있습니다. 관련 서비스 이용이 빠르게 늘고 있습니다.',
          '기업과 프리랜서 사이에서 AI 도구 활용이 새로운 유행으로 번지고 있습니다. 단기적인 요청 급증이 예상됩니다.',
        ],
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
        bodyVariants: [
          'AI 서비스 사용을 잠시 줄이자는 움직임이 확산 중입니다. 관련 요청이 당분간 감소할 전망입니다.',
          '알림과 생성형 서비스 사용 시간을 줄이는 캠페인이 주목받고 있습니다. 당분간 이용량이 잦아들 것으로 보입니다.',
          '온라인 피로를 줄이려는 이용자들이 AI 도구 사용을 쉬어가고 있습니다. 관련 시장 수요가 잠시 둔화하고 있습니다.',
        ],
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
  customerSocialReviewCatalog: INITIAL_CUSTOMER_SOCIAL_REVIEW_CATALOG,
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
