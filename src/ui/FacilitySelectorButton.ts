import Phaser from 'phaser';
import type { FacilitySelectorIconId } from '../game/domain/Facilities';
import {
  getDockButtonPresentation,
  getIconOnlyDockButtonContentLayout,
} from './OverlayUiPresentation';
import { createUiIcon } from './UiIcon';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { playUiSound } from './UiSound';

export class FacilitySelectorButton extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    diameter: number,
    iconId: FacilitySelectorIconId,
    accessibleLabel: string,
    active: boolean,
    onClick: () => void,
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    this.setName(accessibleLabel);

    const background = scene.add.graphics();
    const draw = (hovered: boolean) => {
      const presentation = getDockButtonPresentation(active, hovered);
      background.clear();
      background.fillStyle(presentation.background, active || hovered ? 1 : 0.88);
      background.fillCircle(0, 0, diameter / 2);
      background.lineStyle(active ? 2 : 1, presentation.border, active ? 0.95 : 0.86);
      background.strokeCircle(0, 0, diameter / 2);
    };
    draw(false);

    const hitTarget = scene.add.circle(0, 0, diameter / 2, 0x000000, 0.001)
      .setName(accessibleLabel)
      .setInteractive({ useHandCursor: true });
    hitTarget.on('pointerover', () => draw(true));
    hitTarget.on('pointerout', () => draw(false));
    bindPointerClaimedAction(hitTarget, onClick, () => { playUiSound(scene, 'navigate'); });

    const presentation = getDockButtonPresentation(active, false);
    const content = getIconOnlyDockButtonContentLayout(diameter);
    const icon = createUiIcon(scene, iconId, content.icon.x, content.icon.y, content.icon.size, presentation.icon);
    this.add([background, icon, hitTarget]);
  }
}
