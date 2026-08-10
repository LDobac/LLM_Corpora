import Phaser from 'phaser';

export class Panel extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene) {
    super(scene);
    scene.add.existing(this);

    // Nine-slice background and layout helpers will be added here.
  }
}
