import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from '../scenes/BootScene';
import { OfficeScene } from '../scenes/OfficeScene';
import { UIScene } from '../scenes/UIScene';
import { createOfficeGameRuntime } from './runtime/OfficeGameRuntime';

export const OFFICE_GAME_RUNTIME_KEY = 'office-game-runtime';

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
    scene: [BootScene, OfficeScene, UIScene],
  });
  game.registry.set(OFFICE_GAME_RUNTIME_KEY, createOfficeGameRuntime({ developmentCheatsEnabled: import.meta.env.DEV }));
  return game;
}
