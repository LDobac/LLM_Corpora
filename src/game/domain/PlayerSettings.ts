import { createFinanceTabTutorialsState, type FinanceTabTutorialsState } from './FinanceTabTutorial';
import { createPromotionTutorialState, type PromotionTutorialState } from './PromotionTutorial';

export const AUDIO_CHANNELS = ['master', 'bgm', 'sfx'] as const;

export type AudioChannel = typeof AUDIO_CHANNELS[number];

type AudioVolumeField = 'masterVolume' | 'bgmVolume' | 'sfxVolume';

const AUDIO_VOLUME_FIELD_BY_CHANNEL: Readonly<Record<AudioChannel, AudioVolumeField>> = {
  master: 'masterVolume',
  bgm: 'bgmVolume',
  sfx: 'sfxVolume',
};

export interface PlayerAudioSettings {
  /** Player-wide master volume normalized to the inclusive range 0..1. */
  readonly masterVolume: number;
  /** Player-wide background-music volume normalized to the inclusive range 0..1. */
  readonly bgmVolume: number;
  /** Player-wide sound-effects volume normalized to the inclusive range 0..1. */
  readonly sfxVolume: number;
}

/** Settings shared by every save slot for the current player. */
export interface PlayerSettings extends PlayerAudioSettings {
  readonly tutorialCompleted: boolean;
  readonly promotionTutorial: PromotionTutorialState;
  readonly financeTabTutorials: FinanceTabTutorialsState;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  masterVolume: 1,
  bgmVolume: 1,
  sfxVolume: 1,
  tutorialCompleted: false,
  promotionTutorial: createPromotionTutorialState(),
  financeTabTutorials: createFinanceTabTutorialsState(),
};

export function getPlayerAudioVolume(
  settings: PlayerAudioSettings,
  channel: AudioChannel,
): number {
  return settings[AUDIO_VOLUME_FIELD_BY_CHANNEL[channel]];
}

export function setPlayerAudioVolume<Settings extends PlayerAudioSettings>(
  settings: Settings,
  channel: AudioChannel,
  volume: number,
): Settings {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new Error('Audio volume must be a finite number between 0 and 1.');
  }
  const field = AUDIO_VOLUME_FIELD_BY_CHANNEL[channel];
  return volume === settings[field] ? settings : { ...settings, [field]: volume };
}
