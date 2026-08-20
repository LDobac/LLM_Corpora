import Phaser from 'phaser';
import { stopPanelInputPropagation, type StoppableInputEvent } from './PanelInput';
import {
  type CustomerSocialCardPresentation,
  type CustomerSocialFeedPresentation,
} from './CustomerSocialFeedPresentation';
import { UI_THEME } from './UiTheme';

export class CustomerSocialFeedLauncher extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    presentation: CustomerSocialFeedPresentation['launcher'],
    options: { readonly open: boolean; readonly onClick: () => void },
  ) {
    super(scene, presentation.x, presentation.y);
    scene.add.existing(this);
    const radius = presentation.size / 2;
    const shadow = scene.add.graphics();
    shadow.fillStyle(UI_THEME.color.chrome950, 0.22).fillCircle(2, 4, radius);
    const background = scene.add.graphics();
    const drawBackground = (hovered: boolean) => {
      background.clear();
      background.fillStyle(hovered ? UI_THEME.color.primary700 : UI_THEME.color.primary600, 1);
      background.fillCircle(0, 0, radius);
      background.lineStyle(1, 0xffffff, hovered ? 0.5 : 0.28).strokeCircle(0, 0, radius - 0.5);
    };
    drawBackground(false);
    const icon = scene.add.graphics();
    icon.lineStyle(2, 0xffffff, 1);
    if (options.open) {
      icon.lineBetween(-7, -7, 7, 7);
      icon.lineBetween(7, -7, -7, 7);
    } else {
      icon.strokeRoundedRect(-12, -9, 24, 18, 6);
      icon.beginPath();
      icon.moveTo(-6, 9);
      icon.lineTo(-10, 14);
      icon.lineTo(0, 9);
      icon.strokePath();
      icon.fillStyle(0xffffff, 1);
      [-6, 0, 6].forEach((x) => icon.fillCircle(x, 0, 1.4));
    }
    const hitTarget = scene.add.circle(0, 0, radius, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });
    hitTarget.on('pointerover', () => drawBackground(true));
    hitTarget.on('pointerout', () => drawBackground(false));
    hitTarget.on('pointerup', options.onClick);
    this.add([shadow, background, icon, hitTarget]);
  }
}

export class CustomerSocialFeedPanel extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    presentation: CustomerSocialFeedPresentation,
    options: { readonly resolveThumbnailTextureKey: (appearanceProfileId: string) => string },
  ) {
    super(scene);
    scene.add.existing(this);
    const { panel } = presentation;
    const surface = scene.add.graphics();
    surface.fillStyle(UI_THEME.color.chrome950, 0.2).fillRoundedRect(
      panel.x + 4,
      panel.y + 7,
      panel.width,
      panel.height,
      panel.radius,
    );
    surface.fillStyle(UI_THEME.color.surface100, 1).fillRoundedRect(
      panel.x,
      panel.y,
      panel.width,
      panel.height,
      panel.radius,
    );
    surface.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
      panel.x,
      panel.y,
      panel.width,
      panel.height,
      panel.radius,
    );
    const inputBlocker = scene.add.rectangle(
      panel.x + panel.width / 2,
      panel.y + panel.height / 2,
      panel.width,
      panel.height,
      0x000000,
      0.001,
    ).setInteractive();
    const blockInput = (...args: unknown[]) => {
      const event = args[args.length - 1] as StoppableInputEvent | undefined;
      if (event?.stopPropagation !== undefined) stopPanelInputPropagation(event);
    };
    inputBlocker.on('pointerdown', blockInput);
    inputBlocker.on('pointerup', blockInput);
    inputBlocker.on('pointermove', blockInput);
    this.add([surface, inputBlocker]);

    presentation.cards.forEach((card) => this.renderCard(
      scene,
      card,
      options.resolveThumbnailTextureKey(card.template.appearanceProfileId),
    ));
  }

  private renderCard(
    scene: Phaser.Scene,
    card: CustomerSocialCardPresentation,
    thumbnailTextureKey: string,
  ): void {
    const cardSurface = scene.add.graphics();
    cardSurface.fillStyle(UI_THEME.color.chrome950, 0.07).fillRoundedRect(
      card.x + 1,
      card.y + 3,
      card.width,
      card.height,
      12,
    );
    cardSurface.fillStyle(0xffffff, 1).fillRoundedRect(card.x, card.y, card.width, card.height, 12);
    cardSurface.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(card.x, card.y, card.width, card.height, 12);
    this.add(cardSurface);

    const thumbnailFrame = scene.add.graphics();
    thumbnailFrame.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(
      card.identityRow.thumbnailCenterX - card.identityRow.thumbnailSize / 2 - 1,
      card.identityRow.thumbnailCenterY - card.identityRow.thumbnailSize / 2 - 1,
      card.identityRow.thumbnailSize + 2,
      card.identityRow.thumbnailSize + 2,
      10,
    );
    this.add(thumbnailFrame);
    this.add(scene.add.image(
      card.identityRow.thumbnailCenterX,
      card.identityRow.thumbnailCenterY,
      thumbnailTextureKey,
    ).setDisplaySize(card.identityRow.thumbnailSize, card.identityRow.thumbnailSize));
    const thumbnailBorder = scene.add.graphics();
    thumbnailBorder.lineStyle(1, UI_THEME.color.surface300, 1).strokeRoundedRect(
      card.identityRow.thumbnailCenterX - card.identityRow.thumbnailSize / 2,
      card.identityRow.thumbnailCenterY - card.identityRow.thumbnailSize / 2,
      card.identityRow.thumbnailSize,
      card.identityRow.thumbnailSize,
      9,
    );
    this.add(thumbnailBorder);

    const name = scene.add.text(card.identityRow.textX, card.identityRow.textY, card.template.displayName, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
    });
    this.add(name);
    this.add(scene.add.text(
      name.x + name.width + 8,
      card.identityRow.handleAndTimeY,
      `${card.template.handle}  ·  ${card.template.relativeTime}`,
      { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted },
    ));
    this.add(scene.add.text(card.x + 18, card.bodyY, card.template.body, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      color: UI_THEME.text.body,
      lineSpacing: 4,
      wordWrap: { width: card.width - 36 },
    }));
  }
}
