import Phaser from 'phaser';
import { getDockButtonContentLayout, getDockButtonPresentation, type PrimaryMenuItem } from './OverlayUiPresentation';
import { createUiIcon } from './UiIcon';
import { UI_THEME } from './UiTheme';

export class DockButton extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    item: PrimaryMenuItem,
    active: boolean,
    onClick: () => void,
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    const background = scene.add.graphics();
    const draw = (hovered: boolean) => {
      background.clear();
      const presentation = getDockButtonPresentation(active, hovered);
      background.fillStyle(presentation.background, presentation.backgroundAlpha);
      background.fillRoundedRect(-width / 2, -height / 2, width, height, UI_THEME.radius.control);
      if (active) {
        background.lineStyle(1, presentation.border, 0.85);
        background.strokeRoundedRect(-width / 2, -height / 2, width, height, UI_THEME.radius.control);
        background.fillStyle(presentation.underline!, 1);
        background.fillRoundedRect(-18, height / 2 - 3, 36, 3, 2);
      }
    };
    draw(false);
    const hitTarget = scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setInteractive({ useHandCursor: true });
    hitTarget.on('pointerover', () => draw(true));
    hitTarget.on('pointerout', () => draw(false));
    hitTarget.on('pointerup', onClick);
    const presentation = getDockButtonPresentation(active, false);
    const content = getDockButtonContentLayout(width, height);
    const icon = createUiIcon(scene, item.icon, content.icon.x, content.icon.y, content.icon.size, presentation.icon);
    const label = scene.add.text(content.label.x, content.label.y, item.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      color: presentation.label,
      fontStyle: active ? 'bold' : 'normal',
      fixedWidth: content.label.maxWidth,
      fixedHeight: content.label.height,
      align: 'center',
    }).setOrigin(content.label.origin.x, content.label.origin.y);
    this.add([background, icon, label, hitTarget]);
  }
}
