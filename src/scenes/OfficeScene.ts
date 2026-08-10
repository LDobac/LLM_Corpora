import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../game/config';

export class OfficeScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.office);
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Office Tycoon', {
        color: '#f5f7fa',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '48px',
      })
      .setOrigin(0.5);

    // Office background, furniture rendering, and placement input belong here.
  }
}
