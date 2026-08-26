import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAYER_SETTINGS,
  setPlayerSoundVolume,
} from './PlayerSettings';

describe('PlayerSettings', () => {
  it('defaults the player-wide master sound volume to 100%', () => {
    expect(DEFAULT_PLAYER_SETTINGS.soundVolume).toBe(1);
  });

  it.each([0, 0.35, 1])('sets a normalized sound volume of %s while preserving the other settings', (soundVolume) => {
    const settings = {
      ...DEFAULT_PLAYER_SETTINGS,
      tutorialCompleted: true,
      promotionTutorial: { status: 'completed' as const },
    };

    expect(setPlayerSoundVolume(settings, soundVolume)).toEqual({
      ...settings,
      soundVolume,
    });
  });

  it.each([-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY])('rejects an invalid sound volume of %s', (soundVolume) => {
    expect(() => setPlayerSoundVolume(DEFAULT_PLAYER_SETTINGS, soundVolume)).toThrow(
      'Sound volume must be a finite number between 0 and 1.',
    );
  });
});
