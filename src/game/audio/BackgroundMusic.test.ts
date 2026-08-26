import { describe, expect, it, vi } from 'vitest';
import { applyGameAudioMix } from './AudioMix';
import {
  ensureBackgroundMusic,
  pauseBackgroundMusic,
  updateBackgroundMusicVolume,
  type BackgroundMusicHost,
} from './BackgroundMusic';

function createHost(options: { readonly loaded?: boolean; readonly locked?: boolean } = {}) {
  let unlockListener: (() => void) | undefined;
  const sound = {
    isPlaying: false,
    isPaused: false,
    volume: 1,
    play: vi.fn(function play(this: typeof sound) {
      this.isPlaying = true;
      this.isPaused = false;
      return true;
    }),
    pause: vi.fn(function pause(this: typeof sound) {
      this.isPlaying = false;
      this.isPaused = true;
      return true;
    }),
    resume: vi.fn(function resume(this: typeof sound) {
      this.isPlaying = true;
      this.isPaused = false;
      return true;
    }),
    setVolume: vi.fn(function setVolume(this: typeof sound, volume: number) {
      this.volume = volume;
      return this;
    }),
  };
  const manager = {
    volume: 1,
    locked: options.locked ?? false,
    add: vi.fn(() => sound),
    once: vi.fn((_event: string, listener: () => void) => { unlockListener = listener; }),
  };
  const exists = vi.fn(() => options.loaded ?? true);
  return {
    host: { cache: { audio: { exists } }, sound: manager } satisfies BackgroundMusicHost,
    manager,
    sound,
    unlock() {
      manager.locked = false;
      unlockListener?.();
    },
  };
}

describe('persistent background music', () => {
  it('creates and starts exactly one looping retained Singularity instance', () => {
    const { host, manager, sound } = createHost();
    applyGameAudioMix(manager, { masterVolume: 0.8, bgmVolume: 0.5, sfxVolume: 1 });

    expect(ensureBackgroundMusic(host)).toBe(true);
    expect(ensureBackgroundMusic(host)).toBe(true);

    expect(manager.add).toHaveBeenCalledTimes(1);
    expect(manager.add).toHaveBeenCalledWith('bgm.singularity.oga-2023-06-23.runtime-r02.calm', {
      loop: true,
      volume: 0.15,
    });
    expect(sound.play).toHaveBeenCalledTimes(1);
  });

  it('waits for the browser audio unlock and still starts only once', () => {
    const { host, manager, sound, unlock } = createHost({ locked: true });

    expect(ensureBackgroundMusic(host)).toBe(true);
    expect(ensureBackgroundMusic(host)).toBe(true);
    expect(manager.once).toHaveBeenCalledTimes(1);
    expect(manager.once).toHaveBeenCalledWith('unlocked', expect.any(Function));
    expect(sound.play).not.toHaveBeenCalled();

    unlock();
    expect(sound.play).toHaveBeenCalledTimes(1);
  });

  it('pauses for the ending and resumes the same instance on main-menu return', () => {
    const { host, manager, sound } = createHost();
    ensureBackgroundMusic(host);

    expect(pauseBackgroundMusic(manager)).toBe(true);
    expect(sound.pause).toHaveBeenCalledTimes(1);

    ensureBackgroundMusic(host);
    expect(manager.add).toHaveBeenCalledTimes(1);
    expect(sound.resume).toHaveBeenCalledTimes(1);
  });

  it('updates the retained source volume without applying master twice', () => {
    const { host, manager, sound } = createHost();
    ensureBackgroundMusic(host);
    applyGameAudioMix(manager, { masterVolume: 0.4, bgmVolume: 0.2, sfxVolume: 1 });

    expect(updateBackgroundMusicVolume(manager)).toBe(true);
    expect(manager.volume).toBe(0.4);
    expect(sound.setVolume).toHaveBeenLastCalledWith(0.06);
  });

  it('keeps unavailable optional music from becoming a runtime requirement', () => {
    const { host, manager } = createHost({ loaded: false });

    expect(ensureBackgroundMusic(host)).toBe(false);
    expect(manager.add).not.toHaveBeenCalled();
  });
});
