import Phaser from 'phaser';
import { stopPanelInputPropagation, type StoppableInputEvent } from './PanelInput';
import { getOverlaySurfacePresentation, type OverlaySurfaceTone } from './OverlaySurfacePresentation';
import { UI_THEME } from './UiTheme';

export class OverlaySurface extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    tone: OverlaySurfaceTone = 'chrome',
    interactive = true,
    onPointerRelease?: (pointer: Phaser.Input.Pointer) => void,
  ) {
    super(scene, x, y);
    scene.add.existing(this);

    const presentation = getOverlaySurfacePresentation(tone);
    const radius = UI_THEME.radius.panel;
    const left = -width / 2;
    const top = -height / 2;

    const background = scene.add.graphics();
    background.fillStyle(0x02070b, presentation.shadowAlpha);
    background.fillRoundedRect(left + 3, top + 5, width, height, radius);
    background.fillStyle(presentation.fill, presentation.alpha);
    background.fillRoundedRect(left, top, width, height, radius);
    background.lineStyle(1, presentation.border, presentation.borderAlpha);
    background.strokeRoundedRect(left, top, width, height, radius);

    this.add(background);
    if (interactive) {
      const inputBoundary = scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setInteractive();
      const blockWorldInput = (...args: unknown[]) => {
        const event = args[args.length - 1] as StoppableInputEvent | undefined;
        if (event?.stopPropagation !== undefined) stopPanelInputPropagation(event);
      };
      inputBoundary.on('pointerdown', blockWorldInput);
      inputBoundary.on('pointerup', (pointer: Phaser.Input.Pointer, ...args: unknown[]) => {
        onPointerRelease?.(pointer);
        blockWorldInput(pointer, ...args);
      });
      inputBoundary.on('pointermove', blockWorldInput);
      this.add(inputBoundary);
    }
  }
}
