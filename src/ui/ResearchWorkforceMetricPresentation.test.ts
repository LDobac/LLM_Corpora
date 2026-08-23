import { describe, expect, it } from 'vitest';
import { createResearchWorkforceMetricPresentation } from './ResearchWorkforceMetricPresentation';

describe('research status metric', () => {
  it('shows only research power while no research is active', () => {
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: 1_250,
      activeResearch: null,
    });

    expect(presentation).toEqual({
      slot: 'researcher',
      base: {
        id: 'research-power',
        topLine: '연구력',
        bottomLine: '1,250',
        icon: 'research-power',
        workspace: 'research',
        accessibleLabel: '연구력 1,250, 연구 열기',
      },
      progress: null,
    });
  });

  it('orders research power above the active research title and progress', () => {
    const presentation = createResearchWorkforceMetricPresentation({
      totalResearchPower: 7,
      activeResearch: {
        researchLabel: '기초 언어 모델 연구',
        progress: 6,
        requiredResearchPoints: 24,
      },
    });

    expect(presentation).toEqual({
      slot: 'researcher',
      base: {
        id: 'research-power',
        topLine: '연구력 7',
        bottomLine: '기초 언어 모델 연구',
        icon: 'research-power',
        workspace: 'research',
        accessibleLabel: '연구력 7, 기초 언어 모델 연구 25%, 연구 열기',
      },
      progress: {
        ratio: 0.25,
        percentLabel: '25%',
      },
    });
  });

  it('clamps progress to a safe display range', () => {
    expect(createResearchWorkforceMetricPresentation({
      totalResearchPower: 1,
      activeResearch: {
        researchLabel: '완료 직전 연구',
        progress: 30,
        requiredResearchPoints: 24,
      },
    }).progress).toEqual({ ratio: 1, percentLabel: '100%' });

    expect(createResearchWorkforceMetricPresentation({
      totalResearchPower: 1,
      activeResearch: {
        researchLabel: '정지된 연구',
        progress: Number.NaN,
        requiredResearchPoints: 0,
      },
    }).progress).toEqual({ ratio: 0, percentLabel: '0%' });
  });

  it('does not display 100% before the active research reaches its requirement', () => {
    const progress = createResearchWorkforceMetricPresentation({
      totalResearchPower: 12,
      activeResearch: {
        researchLabel: '특이점',
        progress: 14_370,
        requiredResearchPoints: 14_400,
      },
    }).progress;

    expect(progress?.ratio).toBeLessThan(1);
    expect(progress?.percentLabel).toBe('99%');
  });
});
