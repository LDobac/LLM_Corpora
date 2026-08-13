import Phaser from 'phaser';
import { isPointInsideRectangle } from './ButtonPresentation';

export interface ButtonConfig {
  readonly label: string;
  readonly onClick: () => void;
  readonly width?: number;
  readonly height?: number;
  readonly tone?: 'normal' | 'accent' | 'danger';
  readonly enabled?: boolean;
}

export class Button extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, config: ButtonConfig) {
    super(scene);
    scene.add.existing(this);
    this.setPosition(x, y);
    const width = config.width ?? 116;
    const height = config.height ?? 30;
    const colors = config.tone === 'danger'
      ? { idle: 0x8b3340, hover: 0xb54455 }
      : config.tone === 'accent'
        ? { idle: 0x287a78, hover: 0x369d99 }
        : { idle: 0x33465a, hover: 0x45617c };
    const background = scene.add.rectangle(0, 0, width, height, colors.idle, config.enabled === false ? 0.5 : 0.96)
      .setStrokeStyle(1, 0x91a8be, 0.45);
    if (config.enabled !== false) background.setInteractive({ useHandCursor: true });
    const label = scene.add.text(0, 0, config.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: '#edf5ff', align: 'center',
    }).setOrigin(0.5);
    background.on('pointerover', () => background.setFillStyle(colors.hover, 1));
    background.on('pointerout', () => background.setFillStyle(colors.idle, 0.96));
    background.on('pointerup', () => config.onClick());
    this.add([background, label]);
    if (config.enabled !== false && isPointInsideRectangle(scene.input.activePointer, background.getBounds())) {
      background.setFillStyle(colors.hover, 1);
    }
  }
}
