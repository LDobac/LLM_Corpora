import type { ModelPerformanceDisplay } from '../game/domain/ModelGraph';

export interface ModelStatusPresentation {
  readonly label: string;
  readonly primaryLine: string;
  readonly secondaryLine: string;
  readonly accessibleLabel: string;
  readonly bars: readonly ModelStatusBarPresentation[];
}

export interface ModelStatusBarPresentation {
  readonly id: keyof ModelPerformanceDisplay;
  readonly label: string;
  /** Current direct stat; the all-research maximum is used only for the bar scale. */
  readonly value: string;
  readonly ratio: number;
  readonly color: number;
}

export interface ModelStatusInteractionState {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
}

export interface ModelStatusBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ModelStatusPointerTargets {
  readonly baseHovered: boolean;
  readonly detailsHovered: boolean;
}

export function createModelStatusPresentation(
  performance: ModelPerformanceDisplay | null,
  maximumPerformance: ModelPerformanceDisplay,
): ModelStatusPresentation {
  if (performance === null) {
    return {
      label: '서비스 모델',
      primaryLine: '미출시',
      secondaryLine: '적용 후 표시',
      accessibleLabel: '서비스 모델 미출시',
      bars: createModelStatusBars(null, maximumPerformance),
    };
  }

  const quality = formatModelStat(performance.quality);
  const hallucination = formatModelStat(performance.hallucinationRate);
  const speed = formatModelStat(performance.generationSpeed);
  const context = formatModelStat(performance.contextWindow);
  const burden = formatModelStat(performance.serverBurden);

  return {
    label: `모델 · 부담 ${burden}`,
    primaryLine: `품 ${quality} · 환 ${hallucination}`,
    secondaryLine: `속 ${speed} · 문 ${context}`,
    accessibleLabel: `서비스 모델 품질 ${quality}, 환각률 ${hallucination}, 생성 속도 ${speed}, 문맥 ${context}, 서버 부담 ${burden}`,
    bars: createModelStatusBars(performance, maximumPerformance),
  };
}

const MODEL_STATUS_BAR_DEFINITIONS = [
  { id: 'quality', label: '품질', color: 0x2b6fa8 },
  { id: 'hallucinationRate', label: '환각', color: 0xd65c5c },
  { id: 'generationSpeed', label: '속도', color: 0x2f8f62 },
  { id: 'contextWindow', label: '문맥', color: 0x7c5db3 },
  { id: 'serverBurden', label: '부담', color: 0xc7852b },
] as const satisfies readonly Pick<ModelStatusBarPresentation, 'id' | 'label' | 'color'>[];

function createModelStatusBars(
  performance: ModelPerformanceDisplay | null,
  maximumPerformance: ModelPerformanceDisplay,
): readonly ModelStatusBarPresentation[] {
  return MODEL_STATUS_BAR_DEFINITIONS.map(({ id, label, color }) => {
    const maximum = maximumPerformance[id];
    const current = performance?.[id] ?? null;
    return {
      id,
      label,
      value: current === null ? '—' : formatModelStat(current),
      ratio: current === null || maximum <= 0 ? 0 : Math.min(1, Math.max(0, current / maximum)),
      color,
    };
  });
}

export function createModelStatusInteractionState(): ModelStatusInteractionState {
  return { baseHovered: false, detailsHovered: false };
}

export function isModelStatusDetailsVisible(interaction: ModelStatusInteractionState): boolean {
  return interaction.baseHovered || interaction.detailsHovered;
}

export function getModelStatusPointerTargets(
  point: { readonly x: number; readonly y: number },
  bounds: { readonly base: ModelStatusBounds; readonly details: ModelStatusBounds },
  detailsVisible: boolean,
): ModelStatusPointerTargets {
  const baseHovered = isPointInsideBounds(point, bounds.base);
  if (!detailsVisible || baseHovered) return { baseHovered, detailsHovered: false };
  return {
    baseHovered: false,
    detailsHovered: isPointInsideBounds(point, bounds.details)
      || isPointInsideBounds(point, getVerticalBridge(bounds.base, bounds.details)),
  };
}

function getVerticalBridge(first: ModelStatusBounds, second: ModelStatusBounds): ModelStatusBounds {
  const upper = first.y <= second.y ? first : second;
  const lower = upper === first ? second : first;
  const top = upper.y + upper.height;
  return {
    x: Math.max(first.x, second.x),
    y: top,
    width: Math.max(0, Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x)),
    height: Math.max(0, lower.y - top),
  };
}

function isPointInsideBounds(point: { readonly x: number; readonly y: number }, bounds: ModelStatusBounds): boolean {
  return point.x >= bounds.x
    && point.x <= bounds.x + bounds.width
    && point.y >= bounds.y
    && point.y <= bounds.y + bounds.height;
}

function formatModelStat(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
