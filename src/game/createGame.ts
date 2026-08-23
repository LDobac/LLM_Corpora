import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { OfficeScene } from '../scenes/OfficeScene';
import { UIScene } from '../scenes/UIScene';
import { DexieSaveRepository } from './persistence/DexieSaveRepository';
import { applyRuntimeBootConfiguration, type RuntimeBootOptions } from './RuntimeBootConfiguration';
import { DEFAULT_RUNTIME_RENDER_QUALITY, getRuntimeRenderQualityProfile } from './RuntimeRenderQuality';

export { OFFICE_GAME_RUNTIME_KEY } from './runtime/RegistryKeys';

export type CreateGameOptions = RuntimeBootOptions;

export function createGame(parent: string, options: CreateGameOptions = {}): Phaser.Game {
  const saveRepository = new DexieSaveRepository();
  const renderQuality = getRuntimeRenderQualityProfile(options.assetResolution ?? DEFAULT_RUNTIME_RENDER_QUALITY);
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent,
    width: renderQuality.backbufferWidth,
    height: renderQuality.backbufferHeight,
    backgroundColor: '#17212b',
    disableContextMenu: true,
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
