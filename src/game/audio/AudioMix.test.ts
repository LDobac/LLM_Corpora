import { describe, expect, it } from 'vitest';
import type { PlayerAudioSettings } from '../domain/PlayerSettings';
import {
  applyGameAudioMix,
  calculateEffectiveAudioVolume,
  getCategoryPlaybackVolume,
} from './AudioMix';

const SETTINGS: PlayerAudioSettings = {
  masterVolume: 0.8,
  bgmVolume: 0.5,
  sfxVolume: 0.25,
};

describe('game audio mix', () => {
  it('applies master globally and category volume before the authored source volume', () => {
    const manager = { volume: 1 };

    applyGameAudioMix(manager, SETTINGS);

    expect(manager.volume).toBe(0.8);
    expect(getCategoryPlaybackVolume(manager, 'bgm', 0.3)).toBeCloseTo(0.15);
    expect(getCategoryPlaybackVolume(manager, 'sfx', 0.2)).toBeCloseTo(0.05);
    expect(calculateEffectiveAudioVolume(SETTINGS, 'bgm', 0.3)).toBeCloseTo(0.12);
    expect(calculateEffectiveAudioVolume(SETTINGS, 'sfx', 0.2)).toBeCloseTo(0.04);
  });

  it('defaults an unconfigured manager to a full category multiplier', () => {
    expect(getCategoryPlaybackVolume({ volume: 1 }, 'sfx', 0.22)).toBe(0.22);
  });

  it.each([-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects an invalid authored volume of %s',
    (authoredVolume) => {
      expect(() => getCategoryPlaybackVolume({ volume: 1 }, 'sfx', authoredVolume)).toThrow();
      expect(() => calculateEffectiveAudioVolume(SETTINGS, 'bgm', authoredVolume)).toThrow();
    },
  );
});
