import Phaser from 'phaser';
import { stopPanelInputPropagation, type StoppableInputEvent } from './PanelInput';

export class Panel extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, alpha = 0.93) {
    super(scene);
    scene.add.existing(this);
    this.setPosition(x, y);
    const background = scene.add.rectangle(0, 0, width, height, 0x13202d, alpha)
      .setStrokeStyle(1, 0x6688a7, 0.7)
      .setInteractive();
    const blockWorldInput = (...args: unknown[]) => {
      const event = args[args.length - 1] as StoppableInputEvent | undefined;
      if (event?.stopPropagation !== undefined) stopPanelInputPropagation(event);
    };
    background.on('pointerdown', blockWorldInput);
    background.on('pointerup', blockWorldInput);
    background.on('pointermove', blockWorldInput);
    this.add(background);
  }
}
