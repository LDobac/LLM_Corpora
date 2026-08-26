import { describe, expect, it } from 'vitest';
import {
  AUDIO_CHANNELS,
  DEFAULT_PLAYER_SETTINGS,
  getPlayerAudioVolume,
  setPlayerAudioVolume,
} from './PlayerSettings';

describe('PlayerSettings', () => {
  it('defaults every player-wide audio channel volume to 100%', () => {
    expect(AUDIO_CHANNELS).toEqual(['master', 'bgm', 'sfx']);
    expect(DEFAULT_PLAYER_SETTINGS).toMatchObject({
      masterVolume: 1,
      bgmVolume: 1,
      sfxVolume: 1,
    });
    expect(AUDIO_CHANNELS.map((channel) => getPlayerAudioVolume(DEFAULT_PLAYER_SETTINGS, channel)))
      .toEqual([1, 1, 1]);
  });

  it.each(AUDIO_CHANNELS)('sets only the selected %s channel while preserving the other settings', (channel) => {
    const settings = {
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.1,
      bgmVolume: 0.2,
      sfxVolume: 0.3,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' as const },
    };

    const updated = setPlayerAudioVolume(settings, channel, 0.75);

    expect(updated).toEqual({
      ...settings,
      [`${channel}Volume`]: 0.75,
    });
    expect(getPlayerAudioVolume(updated, channel)).toBe(0.75);
  });

  it.each(AUDIO_CHANNELS)('returns the same settings reference when the selected %s channel is unchanged', (channel) => {
    expect(setPlayerAudioVolume(DEFAULT_PLAYER_SETTINGS, channel, 1)).toBe(DEFAULT_PLAYER_SETTINGS);
  });

  it.each([-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY])('rejects an invalid audio volume of %s', (volume) => {
    expect(() => setPlayerAudioVolume(DEFAULT_PLAYER_SETTINGS, 'master', volume)).toThrow(
      'Audio volume must be a finite number between 0 and 1.',
    );
  });
});
