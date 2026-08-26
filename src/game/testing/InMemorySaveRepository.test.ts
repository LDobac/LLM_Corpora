import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAYER_SETTINGS } from '../domain/PlayerSettings';
import { InMemorySaveRepository } from './InMemorySaveRepository';

describe('InMemorySaveRepository', () => {
  it('atomically updates the latest player settings and returns the stored result', async () => {
    const repository = new InMemorySaveRepository();

    const volumeSettings = await repository.updatePlayerSettings((settings) => ({
      ...settings,
      masterVolume: 0.41,
      bgmVolume: 0.51,
      sfxVolume: 0.61,
    }));
    const tutorialSettings = await repository.updatePlayerSettings((settings) => ({
      ...settings,
      tutorialCompleted: true,
    }));

    expect(volumeSettings).toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.41,
      bgmVolume: 0.51,
      sfxVolume: 0.61,
    });
    expect(tutorialSettings).toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      masterVolume: 0.41,
      bgmVolume: 0.51,
      sfxVolume: 0.61,
      tutorialCompleted: true,
    });
    await expect(repository.loadPlayerSettings()).resolves.toEqual(tutorialSettings);
  });
});
