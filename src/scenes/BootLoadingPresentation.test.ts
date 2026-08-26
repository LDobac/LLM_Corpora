import { describe, expect, it } from 'vitest';
import {
  BOOT_LOADING_LAYOUT,
  createBootLoadingPresentation,
  createBootLoadingSplashLayout,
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

  it('contain-fits the splash to the shared logical viewport without distortion or cropping', () => {
    expect(createBootLoadingSplashLayout(1920, 1080, 1280, 720)).toEqual({
      centerX: 640,
      centerY: 360,
      displayWidth: 1280,
      displayHeight: 720,
    });

    const portraitSource = createBootLoadingSplashLayout(1080, 1920, 1280, 720);
    expect(portraitSource.displayWidth).toBeLessThan(1280);
    expect(portraitSource.displayHeight).toBe(720);
  });

  it('keeps the progress panel and all labels inside the logical viewport', () => {
    expect(BOOT_LOADING_LAYOUT.panelX).toBeGreaterThanOrEqual(0);
    expect(BOOT_LOADING_LAYOUT.panelY).toBeGreaterThanOrEqual(0);
    expect(BOOT_LOADING_LAYOUT.panelX + BOOT_LOADING_LAYOUT.panelWidth).toBeLessThanOrEqual(1280);
    expect(BOOT_LOADING_LAYOUT.panelY + BOOT_LOADING_LAYOUT.panelHeight).toBeLessThanOrEqual(720);
    expect(BOOT_LOADING_LAYOUT.barX).toBeGreaterThanOrEqual(BOOT_LOADING_LAYOUT.panelX);
    expect(BOOT_LOADING_LAYOUT.barX + BOOT_LOADING_LAYOUT.barWidth)
      .toBeLessThanOrEqual(BOOT_LOADING_LAYOUT.panelX + BOOT_LOADING_LAYOUT.panelWidth);
    expect(BOOT_LOADING_LAYOUT.percentageY)
      .toBeLessThanOrEqual(BOOT_LOADING_LAYOUT.panelY + BOOT_LOADING_LAYOUT.panelHeight);
  });
});
