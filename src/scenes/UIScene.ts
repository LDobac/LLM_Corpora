import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/config';

export class UIScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.ui);
  }

  create(): void {
    // Screen-fixed Phaser canvas UI belongs here.
  }
}
