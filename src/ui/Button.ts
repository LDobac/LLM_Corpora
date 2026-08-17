import Phaser from 'phaser';
import { getButtonPresentation, isPointInsideRectangle, type ButtonAppearance, type ButtonTone } from './ButtonPresentation';

export interface ButtonConfig {
  readonly label: string;
  readonly onClick: () => void;
  readonly width?: number;
  readonly height?: number;
  readonly tone?: ButtonTone;
  readonly appearance?: ButtonAppearance;
  readonly enabled?: boolean;
}

export class Button extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, config: ButtonConfig) {
    super(scene);
    scene.add.existing(this);
    this.setPosition(x, y);
    const width = config.width ?? 116;
    const height = config.height ?? 30;
    const tone = config.tone ?? 'normal';
    const appearance = config.appearance ?? 'dark';
    const idle = getButtonPresentation(tone, appearance, false);
    const background = scene.add.rectangle(0, 0, width, height, idle.fill, config.enabled === false ? 0.5 : 0.96)
      .setStrokeStyle(1, idle.border, 0.8);
    if (config.enabled !== false) background.setInteractive({ useHandCursor: true });
    const label = scene.add.text(0, 0, config.label, {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', color: idle.label, align: 'center',
    }).setOrigin(0.5);
    const draw = (hovered: boolean) => {
      const presentation = getButtonPresentation(tone, appearance, hovered);
      background.setFillStyle(presentation.fill, config.enabled === false ? 0.5 : hovered ? 1 : 0.96);
      background.setStrokeStyle(1, presentation.border, 0.8);
      label.setColor(presentation.label);
    };
    background.on('pointerover', () => draw(true));
    background.on('pointerout', () => draw(false));
    background.on('pointerup', () => config.onClick());
    this.add([background, label]);
    const logicalPointer = new Phaser.Math.Vector2();
    scene.input.activePointer.positionToCamera(scene.cameras.main, logicalPointer);
    if (config.enabled !== false && isPointInsideRectangle(logicalPointer, background.getBounds())) {
      draw(true);
    }
  }
}
