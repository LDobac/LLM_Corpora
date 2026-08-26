import { BACKGROUND_MUSIC_PACKAGE } from '../assets/BackgroundMusicPackage';
import { getCategoryPlaybackVolume } from './AudioMix';

export interface BackgroundMusicSound {
  readonly isPlaying: boolean;
  readonly isPaused: boolean;
  play(): boolean;
  pause(): boolean;
  resume(): boolean;
  setVolume(volume: number): unknown;
}

export interface BackgroundMusicManager {
  volume: number;
  readonly locked: boolean;
  add(
    key: string,
    config: { readonly loop: boolean; readonly volume: number },
  ): BackgroundMusicSound;
  once(event: 'unlocked', listener: () => void): unknown;
}

export interface BackgroundMusicHost {
  readonly cache: { readonly audio: { exists(key: string): boolean } };
  readonly sound: BackgroundMusicManager;
}

interface BackgroundMusicSession {
  readonly sound: BackgroundMusicSound;
  desiredPlaying: boolean;
  waitingForUnlock: boolean;
}

const sessionsByManager = new WeakMap<object, BackgroundMusicSession>();

function startOrResume(session: BackgroundMusicSession): void {
  if (!session.desiredPlaying || session.sound.isPlaying) return;
  if (session.sound.isPaused) {
    session.sound.resume();
    return;
  }
  session.sound.play();
}

function startAfterUnlock(
  manager: BackgroundMusicManager,
  session: BackgroundMusicSession,
): void {
  if (!manager.locked) {
    startOrResume(session);
    return;
  }
  if (session.waitingForUnlock) return;
  session.waitingForUnlock = true;
  manager.once('unlocked', () => {
    session.waitingForUnlock = false;
    startOrResume(session);
  });
}

/** Creates at most one retained music instance for each game-wide SoundManager. */
export function ensureBackgroundMusic(host: BackgroundMusicHost): boolean {
  const definition = BACKGROUND_MUSIC_PACKAGE;
  if (!host.cache.audio.exists(definition.key)) return false;

  let session = sessionsByManager.get(host.sound);
  if (session === undefined) {
    const volume = getCategoryPlaybackVolume(host.sound, 'bgm', definition.authoredVolume);
    session = {
      sound: host.sound.add(definition.key, { loop: definition.loop, volume }),
      desiredPlaying: true,
      waitingForUnlock: false,
    };
    sessionsByManager.set(host.sound, session);
  } else {
    session.desiredPlaying = true;
    updateBackgroundMusicVolume(host.sound);
  }

  startAfterUnlock(host.sound, session);
  return true;
}

/** Keeps the retained instance but silences the ending presentation. */
export function pauseBackgroundMusic(manager: object): boolean {
  const session = sessionsByManager.get(manager);
  if (session === undefined) return false;
  session.desiredPlaying = false;
  if (session.sound.isPlaying) session.sound.pause();
  return true;
}

export function updateBackgroundMusicVolume(manager: object): boolean {
  const session = sessionsByManager.get(manager);
  if (session === undefined) return false;
  session.sound.setVolume(getCategoryPlaybackVolume(
    manager,
    'bgm',
    BACKGROUND_MUSIC_PACKAGE.authoredVolume,
  ));
  return true;
}
