import { describe, expect, it } from 'vitest';
import {
  createModelStatusInteractionState,
  createModelStatusPresentation,
  getModelStatusPointerTargets,
  isModelStatusDetailsVisible,
} from './ModelStatusPresentation';

describe('service model status presentation', () => {
  it('shows an explicit unreleased state before a representative model is serving', () => {
    expect(createModelStatusPresentation(null, maximumPerformance)).toEqual({
      label: '서비스 모델',
      primaryLine: '미출시',
      secondaryLine: '적용 후 표시',
      accessibleLabel: '서비스 모델 미출시',
      bars: [
        { id: 'quality', label: '품질', value: '—', ratio: 0, color: 0x2b6fa8 },
        { id: 'hallucinationRate', label: '환각', value: '—', ratio: 0, color: 0xd65c5c },
        { id: 'generationSpeed', label: '속도', value: '—', ratio: 0, color: 0x2f8f62 },
        { id: 'contextWindow', label: '문맥', value: '—', ratio: 0, color: 0x7c5db3 },
        { id: 'serverBurden', label: '부담', value: '—', ratio: 0, color: 0xc7852b },
      ],
    });
  });

  it('shows generation speed as the sole request-processing stat and server burden as the calculated stat', () => {
    expect(createModelStatusPresentation({
      quality: 12,
      hallucinationRate: -1.25,
      generationSpeed: 3.5,
      contextWindow: 8,
      serverBurden: 2.75,
    }, maximumPerformance)).toEqual({
      label: '모델 · 부담 2.75',
      primaryLine: '품 12 · 환 -1.25',
      secondaryLine: '속 3.5 · 문 8',
      accessibleLabel: '서비스 모델 품질 12, 환각률 -1.25, 생성 속도 3.5, 문맥 8, 서버 부담 2.75',
      bars: [
        { id: 'quality', label: '품질', value: '12', ratio: 0.6, color: 0x2b6fa8 },
        { id: 'hallucinationRate', label: '환각', value: '-1.25', ratio: 0, color: 0xd65c5c },
        { id: 'generationSpeed', label: '속도', value: '3.5', ratio: 0.2916666666666667, color: 0x2f8f62 },
        { id: 'contextWindow', label: '문맥', value: '8', ratio: 0.5, color: 0x7c5db3 },
        { id: 'serverBurden', label: '부담', value: '2.75', ratio: 0.34375, color: 0xc7852b },
      ],
    });
  });

  it('keeps the hover overlay open while the pointer crosses from the graph to its details', () => {
    const bounds = {
      base: { x: 190, y: 10, width: 108, height: 60 },
      details: { x: 190, y: 78, width: 380, height: 208 },
    };

    expect(isModelStatusDetailsVisible(createModelStatusInteractionState())).toBe(false);
    expect(getModelStatusPointerTargets({ x: 240, y: 30 }, bounds, false)).toEqual({ baseHovered: true, detailsHovered: false });
    expect(getModelStatusPointerTargets({ x: 240, y: 74 }, bounds, true)).toEqual({ baseHovered: false, detailsHovered: true });
    expect(getModelStatusPointerTargets({ x: 400, y: 74 }, bounds, true)).toEqual({ baseHovered: false, detailsHovered: false });
    expect(getModelStatusPointerTargets({ x: 400, y: 120 }, bounds, true)).toEqual({ baseHovered: false, detailsHovered: true });
  });
});

const maximumPerformance = {
  quality: 20,
  hallucinationRate: 10,
  generationSpeed: 12,
  contextWindow: 16,
  serverBurden: 8,
} as const;
