import type { ModelBlockStats } from '../game/domain/ModelGraph';

export interface ModelStatusPresentation {
  readonly label: string;
  readonly primaryLine: string;
  readonly secondaryLine: string;
  readonly accessibleLabel: string;
}

export function createModelStatusPresentation(
  performance: ModelBlockStats | null,
): ModelStatusPresentation {
  if (performance === null) {
    return {
      label: '서비스 모델',
      primaryLine: '미출시',
      secondaryLine: '적용 후 표시',
      accessibleLabel: '서비스 모델 미출시',
    };
  }

  const quality = formatModelStat(performance.quality);
  const hallucination = formatModelStat(performance.hallucinationRate);
  const speed = formatModelStat(performance.generationSpeed);
  const context = formatModelStat(performance.contextWindow);
  const load = formatModelStat(performance.serverLoad);

  return {
    label: `모델 · 부 ${load}`,
    primaryLine: `품 ${quality} · 환 ${hallucination}`,
    secondaryLine: `속 ${speed} · 문 ${context}`,
    accessibleLabel: `서비스 모델 품질 ${quality}, 환각률 ${hallucination}, 생성 속도 ${speed}, 문맥 ${context}, 서버 부담 ${load}`,
  };
}

function formatModelStat(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
