import { describe, expect, it } from 'vitest';
import { createModelStatusPresentation } from './ModelStatusPresentation';

describe('service model status presentation', () => {
  it('shows an explicit unreleased state before a representative model is serving', () => {
    expect(createModelStatusPresentation(null)).toEqual({
      label: '서비스 모델',
      primaryLine: '미출시',
      secondaryLine: '적용 후 표시',
      accessibleLabel: '서비스 모델 미출시',
    });
  });

  it('shows all five direct stats from the serving model without substituting editing values', () => {
    expect(createModelStatusPresentation({
      quality: 12,
      hallucinationRate: -1.25,
      generationSpeed: 3.5,
      contextWindow: 8,
      serverLoad: 2.75,
    })).toEqual({
      label: '모델 · 부 2.75',
      primaryLine: '품 12 · 환 -1.25',
      secondaryLine: '속 3.5 · 문 8',
      accessibleLabel: '서비스 모델 품질 12, 환각률 -1.25, 생성 속도 3.5, 문맥 8, 서버 부담 2.75',
    });
  });
});
