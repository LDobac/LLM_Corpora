import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { OfficeScene } from '../scenes/OfficeScene';
import { UIScene } from '../scenes/UIScene';
import { DexieSaveRepository } from './persistence/DexieSaveRepository';
import { applyRuntimeBootConfiguration, type RuntimeBootOptions } from './RuntimeBootConfiguration';

export { OFFICE_GAME_RUNTIME_KEY } from './runtime/RegistryKeys';

export type CreateGameOptions = RuntimeBootOptions;

export function createGame(parent: string, options: CreateGameOptions = {}): Phaser.Game {
  const saveRepository = new DexieSaveRepository();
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
    callbacks: {
      preBoot: (bootingGame) => {
        applyRuntimeBootConfiguration(bootingGame.registry, saveRepository, options);
      },
    },
    scene: [BootScene, MainMenuScene, OfficeScene, UIScene],
  });
  return game;
}
