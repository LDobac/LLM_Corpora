import { describe, expect, it } from 'vitest';
import type { ResearchTreeDisplayItem } from '../game/domain/Research';
import {
  RESEARCH_COMPLETION_NOTIFICATION_MOTION,
  RESEARCH_COMPLETION_NOTIFICATION_TIMING,
  createSingularityResearchCompletionNotificationPresentation,
  getResearchCompletionNotificationExitDelay,
  getResearchCompletionNotificationLayout,
  resolveCompletedResearchNotification,
} from './ResearchCompletionNotificationPresentation';
import { UI_LAYER_DEPTH } from './UiLayerDepth';
import uiSceneSource from '../scenes/UIScene.ts?raw';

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

  it('shows a dismissible standard notification for one second when the active research completes', () => {
    expect(resolveCompletedResearchNotification(
      { researchId: 'tutorial-basic', researchLabel: '기초 모델 구성' },
      tree,
    )).toEqual({
      researchId: 'tutorial-basic',
      researchLabel: '기초 모델 구성',
      kind: 'standard',
      title: '연구 완료',
      message: '기초 모델 구성 연구가 완료되었습니다.',
      durationMs: 1_000,
      dismissible: true,
    });
    expect(RESEARCH_COMPLETION_NOTIFICATION_TIMING.standardDurationMs).toBe(1_000);
  });

  it('does not replay completion notices without an active-to-completed transition', () => {
    expect(resolveCompletedResearchNotification(null, tree)).toBeNull();
    expect(resolveCompletedResearchNotification(
      { researchId: 'singularity', researchLabel: '특이점' },
      tree,
    )).toBeNull();
  });

  it('fails fast when the previous active research id is absent from the current tree', () => {
    expect(() => resolveCompletedResearchNotification(
      { researchId: 'missing-research', researchLabel: '누락 연구' },
      tree,
    )).toThrow("Missing completed-research lookup target 'missing-research'.");
  });

  it('creates a non-dismissible two-second singularity notification', () => {
    expect(createSingularityResearchCompletionNotificationPresentation({
      researchId: 'singularity',
      researchLabel: '특이점',
    })).toEqual({
      researchId: 'singularity',
      researchLabel: '특이점',
      kind: 'singularity',
      title: '특이점 연구 완료',
      message: '엔딩 시퀀스를 준비합니다.',
      durationMs: 2_000,
      dismissible: false,
    });
    expect(RESEARCH_COMPLETION_NOTIFICATION_TIMING.singularityDurationMs).toBe(2_000);
  });

  it('places both compact variants at the upper center below the status bar', () => {
    expect(getResearchCompletionNotificationLayout(1_280, 'standard')).toEqual({
      centerX: 640,
      top: 82,
      width: 320,
      height: 60,
      depth: UI_LAYER_DEPTH.researchCompletionNotification,
    });
    expect(getResearchCompletionNotificationLayout(1_280, 'singularity')).toEqual({
      centerX: 640,
      top: 82,
      width: 360,
      height: 64,
      depth: UI_LAYER_DEPTH.researchCompletionNotification,
    });
  });

  it('uses brief slide-and-scale motion within the existing display duration', () => {
    expect(RESEARCH_COMPLETION_NOTIFICATION_MOTION).toEqual({
      enterDurationMs: 160,
      exitDurationMs: 140,
      enterOffsetY: -10,
      enterScale: 0.96,
      exitOffsetY: -8,
      exitScale: 0.97,
    });
    expect(getResearchCompletionNotificationExitDelay(1_000)).toBe(860);
    expect(getResearchCompletionNotificationExitDelay(2_000)).toBe(1_860);
  });

  it('animates position and scale without a countdown bar or alpha fade', () => {
    const rendererStart = uiSceneSource.indexOf('private showResearchCompletionNotification');
    const rendererEnd = uiSceneSource.indexOf('private showModelBlockUnlockPopup', rendererStart);
    const rendererSource = uiSceneSource.slice(rendererStart, rendererEnd);

    expect(rendererStart).toBeGreaterThanOrEqual(0);
    expect(rendererEnd).toBeGreaterThan(rendererStart);
    expect(rendererSource).toContain('this.tweens.add');
    expect(rendererSource).toContain('scaleX');
    expect(rendererSource).toContain('scaleY');
    expect(rendererSource).toContain('getResearchCompletionNotificationExitDelay(notification.durationMs)');
    expect(rendererSource).not.toContain('add.rectangle');
    expect(rendererSource).not.toMatch(/\balpha\s*:/);
  });
});
