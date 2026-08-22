import { describe, expect, it } from 'vitest';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import {
  RESEARCH_COMPLETION_NOTIFICATION_TIMING,
  createSingularityResearchCompletionNotificationPresentation,
  getResearchCompletionNotificationLayout,
  resolveCompletedResearchNotification,
} from './ResearchCompletionNotificationPresentation';
import { UI_LAYER_DEPTH } from './UiLayerDepth';

describe('research completion notification presentation', () => {
  const tree: readonly ResearchTreeDisplayItem[] = [
    {
      id: 'tutorial-basic',
      label: '기초 모델 구성',
      status: 'completed',
      costContentId: 'research/tutorial-basic',
      cost: 100,
      requiredResearchPoints: 10,
      prerequisiteIds: [],
      rewards: [],
    },
    {
      id: 'singularity',
      label: '특이점',
      status: 'available',
      costContentId: 'research/singularity',
      cost: 60_000,
      requiredResearchPoints: 14_400,
      prerequisiteIds: ['tutorial-basic'],
      rewards: [],
    },
  ];

  it('shows a dismissible standard notification for exactly 1.5 seconds when the active research completes', () => {
    expect(resolveCompletedResearchNotification(
      { researchId: 'tutorial-basic', researchLabel: '기초 모델 구성' },
      tree,
    )).toEqual({
      researchId: 'tutorial-basic',
      researchLabel: '기초 모델 구성',
      kind: 'standard',
      title: '연구 완료',
      message: '기초 모델 구성 연구가 완료되었습니다.',
      durationMs: 1_500,
      dismissible: true,
    });
    expect(RESEARCH_COMPLETION_NOTIFICATION_TIMING.standardDurationMs).toBe(1_500);
  });

  it('does not replay completion notices without an active-to-completed transition', () => {
    expect(resolveCompletedResearchNotification(null, tree)).toBeNull();
    expect(resolveCompletedResearchNotification(
      { researchId: 'singularity', researchLabel: '특이점' },
      tree,
    )).toBeNull();
  });

  it('creates a non-dismissible five-second singularity notification', () => {
    expect(createSingularityResearchCompletionNotificationPresentation({
      researchId: 'singularity',
      researchLabel: '특이점',
    })).toEqual({
      researchId: 'singularity',
      researchLabel: '특이점',
      kind: 'singularity',
      title: '특이점 연구 완료',
      message: '엔딩 시퀀스를 준비합니다.',
      durationMs: 5_000,
      dismissible: false,
    });
    expect(RESEARCH_COMPLETION_NOTIFICATION_TIMING.singularityDurationMs).toBe(5_000);
  });

  it('places both variants at the upper center below the status bar', () => {
    expect(getResearchCompletionNotificationLayout(1_280, 'standard')).toEqual({
      centerX: 640,
      top: 82,
      width: 440,
      height: 84,
      depth: UI_LAYER_DEPTH.researchCompletionNotification,
    });
    expect(getResearchCompletionNotificationLayout(1_280, 'singularity')).toEqual({
      centerX: 640,
      top: 82,
      width: 520,
      height: 96,
      depth: UI_LAYER_DEPTH.researchCompletionNotification,
    });
  });
});
