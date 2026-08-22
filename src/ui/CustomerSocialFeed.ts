import Phaser from 'phaser';
import { stopPanelInputPropagation, type StoppableInputEvent } from './PanelInput';
import type { CustomerSocialActivityFeedbackPresentation, CustomerSocialActivityKind } from './CustomerSocialActivityPresentation';
import {
  getCustomerSocialFeedScrollOffsetAfterWheel,
  getCustomerSocialFeedScrollThumbY,
  type CustomerSocialCardPresentation,
  type CustomerSocialFeedPresentation,
} from './CustomerSocialFeedPresentation';
import { UI_THEME } from './UiTheme';

export class CustomerSocialActivityFeedback extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    presentation: CustomerSocialActivityFeedbackPresentation,
  ) {
    super(scene, presentation.x, presentation.startY);
    scene.add.existing(this);
    const color = presentation.direction === 'increase' ? UI_THEME.color.cashPositive : UI_THEME.color.danger;
    const background = scene.add.graphics();
    background.fillStyle(UI_THEME.color.surface100, 0.96).fillRoundedRect(-22, -13, 44, 26, 13);
    background.lineStyle(1, color, 0.65).strokeRoundedRect(-22, -13, 44, 26, 13);
    const sign = scene.add.text(-12, 0, presentation.sign, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      color: presentation.direction === 'increase' ? UI_THEME.text.positive : UI_THEME.text.danger,
      fontStyle: 'bold',
    }).setOrigin(0.5);
    const icon = scene.add.graphics().setPosition(9, 0);
    drawCustomerSocialActivityIcon(icon, presentation.kind, color);
    this.add([background, sign, icon]);
  }
}

export class CustomerSocialFeedLauncher extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    presentation: CustomerSocialFeedPresentation['launcher'],
    options: { readonly open: boolean; readonly onClick: () => void },
  ) {
    super(scene, presentation.x, presentation.y);
    scene.add.existing(this);
    const radius = 14;
    const halfWidth = presentation.width / 2;
    const halfHeight = presentation.height / 2;
    const shadow = scene.add.graphics();
    shadow.fillStyle(UI_THEME.color.chrome950, 0.22).fillRoundedRect(
      -halfWidth + 2,
      -halfHeight + 4,
      presentation.width,
      presentation.height,
      radius,
    );
    const background = scene.add.graphics();
    const drawBackground = (hovered: boolean) => {
      background.clear();
      background.fillStyle(hovered ? UI_THEME.color.primary700 : UI_THEME.color.primary600, 1);
      background.fillRoundedRect(-halfWidth, -halfHeight, presentation.width, presentation.height, radius);
      background.lineStyle(1, 0xffffff, hovered ? 0.5 : 0.28).strokeRoundedRect(
        -halfWidth,
        -halfHeight,
        presentation.width,
        presentation.height,
        radius,
      );
    };
    drawBackground(false);
    const icon = scene.add.graphics();
    icon.lineStyle(2, 0xffffff, 1);
    const iconX = presentation.iconOffsetX;
    icon.strokeRoundedRect(iconX - 11, -8, 22, 16, 5);
    icon.beginPath();
    icon.moveTo(iconX - 5, 8);
    icon.lineTo(iconX - 9, 12);
    icon.lineTo(iconX + 1, 8);
    icon.strokePath();
    icon.fillStyle(0xffffff, 1);
    [-5, 0, 5].forEach((offset) => icon.fillCircle(iconX + offset, 0, 1.2));
    const chevron = scene.add.graphics();
    chevron.lineStyle(2, 0xffffff, 1);
    const chevronX = presentation.chevronOffsetX;
    if (options.open) {
      chevron.lineBetween(chevronX - 6, -3, chevronX, 3);
      chevron.lineBetween(chevronX, 3, chevronX + 6, -3);
    } else {
      chevron.lineBetween(chevronX - 6, 3, chevronX, -3);
      chevron.lineBetween(chevronX, -3, chevronX + 6, 3);
    }
    const hitTarget = scene.add.rectangle(0, 0, presentation.width, presentation.height, 0x000000, 0.001)
      .setInteractive({ useHandCursor: true });
    hitTarget.on('pointerover', () => drawBackground(true));
    hitTarget.on('pointerout', () => drawBackground(false));
    hitTarget.on('pointerup', options.onClick);
    this.add([shadow, background, icon, chevron, hitTarget]);
  }
}

function drawCustomerSocialActivityIcon(
  graphics: Phaser.GameObjects.Graphics,
  kind: CustomerSocialActivityKind,
  color: number,
): void {
  graphics.lineStyle(1.6, color, 1);
  if (kind === 'customers') {
    graphics.strokeCircle(0, -4, 3);
    graphics.beginPath();
    graphics.arc(0, 7, 6, Math.PI, Math.PI * 2);
    graphics.strokePath();
    return;
  }
  if (kind === 'demand') {
    graphics.beginPath();
    graphics.moveTo(-7, 2);
    graphics.lineTo(-3, 2);
    graphics.lineTo(-1, -5);
    graphics.lineTo(2, 6);
    graphics.lineTo(4, -1);
    graphics.lineTo(7, -1);
    graphics.strokePath();
    return;
  }
  graphics.beginPath();
  graphics.moveTo(0, -7);
  graphics.lineTo(6, -4);
  graphics.lineTo(5, 3);
  graphics.lineTo(0, 7);
  graphics.lineTo(-5, 3);
  graphics.lineTo(-6, -4);
  graphics.closePath();
  graphics.strokePath();
  graphics.lineBetween(-3, 0, -1, 3);
  graphics.lineBetween(-1, 3, 3, -2);
}

export class CustomerSocialFeedPanel extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    presentation: CustomerSocialFeedPresentation,
    options: {
      readonly resolveThumbnailTextureKey: (appearanceProfileId: string) => string;
      readonly onScrollOffsetChange: (offset: number) => void;
    },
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

    const cardLayer = scene.add.container(0, -presentation.scroll.offset);
    const { clip } = presentation.scroll;
    const clipShape = scene.add.rectangle(
      clip.x + clip.width / 2,
      clip.y + clip.height / 2,
      clip.width,
      clip.height,
      0xffffff,
    );
    scene.children.remove(clipShape);
    cardLayer.enableFilters();
    if (cardLayer.filters === null) throw new Error('SNS card viewport filters were not initialized.');
    cardLayer.filters.external.addMask(clipShape, false, scene.cameras.main, 'world');
    this.add(cardLayer);

    presentation.cards.forEach((card) => this.renderCard(
      scene,
      cardLayer,
      card,
      options.resolveThumbnailTextureKey(card.post.appearanceProfileId),
    ));

    const scrollTrack = presentation.scroll.track === null ? null : scene.add.rectangle(
      presentation.scroll.track.x + presentation.scroll.track.width / 2,
      presentation.scroll.track.y + presentation.scroll.track.height / 2,
      presentation.scroll.track.width,
      presentation.scroll.track.height,
      UI_THEME.color.surface300,
      0.7,
    );
    const scrollThumb = presentation.scroll.thumb === null ? null : scene.add.rectangle(
      presentation.scroll.thumb.x + presentation.scroll.thumb.width / 2,
      presentation.scroll.thumb.y + presentation.scroll.thumb.height / 2,
      presentation.scroll.thumb.width,
      presentation.scroll.thumb.height,
      UI_THEME.color.primary600,
      0.9,
    );
    if (scrollTrack !== null) this.add(scrollTrack);
    if (scrollThumb !== null) this.add(scrollThumb);

    let scrollOffset = presentation.scroll.offset;
    inputBlocker.on('wheel', (
      _pointer: Phaser.Input.Pointer,
      _deltaX: number,
      deltaY: number,
      _deltaZ: number,
      event?: StoppableInputEvent,
    ) => {
      if (event !== undefined) stopPanelInputPropagation(event);
      const nextOffset = getCustomerSocialFeedScrollOffsetAfterWheel(
        scrollOffset,
        deltaY,
        presentation.scroll.maxOffset,
      );
      if (nextOffset === scrollOffset) return;
      scrollOffset = nextOffset;
      cardLayer.y = -scrollOffset;
      if (scrollThumb !== null && presentation.scroll.track !== null && presentation.scroll.thumb !== null) {
        scrollThumb.y = getCustomerSocialFeedScrollThumbY(
          scrollOffset,
          presentation.scroll.maxOffset,
          presentation.scroll.track.y,
          presentation.scroll.track.height,
          presentation.scroll.thumb.height,
        ) + presentation.scroll.thumb.height / 2;
      }
      options.onScrollOffsetChange(scrollOffset);
    });
  }

  private renderCard(
    scene: Phaser.Scene,
    target: Phaser.GameObjects.Container,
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
    target.add(cardSurface);

    const thumbnailFrame = scene.add.graphics();
    thumbnailFrame.fillStyle(UI_THEME.color.surface200, 1).fillRoundedRect(
      card.identityRow.thumbnailCenterX - card.identityRow.thumbnailSize / 2 - 1,
      card.identityRow.thumbnailCenterY - card.identityRow.thumbnailSize / 2 - 1,
      card.identityRow.thumbnailSize + 2,
      card.identityRow.thumbnailSize + 2,
      10,
    );
    target.add(thumbnailFrame);
    target.add(scene.add.image(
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
    target.add(thumbnailBorder);

    const name = scene.add.text(card.identityRow.textX, card.identityRow.textY, card.post.displayName, {
      fontFamily: 'system-ui, sans-serif', fontSize: '12px', color: UI_THEME.text.strong, fontStyle: 'bold',
    });
    target.add(name);
    target.add(scene.add.text(
      name.x + name.width + 8,
      card.identityRow.handleAndTimeY,
      `${card.post.handle}  ·  ${card.post.relativeTime}`,
      { fontFamily: 'system-ui, sans-serif', fontSize: '10px', color: UI_THEME.text.muted },
    ));
    target.add(scene.add.text(card.x + 18, card.bodyY, card.post.body, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '12px',
      color: UI_THEME.text.body,
      lineSpacing: 4,
      wordWrap: { width: card.width - 36 },
    }));
  }
}
