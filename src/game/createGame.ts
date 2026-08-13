import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { OfficeScene } from '../scenes/OfficeScene';
import { UIScene } from '../scenes/UIScene';
import { DexieSaveRepository } from './persistence/DexieSaveRepository';
import { SAVE_REPOSITORY_KEY } from './runtime/RegistryKeys';

export { OFFICE_GAME_RUNTIME_KEY } from './runtime/RegistryKeys';

export function createGame(parent: string): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#17212b',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, MainMenuScene, OfficeScene, UIScene],
  });
  game.registry.set(SAVE_REPOSITORY_KEY, new DexieSaveRepository());
  return game;
}
