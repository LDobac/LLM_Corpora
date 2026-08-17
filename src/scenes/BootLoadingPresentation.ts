import { GAME_HEIGHT, GAME_WIDTH } from '../game/config';

export type BootLoadingPhase = 'loading' | 'validating';

export const BOOT_LOADING_LAYOUT = {
  centerX: GAME_WIDTH / 2,
  titleY: GAME_HEIGHT / 2 - 72,
  statusY: GAME_HEIGHT / 2 + 2,
  barX: GAME_WIDTH / 2 - 210,
  barY: GAME_HEIGHT / 2 + 42,
  barWidth: 420,
  barHeight: 8,
  percentageY: GAME_HEIGHT / 2 + 76,
} as const;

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
