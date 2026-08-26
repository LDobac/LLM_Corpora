export const MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT = {
  card: { left: 240, right: 1_040, height: 34, cornerRadius: 6 },
  rowCenterY: { master: 440, bgm: 480, sfx: 520 },
  label: { x: 268 },
  track: { left: 450, right: 910, height: 6, hitHeight: 34 },
  percent: { x: 1_012 },
  knobRadius: 9,
} as const;

const AUDIO_VOLUME_PERCENT_MAX = 100;

export interface MainMenuAudioVolumePresentation {
  readonly volume: number;
  readonly percent: number;
  readonly percentLabel: string;
  readonly knobX: number;
  readonly filledTrackWidth: number;
}

export function createMainMenuAudioVolumePresentation(
  volume: number,
): MainMenuAudioVolumePresentation {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new Error('Audio volume must be a finite number between 0 and 1.');
  }
  const { left, right } = MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.track;
  const percent = Math.round(volume * AUDIO_VOLUME_PERCENT_MAX);
  const normalizedVolume = percent / AUDIO_VOLUME_PERCENT_MAX;
  const filledTrackWidth = (right - left) * normalizedVolume;
  return {
    volume: normalizedVolume,
    percent,
    percentLabel: `${percent}%`,
    knobX: left + filledTrackWidth,
    filledTrackWidth,
  };
}

export function getMainMenuAudioVolumeFromPointerX(pointerX: number): number {
  if (!Number.isFinite(pointerX)) throw new Error('Audio volume pointer position must be finite.');
  const { left, right } = MAIN_MENU_AUDIO_VOLUME_SLIDER_LAYOUT.track;
  const clampedX = Math.min(right, Math.max(left, pointerX));
  return Math.round(((clampedX - left) / (right - left)) * AUDIO_VOLUME_PERCENT_MAX)
    / AUDIO_VOLUME_PERCENT_MAX;
}
