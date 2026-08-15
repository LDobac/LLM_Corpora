import Phaser from 'phaser';
import { stopPanelInputPropagation, type StoppableInputEvent } from './PanelInput';
import { UI_THEME } from './UiTheme';

export type OverlaySurfaceTone = 'chrome' | 'workspace';

export class OverlaySurface extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    tone: OverlaySurfaceTone = 'chrome',
  ) {
    super(scene, x, y);
    scene.add.existing(this);

    const chrome = tone === 'chrome';
    const radius = UI_THEME.radius.panel;
    const fill = chrome ? UI_THEME.color.chrome900 : UI_THEME.color.surface100;
    const border = chrome ? UI_THEME.color.chromeBorder : UI_THEME.color.surface300;
    const alpha = chrome ? UI_THEME.alpha.chrome : UI_THEME.alpha.workspace;
    const left = -width / 2;
    const top = -height / 2;

    const background = scene.add.graphics();
    background.fillStyle(0x02070b, chrome ? 0.26 : 0.18);
    background.fillRoundedRect(left + 3, top + 5, width, height, radius);
    background.fillStyle(fill, alpha);
    background.fillRoundedRect(left, top, width, height, radius);
    background.lineStyle(1, border, chrome ? 0.54 : 0.72);
    background.strokeRoundedRect(left, top, width, height, radius);

    const inputBoundary = scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setInteractive();
    const blockWorldInput = (...args: unknown[]) => {
      const event = args[args.length - 1] as StoppableInputEvent | undefined;
      if (event?.stopPropagation !== undefined) stopPanelInputPropagation(event);
    };
    inputBoundary.on('pointerdown', blockWorldInput);
    inputBoundary.on('pointerup', blockWorldInput);
    inputBoundary.on('pointermove', blockWorldInput);
    this.add([background, inputBoundary]);
  }
}
