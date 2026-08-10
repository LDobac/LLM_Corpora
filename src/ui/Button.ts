import Phaser from 'phaser';

export interface ButtonConfig {
  readonly label: string;
  readonly onClick: () => void;
}

export class Button extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, _config: ButtonConfig) {
    super(scene);
    scene.add.existing(this);

    // Visual states and input handling will be implemented with Phaser objects.
  }
}
