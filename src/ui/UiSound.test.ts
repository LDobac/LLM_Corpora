import { describe, expect, it, vi } from 'vitest';
import { playUiSound, type UiSoundHost } from './UiSound';

function createHost(options: { readonly loaded?: boolean; readonly playResult?: boolean } = {}) {
  const play = vi.fn(() => options.playResult ?? true);
  const exists = vi.fn(() => options.loaded ?? true);
  return {
    exists,
    play,
    host: { cache: { audio: { exists } }, sound: { play } } satisfies UiSoundHost,
  };
}

describe('playUiSound', () => {
  it('plays a loaded cue with its catalog volume', () => {
    const { host, play } = createHost();

    expect(playUiSound(host, 'activate', 100)).toBe(true);

    expect(play).toHaveBeenCalledWith('ui-sfx.v0.4.0.minimal.press', { volume: 0.2 });
  });

  it('silently ignores an unavailable optional audio asset', () => {
    const { host, play } = createHost({ loaded: false });

    expect(playUiSound(host, 'navigate', 100)).toBe(false);

    expect(play).not.toHaveBeenCalled();
  });

  it('rate-limits rapid repeats per host and cue without suppressing other cues', () => {
    const { host, play } = createHost();

    expect(playUiSound(host, 'navigate', 100)).toBe(true);
    expect(playUiSound(host, 'navigate', 120)).toBe(false);
    expect(playUiSound(host, 'activate', 120)).toBe(true);
    expect(playUiSound(host, 'navigate', 170)).toBe(true);

    expect(play).toHaveBeenCalledTimes(3);
  });

  it('does not start the cooldown when the sound manager rejects playback', () => {
    const { host, play } = createHost({ playResult: false });

    expect(playUiSound(host, 'caution', 100)).toBe(false);
    expect(playUiSound(host, 'caution', 101)).toBe(false);

    expect(play).toHaveBeenCalledTimes(2);
  });
});
