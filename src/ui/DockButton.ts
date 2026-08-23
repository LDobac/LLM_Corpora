import Phaser from 'phaser';
import {
  getDockButtonContentLayout,
  getDockButtonBackgroundGeometry,
  getDockButtonPresentation,
  getIconOnlyDockButtonContentLayout,
  getPrimaryMenuShortcutLabel,
  type PrimaryMenuItem,
  type DockButtonVariant,
} from './OverlayUiPresentation';
import { createUiIcon } from './UiIcon';
import { UI_THEME } from './UiTheme';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { playUiSound } from './UiSound';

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
    variant: DockButtonVariant = 'labeled-rounded',
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    const labeledContent = variant === 'labeled-rounded' ? getDockButtonContentLayout(width, height) : null;
    const background = scene.add.graphics();
    const draw = (hovered: boolean) => {
      background.clear();
      const presentation = getDockButtonPresentation(active, hovered);
      const geometry = getDockButtonBackgroundGeometry(width, height, variant);
      if (geometry.kind === 'circle') {
        background.fillStyle(presentation.background, 1);
        background.fillCircle(0, 0, geometry.radius);
        background.lineStyle(active ? 2 : 1, presentation.border, active ? 0.95 : 0.86);
        background.strokeCircle(0, 0, geometry.radius);
      } else {
        background.fillStyle(presentation.background, presentation.backgroundAlpha);
        background.fillRoundedRect(geometry.x, geometry.y, geometry.width, geometry.height, geometry.radius);
        background.lineStyle(1, presentation.border, active ? 0.95 : 0.86);
        background.strokeRoundedRect(geometry.x, geometry.y, geometry.width, geometry.height, geometry.radius);
        if (active) {
          background.fillStyle(presentation.underline!, 1);
          background.fillRoundedRect(-18, height / 2 - 3, 36, 3, 2);
        }
        const shortcutBadge = labeledContent!.shortcutBadge;
        background.fillStyle(presentation.background, 1);
        background.fillCircle(shortcutBadge.x, shortcutBadge.y, shortcutBadge.diameter / 2);
        background.lineStyle(1, presentation.border, active ? 1 : 0.86);
        background.strokeCircle(shortcutBadge.x, shortcutBadge.y, shortcutBadge.diameter / 2);
      }
    };
    draw(false);
    const hitTarget = variant === 'icon-only-circle'
      ? scene.add.circle(0, 0, Math.min(width, height) / 2, 0x000000, 0.001).setInteractive({ useHandCursor: true })
      : scene.add.rectangle(
        labeledContent!.hitArea.x,
        labeledContent!.hitArea.y,
        labeledContent!.hitArea.width,
        labeledContent!.hitArea.height,
        0x000000,
        0.001,
      ).setInteractive({ useHandCursor: true });
    hitTarget.on('pointerover', () => draw(true));
    hitTarget.on('pointerout', () => draw(false));
    bindPointerClaimedAction(hitTarget, onClick, () => { playUiSound(scene, 'navigate'); });
    const presentation = getDockButtonPresentation(active, false);
    if (variant === 'icon-only-circle') {
      const content = getIconOnlyDockButtonContentLayout(Math.min(width, height));
      const icon = createUiIcon(scene, item.icon, content.icon.x, content.icon.y, content.icon.size, presentation.icon);
      this.add([background, icon, hitTarget]);
      return;
    }
    const content = labeledContent!;
    const icon = createUiIcon(scene, item.icon, content.icon.x, content.icon.y, content.icon.size, presentation.icon);
    const label = scene.add.text(content.label.x, content.label.y, item.label, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: '13px',
      color: presentation.label,
      fontStyle: active ? 'bold' : 'normal',
      fixedWidth: content.label.maxWidth,
      fixedHeight: content.label.height,
      align: 'center',
    }).setOrigin(content.label.origin.x, content.label.origin.y);
    const shortcutLabel = scene.add.text(
      content.shortcutBadge.x,
      content.shortcutBadge.y,
      getPrimaryMenuShortcutLabel(item.id),
      {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: `${content.shortcutBadge.fontSize}px`,
        color: presentation.label,
        fontStyle: 'bold',
      },
    ).setOrigin(0.5);
    this.add([background, icon, label, shortcutLabel, hitTarget]);
  }
}
