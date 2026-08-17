import type { ModelBlockCatalog, ModelBlockStats } from '../domain/ModelGraph';
import type { ResearchReward, ResearchTreeDisplayItem } from '../domain/Research';

export interface ResearchTreeDisplayItemWithRewards extends ResearchTreeDisplayItem {
  /** Fully player-facing reward copy. UI must not format catalog identifiers itself. */
  readonly rewardLabels: readonly string[];
  /** Derived from the rewarded catalog entry so UI emphasis never depends on research ids. */
  readonly unlocksMainBlock: boolean;
}

const STAT_LABELS: readonly [keyof ModelBlockStats, string][] = [
  ['quality', '품질'],
  ['hallucinationRate', '환각률'],
  ['generationSpeed', '생성 속도'],
  ['contextWindow', '문맥'],
  ['serverLoad', '서버 부담'],
];

export function createResearchRewardLabel(
  reward: ResearchReward,
  modelCatalog: ModelBlockCatalog,
  researchLabel: string,
): string {
  if (reward.type === 'increase-server-capacity') {
    return `서버 용량 +${formatNumber(reward.amount)}${reward.mode === 'percent' ? '%' : '/일'}`;
  }
  if (reward.type === 'increase-research-power') return `회사 연구력 +${formatNumber(reward.amount)}`;

  const block = Object.values(modelCatalog.blocksById).find((item) => item.contentId === reward.contentId);
  if (block === undefined) return reward.type === 'unlock-content' ? '신규 콘텐츠 해금' : `${researchLabel} 강화`;
  if (reward.type === 'unlock-content') return `${block.label} 해금${formatStatChanges(block.stats)}`;

  const changes = block.enhancementStatsById?.[reward.enhancementId];
  return `${block.label} · ${researchLabel} 강화${changes === undefined ? '' : formatStatChanges(changes)}`;
}

export function createResearchTreeRewardLabels(
  tree: readonly ResearchTreeDisplayItem[],
  modelCatalog: ModelBlockCatalog,
): readonly ResearchTreeDisplayItemWithRewards[] {
  const blocksByContentId = new Map(
    Object.values(modelCatalog.blocksById).map((block) => [block.contentId, block]),
  );
  return tree.map((node) => ({
    ...node,
    rewardLabels: node.rewards.map((reward) => createResearchRewardLabel(reward, modelCatalog, node.label)),
    unlocksMainBlock: node.rewards.some((reward) => (
      reward.type === 'unlock-content'
      && blocksByContentId.get(reward.contentId)?.kind === 'main'
    )),
  }));
}

function formatStatChanges(stats: ModelBlockStats): string {
  const changes = STAT_LABELS.flatMap(([key, label]) => {
    const value = stats[key];
    return value === 0 ? [] : [`${label} ${value > 0 ? '+' : ''}${formatNumber(value)}`];
  });
  return changes.length === 0 ? '' : ` (${changes.join(' · ')})`;
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
