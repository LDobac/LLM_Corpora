import { getUiSoundDefinition, type UiSoundCue } from '../game/assets/UiSoundPackage';
import { getCategoryPlaybackVolume } from '../game/audio/AudioMix';

export type { UiSoundCue } from '../game/assets/UiSoundPackage';

export interface UiSoundHost {
  readonly cache: { readonly audio: { exists(key: string): boolean } };
  readonly sound: {
    volume: number;
    play(key: string, config: { readonly volume: number }): boolean;
  };
}

const lastPlaybackByManager = new WeakMap<object, Map<UiSoundCue, number>>();

/** Plays optional UI feedback without making audio availability a gameplay requirement. */
export function playUiSound(
  host: UiSoundHost,
  cue: UiSoundCue,
  currentTimeMs = globalThis.performance.now(),
): boolean {
  const definition = getUiSoundDefinition(cue);
  if (!host.cache.audio.exists(definition.key)) return false;

  let lastPlaybackByCue = lastPlaybackByManager.get(host.sound);
  if (lastPlaybackByCue === undefined) {
    lastPlaybackByCue = new Map();
    lastPlaybackByManager.set(host.sound, lastPlaybackByCue);
  }
  const previousPlaybackMs = lastPlaybackByCue.get(cue);
  if (
    previousPlaybackMs !== undefined
    && currentTimeMs >= previousPlaybackMs
    && currentTimeMs - previousPlaybackMs < definition.cooldownMs
  ) {
    return false;
  }

  const played = host.sound.play(definition.key, {
    volume: getCategoryPlaybackVolume(host.sound, 'sfx', definition.volume),
  });
  if (played) lastPlaybackByCue.set(cue, currentTimeMs);
  return played;
}
