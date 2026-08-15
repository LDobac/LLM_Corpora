import { describe, expect, it } from 'vitest';
import { INITIAL_MODEL_BLOCK_CATALOG } from '../content/InitialGameContent';
import { createResearchRewardLabel } from './ResearchRewardPresentation';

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

  it('projects an enhancement as its research name and exact stat deltas', () => {
    const label = createResearchRewardLabel(
      { type: 'enhance-content', contentId: 'model-block/compact-transformer', enhancementId: 'production-mastery' },
      INITIAL_MODEL_BLOCK_CATALOG,
      '프로덕션 시스템 수렴',
    );

    expect(label).toBe('경량 Transformer · 프로덕션 시스템 수렴 강화 (품질 +1 · 생성 속도 +2 · 서버 부담 -0.25)');
    expect(label).not.toContain('model-block/');
    expect(label).not.toContain('production-mastery');
  });
});
