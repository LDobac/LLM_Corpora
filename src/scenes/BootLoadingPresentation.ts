import { GAME_HEIGHT, GAME_WIDTH } from '../game/config';

export type BootLoadingPhase = 'loading' | 'validating';

export const BOOT_LOADING_LAYOUT = {
  centerX: GAME_WIDTH / 2,
  panelX: GAME_WIDTH / 2 - 250,
  panelY: GAME_HEIGHT - 112,
  panelWidth: 500,
  panelHeight: 88,
  statusY: GAME_HEIGHT - 92,
  barX: GAME_WIDTH / 2 - 210,
  barY: GAME_HEIGHT - 64,
  barWidth: 420,
  barHeight: 8,
  percentageY: GAME_HEIGHT - 38,
} as const;

export interface BootLoadingSplashLayout {
  readonly centerX: number;
  readonly centerY: number;
  readonly displayWidth: number;
  readonly displayHeight: number;
}

export interface BootLoadingPresentation {
  readonly progress: number;
  readonly percentageLabel: string;
  readonly statusLabel: string;
  readonly filledWidth: number;
}

export function createBootLoadingPresentation(
  rawProgress: number,
  phase: BootLoadingPhase = 'loading',
): BootLoadingPresentation {
  const finiteProgress = Number.isFinite(rawProgress) ? rawProgress : 0;
  const progress = phase === 'validating' ? 1 : Math.min(1, Math.max(0, finiteProgress));
  return {
    progress,
    percentageLabel: `${Math.round(progress * 100)}%`,
    statusLabel: phase === 'validating'
      ? '런타임 패키지를 검증하는 중...'
      : '런타임 에셋을 불러오는 중...',
    filledWidth: BOOT_LOADING_LAYOUT.barWidth * progress,
  };
}

export function createBootLoadingSplashLayout(
  sourceWidth: number,
  sourceHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): BootLoadingSplashLayout {
  for (const [label, value] of Object.entries({ sourceWidth, sourceHeight, viewportWidth, viewportHeight })) {
    if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be a positive finite number.`);
  }
  const scale = Math.min(viewportWidth / sourceWidth, viewportHeight / sourceHeight);
  return {
    centerX: viewportWidth / 2,
    centerY: viewportHeight / 2,
    displayWidth: sourceWidth * scale,
    displayHeight: sourceHeight * scale,
  };
}
