import type { ModelBlockCatalog, ModelBlockStats } from '../domain/ModelGraph';
import type { ResearchReward, ResearchTreeDisplayItem } from '../domain/Research';
import { GAME_TEXT } from '../content/GameText';

export interface ResearchTreeDisplayItemWithRewards extends ResearchTreeDisplayItem {
  /** Fully player-facing reward copy. UI must not format catalog identifiers itself. */
  readonly rewardLabels: readonly string[];
  /** Structured copy lets Phaser emphasize direct model stat changes without parsing text. */
  readonly rewardPresentations: readonly ResearchRewardPresentation[];
  /** Derived from the rewarded catalog entry so UI emphasis never depends on research ids. */
  readonly unlocksMainBlock: boolean;
}

export interface ResearchRewardPresentation {
  readonly title: string;
  readonly statChanges: readonly { readonly label: string; readonly value: string }[];
}

const STAT_LABELS: readonly [keyof ModelBlockStats, string][] = [
  ['quality', GAME_TEXT.research.quality],
  ['hallucinationRate', GAME_TEXT.research.hallucinationRate],
  ['generationSpeed', GAME_TEXT.research.generationSpeed],
  ['contextWindow', GAME_TEXT.research.contextWindow],
];

export function createResearchRewardLabel(
  reward: ResearchReward,
  modelCatalog: ModelBlockCatalog,
  researchLabel: string,
): string {
  const presentation = createResearchRewardPresentation(reward, modelCatalog, researchLabel);
  return presentation.statChanges.length === 0
    ? presentation.title
    : `${presentation.title} (${presentation.statChanges.map(({ label, value }) => `${label} ${value}`).join(' · ')})`;
}

export function createResearchRewardPresentation(
  reward: ResearchReward,
  modelCatalog: ModelBlockCatalog,
  researchLabel: string,
): ResearchRewardPresentation {
  if (reward.type === 'increase-server-capacity') {
    return { title: GAME_TEXT.research.serverCapacityReward(formatNumber(reward.amount), reward.mode === 'percent' ? 'percent' : 'per-day'), statChanges: [] };
  }
  if (reward.type === 'increase-research-power') {
    return { title: GAME_TEXT.research.researchPowerReward(formatNumber(reward.amount)), statChanges: [] };
  }

  const block = Object.values(modelCatalog.blocksById).find((item) => item.contentId === reward.contentId);
  if (block === undefined) {
    if (reward.type === 'unlock-content') {
      return { title: GAME_TEXT.research.newContentUnlock, statChanges: [] };
    }
    throw new Error(`Unknown enhanced model content '${reward.contentId}'.`);
  }
  if (reward.type === 'unlock-content') {
    return { title: GAME_TEXT.research.unlock(block.label), statChanges: createStatChanges(block.stats) };
  }

  const changes = block.enhancementStatsById?.[reward.enhancementId];
  if (changes === undefined) {
    throw new Error(`Unknown model enhancement '${block.contentId}:${reward.enhancementId}'.`);
  }
  return {
    title: GAME_TEXT.research.blockEnhance(block.label, researchLabel),
    statChanges: createStatChanges(changes),
  };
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
    rewardPresentations: node.rewards.map((reward) => createResearchRewardPresentation(reward, modelCatalog, node.label)),
    unlocksMainBlock: node.rewards.some((reward) => (
      reward.type === 'unlock-content'
      && blocksByContentId.get(reward.contentId)?.kind === 'main'
    )),
  }));
}

function createStatChanges(stats: ModelBlockStats): ResearchRewardPresentation['statChanges'] {
  return STAT_LABELS.flatMap(([key, label]) => {
    const value = stats[key];
    return value === 0 ? [] : [{ label, value: `${value > 0 ? '+' : ''}${formatNumber(value)}` }];
  });
}

function formatNumber(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
