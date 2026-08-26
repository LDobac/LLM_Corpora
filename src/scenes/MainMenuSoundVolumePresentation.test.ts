import { describe, expect, it } from 'vitest';
import {
  MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT,
  createMainMenuSoundVolumePresentation,
  getMainMenuSoundVolumeFromPointerX,
} from './MainMenuSoundVolumePresentation';

describe('main menu sound volume presentation', () => {
  it('projects the full 0 to 100 percent range onto the slider track', () => {
    expect(createMainMenuSoundVolumePresentation(0)).toMatchObject({
      soundVolume: 0,
      percent: 0,
      percentLabel: '0%',
      knobX: MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.left,
    });
    expect(createMainMenuSoundVolumePresentation(0.42)).toMatchObject({
      soundVolume: 0.42,
      percent: 42,
      percentLabel: '42%',
    });
    expect(createMainMenuSoundVolumePresentation(1)).toMatchObject({
      soundVolume: 1,
      percent: 100,
      percentLabel: '100%',
      knobX: MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.right,
    });
  });

  it('clamps pointer input to the track and stores whole percentage steps', () => {
    const { left, right } = MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track;
    const center = (left + right) / 2;

    expect(getMainMenuSoundVolumeFromPointerX(left - 100)).toBe(0);
    expect(getMainMenuSoundVolumeFromPointerX(center)).toBe(0.5);
    expect(getMainMenuSoundVolumeFromPointerX(left + (right - left) * 0.426)).toBe(0.43);
    expect(getMainMenuSoundVolumeFromPointerX(right + 100)).toBe(1);
  });

  it('round-trips every whole percentage between value, label, fill, and pointer position', () => {
    const trackWidth = MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.right
      - MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.left;

    for (let percent = 0; percent <= 100; percent += 1) {
      const soundVolume = percent / 100;
      const presentation = createMainMenuSoundVolumePresentation(soundVolume);

      expect(presentation.percentLabel).toBe(`${percent}%`);
      expect(presentation.filledTrackWidth).toBeCloseTo(trackWidth * soundVolume);
      expect(getMainMenuSoundVolumeFromPointerX(presentation.knobX)).toBe(soundVolume);
    }
  });

  it('rejects non-finite or out-of-range canonical volume values', () => {
    expect(() => createMainMenuSoundVolumePresentation(Number.NaN)).toThrow();
    expect(() => createMainMenuSoundVolumePresentation(-0.01)).toThrow();
    expect(() => createMainMenuSoundVolumePresentation(1.01)).toThrow();
  });
});
