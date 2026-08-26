export const MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT = {
  card: { left: 240, right: 1_040, centerY: 478, height: 46, cornerRadius: 6 },
  label: { x: 268, y: 478 },
  track: { left: 450, right: 910, y: 478, height: 6, hitHeight: 34 },
  percent: { x: 1_012, y: 478 },
  knobRadius: 10,
} as const;

const SOUND_VOLUME_MIN = 0;
const SOUND_VOLUME_MAX = 1;
const SOUND_VOLUME_PERCENT_MAX = 100;

export interface MainMenuSoundVolumePresentation {
  readonly soundVolume: number;
  readonly percent: number;
  readonly percentLabel: string;
  readonly knobX: number;
  readonly filledTrackWidth: number;
}

function assertCanonicalSoundVolume(soundVolume: number): void {
  if (!Number.isFinite(soundVolume) || soundVolume < SOUND_VOLUME_MIN || soundVolume > SOUND_VOLUME_MAX) {
    throw new Error('Sound volume must be a finite number between 0 and 1.');
  }
}

export function createMainMenuSoundVolumePresentation(
  soundVolume: number,
): MainMenuSoundVolumePresentation {
  assertCanonicalSoundVolume(soundVolume);
  const trackWidth = MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.right
    - MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.left;
  const percent = Math.round(soundVolume * SOUND_VOLUME_PERCENT_MAX);
  const normalizedVolume = percent / SOUND_VOLUME_PERCENT_MAX;
  const filledTrackWidth = trackWidth * normalizedVolume;

  return {
    soundVolume: normalizedVolume,
    percent,
    percentLabel: `${percent}%`,
    knobX: MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track.left + filledTrackWidth,
    filledTrackWidth,
  };
}

export function getMainMenuSoundVolumeFromPointerX(pointerX: number): number {
  if (!Number.isFinite(pointerX)) throw new Error('Sound volume pointer position must be finite.');
  const { left, right } = MAIN_MENU_SOUND_VOLUME_SLIDER_LAYOUT.track;
  const clampedX = Math.min(right, Math.max(left, pointerX));
  const rawVolume = (clampedX - left) / (right - left);
  return Math.round(rawVolume * SOUND_VOLUME_PERCENT_MAX) / SOUND_VOLUME_PERCENT_MAX;
}
