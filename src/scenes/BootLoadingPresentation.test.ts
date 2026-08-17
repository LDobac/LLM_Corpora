import { describe, expect, it } from 'vitest';
import {
  BOOT_LOADING_LAYOUT,
  createBootLoadingPresentation,
} from './BootLoadingPresentation';

describe('boot loading presentation', () => {
  it('shows a rounded download percentage inside the progress bar bounds', () => {
    expect(createBootLoadingPresentation(0.426)).toMatchObject({
      progress: 0.426,
      percentageLabel: '43%',
      statusLabel: '런타임 에셋을 불러오는 중...',
      filledWidth: BOOT_LOADING_LAYOUT.barWidth * 0.426,
    });
  });

  it('clamps loader values so invalid progress cannot overflow the loading UI', () => {
    expect(createBootLoadingPresentation(-1).progress).toBe(0);
    expect(createBootLoadingPresentation(2).progress).toBe(1);
    expect(createBootLoadingPresentation(Number.NaN).progress).toBe(0);
  });

  it('keeps the completed bar visible while runtime packages are validated', () => {
    expect(createBootLoadingPresentation(0.7, 'validating')).toMatchObject({
      progress: 1,
      percentageLabel: '100%',
      statusLabel: '런타임 패키지를 검증하는 중...',
      filledWidth: BOOT_LOADING_LAYOUT.barWidth,
    });
  });
});
