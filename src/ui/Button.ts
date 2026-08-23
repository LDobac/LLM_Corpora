import Phaser from 'phaser';
import {
  getButtonPresentation,
  getButtonSurfaceAlpha,
  isPointInsideRectangle,
  type ButtonAppearance,
  type ButtonTone,
} from './ButtonPresentation';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { getClippedLocalRectangle, type ViewportRectangle } from './ViewportClipping';
import { UI_THEME } from './UiTheme';
import { playUiSound, type UiSoundCue } from './UiSound';

export interface ButtonConfig {
  readonly label: string;
  readonly onClick: () => void;
  readonly width?: number;
  readonly height?: number;
  readonly tone?: ButtonTone;
  readonly appearance?: ButtonAppearance;
  readonly enabled?: boolean;
  readonly surfaceVisible?: boolean;
  readonly inputClip?: ViewportRectangle;
  readonly interactive?: boolean;
  readonly soundCue?: UiSoundCue | false;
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
    const soundCue = config.soundCue ?? (tone === 'danger' ? 'caution' : 'activate');
    const surfaceVisible = config.surfaceVisible !== false;
    const idle = getButtonPresentation(tone, appearance, false);
    const idleAlpha = getButtonSurfaceAlpha(surfaceVisible, config.enabled !== false, false);
    const background = scene.add.rectangle(0, 0, width, height, idle.fill, idleAlpha.fill)
      .setStrokeStyle(1, idle.border, idleAlpha.border);
    const label = scene.add.text(0, 0, config.label, {
      fontFamily: UI_THEME.typography.fontFamily, fontSize: '13px', color: idle.label, align: 'center',
    }).setOrigin(0.5);
    const draw = (hovered: boolean) => {
      const presentation = getButtonPresentation(tone, appearance, hovered);
      const alpha = getButtonSurfaceAlpha(surfaceVisible, config.enabled !== false, hovered);
      background.setFillStyle(presentation.fill, alpha.fill);
      background.setStrokeStyle(1, presentation.border, alpha.border);
      label.setColor(presentation.label);
    };
    const hitArea = config.interactive === false
      ? null
      : config.inputClip === undefined
      ? { x: 0, y: 0, width, height }
      : getClippedLocalRectangle({ x, y, width, height }, config.inputClip);
    const hitTarget = hitArea === null
      ? null
      : scene.add.rectangle(hitArea.x, hitArea.y, hitArea.width, hitArea.height, 0x000000, 0.001);
    if (config.enabled !== false && hitTarget !== null) {
      hitTarget.setInteractive({ useHandCursor: true });
      hitTarget.on('pointerover', () => draw(true));
      hitTarget.on('pointerout', () => draw(false));
      bindPointerClaimedAction(
        hitTarget,
        () => config.onClick(),
        soundCue === false ? undefined : () => { playUiSound(scene, soundCue); },
      );
    }
    this.add(hitTarget === null ? [background, label] : [background, label, hitTarget]);
    const logicalPointer = new Phaser.Math.Vector2();
    scene.input.activePointer.positionToCamera(scene.cameras.main, logicalPointer);
    if (config.interactive !== false && config.enabled !== false && hitTarget !== null && isPointInsideRectangle(logicalPointer, hitTarget.getBounds())) {
      draw(true);
    }
  }
}
