import { describe, expect, it } from 'vitest';
import {
  MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT,
  createMainMenuAudioVolumePresentation,
  getMainMenuAudioVolumeFromPointerX,
} from './MainMenuAudioVolumePresentation';

describe('main menu audio volume presentation', () => {
  it('gives master, BGM, and SFX independent non-overlapping rows', () => {
    expect(MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.rowCenterY).toEqual({
      master: 440,
      bgm: 480,
      sfx: 520,
    });
    const centers = Object.values(MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.rowCenterY);
    for (let index = 1; index < centers.length; index += 1) {
      expect(centers[index]! - centers[index - 1]!).toBeGreaterThan(
        MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.card.height,
      );
    }
  });

  it('projects and round-trips every whole percentage on the common track', () => {
    const { left, right } = MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.track;
    const trackWidth = right - left;
    for (let percent = 0; percent <= 100; percent += 1) {
      const volume = percent / 100;
      const presentation = createMainMenuAudioVolumePresentation(volume);
      expect(presentation).toMatchObject({ volume, percent, percentLabel: `${percent}%` });
      expect(presentation.filledTrackWidth).toBeCloseTo(trackWidth * volume);
      expect(getMainMenuAudioVolumeFromPointerX(presentation.knobX)).toBe(volume);
    }
  });

  it('clamps pointer input and rejects invalid canonical values', () => {
    const { left, right } = MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.track;
    expect(getMainMenuAudioVolumeFromPointerX(left - 100)).toBe(0);
    expect(getMainMenuAudioVolumeFromPointerX(right + 100)).toBe(1);
    expect(() => createMainMenuAudioVolumePresentation(Number.NaN)).toThrow();
    expect(() => createMainMenuAudioVolumePresentation(-0.01)).toThrow();
    expect(() => createMainMenuAudioVolumePresentation(1.01)).toThrow();
  });
});
