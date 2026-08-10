import Phaser from 'phaser';
import { SCENE_KEYS } from '../game/config';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    // Shared assets and the initial save will be loaded here.
  }

  create(): void {
    this.scene.start(SCENE_KEYS.office);
    this.scene.launch(SCENE_KEYS.ui);
  }
}
