import type { PlayerAudioSettings } from '../domain/PlayerSettings';

export type AudioCategory = 'bgm' | 'sfx';

export interface GameAudioMixManager {
  volume: number;
}

const audioMixByManager = new WeakMap<object, PlayerAudioSettings>();

function assertNormalizedVolume(label: string, volume: number): void {
  if (!Number.isFinite(volume) || volume < 0 || volume > 1) {
    throw new Error(`${label} must be a finite number between 0 and 1.`);
  }
}

/** Applies the one global master gain and remembers per-category gains for retained sounds. */
export function applyGameAudioMix(
  manager: GameAudioMixManager,
  settings: PlayerAudioSettings,
): void {
  assertNormalizedVolume('Master volume', settings.masterVolume);
  assertNormalizedVolume('BGM volume', settings.bgmVolume);
  assertNormalizedVolume('SFX volume', settings.sfxVolume);
  manager.volume = settings.masterVolume;
  audioMixByManager.set(manager, Object.freeze({
    masterVolume: settings.masterVolume,
    bgmVolume: settings.bgmVolume,
    sfxVolume: settings.sfxVolume,
  }));
}

/** Returns authored × category. Phaser's manager applies master exactly once afterward. */
export function getCategoryPlaybackVolume(
  manager: object,
  category: AudioCategory,
  authoredVolume: number,
): number {
  assertNormalizedVolume('Authored volume', authoredVolume);
  const settings = audioMixByManager.get(manager);
  const categoryVolume = category === 'bgm'
    ? settings?.bgmVolume ?? 1
    : settings?.sfxVolume ?? 1;
  return authoredVolume * categoryVolume;
}

export function calculateEffectiveAudioVolume(
  settings: PlayerAudioSettings,
  category: AudioCategory,
  authoredVolume: number,
): number {
  assertNormalizedVolume('Master volume', settings.masterVolume);
  assertNormalizedVolume(
    category === 'bgm' ? 'BGM volume' : 'SFX volume',
    category === 'bgm' ? settings.bgmVolume : settings.sfxVolume,
  );
  assertNormalizedVolume('Authored volume', authoredVolume);
  const categoryVolume = category === 'bgm' ? settings.bgmVolume : settings.sfxVolume;
  return settings.masterVolume * categoryVolume * authoredVolume;
}
