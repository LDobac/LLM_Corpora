import { describe, expect, it } from 'vitest';
import { INITIAL_MODEL_BLOCK_CATALOG } from '../content/InitialGameContent';
import type { ResearchTreeDisplayItem } from '../domain/Research';
import { createResearchRewardLabel, createResearchRewardPresentation, createResearchTreeRewardLabels } from './ResearchRewardPresentation';

describe('research reward presentation', () => {
  it('projects an unlocked model block as a player-facing label with its direct stats', () => {
    const label = createResearchRewardLabel(
      { type: 'unlock-content', contentId: 'model-block/starter-input' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '기초 모델 구성',
    );

    expect(label).toBe('기초 토큰 표현 해금 (품질 +1 · 문맥 +1)');
    expect(label).not.toContain('model-block/');
  });

  it('separates a reward title from direct model stat changes for visual emphasis', () => {
    expect(createResearchRewardPresentation(
      { type: 'unlock-content', contentId: 'model-block/starter-input' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '기초 모델 구성',
    )).toEqual({
      kind: 'unlock',
      kindLabel: '해금',
      title: '기초 토큰 표현 해금',
      statChanges: [
        { label: '품질', value: '+1' },
        { label: '문맥', value: '+1' },
      ],
    });
  });

  it('projects every reward type with a semantic kind and a short player-facing kind label', () => {
    const presentations = [
      createResearchRewardPresentation(
        { type: 'unlock-content', contentId: 'model-block/starter-input' },
        INITIAL_MODEL_BLOCK_CATALOG,
        '기초 모델 구성',
      ),
      createResearchRewardPresentation(
        { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-core-mastery' },
        INITIAL_MODEL_BLOCK_CATALOG,
        '프로덕션 시스템 수렴',
      ),
      createResearchRewardPresentation(
        { type: 'increase-research-power', amount: 2 },
        INITIAL_MODEL_BLOCK_CATALOG,
        '연구 조직 확장',
      ),
      createResearchRewardPresentation(
        { type: 'increase-server-capacity', mode: 'percent', amount: 10 },
        INITIAL_MODEL_BLOCK_CATALOG,
        '서버 효율화',
      ),
    ];

    expect(presentations.map(({ kind, kindLabel }) => ({ kind, kindLabel }))).toEqual([
      { kind: 'unlock', kindLabel: '해금' },
      { kind: 'enhancement', kindLabel: '강화' },
      { kind: 'research-power', kindLabel: '연구력' },
      { kind: 'server-capacity', kindLabel: '서버' },
    ]);
  });

  it('projects an enhancement as its research name and exact stat deltas', () => {
    const label = createResearchRewardLabel(
      { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-core-mastery' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '프로덕션 시스템 수렴',
    );

    expect(label).toBe('경량 Transformer · 프로덕션 시스템 수렴 강화 (품질 +1 · 생성 속도 +1)');
    expect(label).not.toContain('model-block/');
    expect(label).not.toContain('production-core-mastery');
  });

  it('rejects missing model block and enhancement references instead of hiding them as generic rewards', () => {
    expect(() => createResearchRewardPresentation(
      { type: 'enhance-content', contentId: 'model-block/missing', enhancementId: 'missing' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '잘못된 연구',
    )).toThrow("Unknown enhanced model content 'model-block/missing'.");

    expect(() => createResearchRewardPresentation(
      { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'missing' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '잘못된 연구',
    )).toThrow("Unknown model enhancement 'model-block/compact-transformer:missing'.");
  });

  it('derives main-block gateway emphasis from catalog data instead of research ids', () => {
    const tree: readonly ResearchTreeDisplayItem[] = [
      {
        id: 'renamed-main-gateway',
        label: '새 주력 모델',
        status: 'available',
        costContentId: 'research/renamed-main-gateway',
        cost: 100,
        requiredResearchPoints: 20,
        prerequisiteIds: [],
        rewards: [{ type: 'unlock-content', contentId: 'model-block/compact-transformer' }],
      },
      {
        id: 'supporting-upgrade',
        label: '보조 연구',
        status: 'locked',
        costContentId: 'research/supporting-upgrade',
        cost: 100,
        requiredResearchPoints: 20,
        prerequisiteIds: ['renamed-main-gateway'],
        rewards: [
          { type: 'unlock-content', contentId: 'model-block/kv-cache' },
          { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-core-mastery' },
        ],
      },
    ];

    const projected = createResearchTreeRewardLabels(tree, INITIAL_MODEL_BLOCK_CATALOG);

    expect(projected.map(({ id, unlocksMainBlock }) => ({ id, unlocksMainBlock }))).toEqual([
      { id: 'renamed-main-gateway', unlocksMainBlock: true },
      { id: 'supporting-upgrade', unlocksMainBlock: false },
    ]);
    expect(projected[0]?.rewardPresentations[0]).toEqual({
      kind: 'unlock',
      kindLabel: '해금',
      title: '경량 Transformer 해금',
      statChanges: [
        { label: '품질', value: '+2' },
        { label: '환각률', value: '+1' },
        { label: '생성 속도', value: '+3' },
        { label: '문맥', value: '-1' },
      ],
    });
    expect(projected.every((node) => Array.isArray(node.rewardPresentations))).toBe(true);
  });
});
