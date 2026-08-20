import Phaser from 'phaser';
import { UI_THEME } from './UiTheme';
import { getClippedLocalRectangle, type ViewportRectangle } from './ViewportClipping';

export class WorkspaceActionButton extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    options: {
      readonly label: string;
      readonly subLabel?: string;
      readonly onClick: () => void;
      readonly width?: number;
      readonly height?: number;
      readonly enabled?: boolean;
      readonly tone?: 'primary' | 'ghost' | 'danger';
      readonly inputClip?: ViewportRectangle;
    },
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    const width = options.width ?? 220;
    const height = options.height ?? 42;
    const enabled = options.enabled !== false;
    const tone = options.tone ?? 'primary';
    const background = scene.add.graphics();
    const draw = (hovered: boolean) => {
      background.clear();
      const fill = !enabled
        ? UI_THEME.color.surface300
        : tone === 'ghost'
          ? hovered ? UI_THEME.color.surface200 : UI_THEME.color.surface100
          : tone === 'danger'
            ? hovered ? 0x9f4650 : UI_THEME.color.danger
            : hovered ? UI_THEME.color.primary700 : UI_THEME.color.primary600;
      background.fillStyle(fill, enabled && tone === 'ghost' && !hovered ? 0 : 1);
      background.fillRoundedRect(-width / 2, -height / 2, width, height, UI_THEME.radius.control);
      background.lineStyle(1, !enabled ? UI_THEME.color.line : tone === 'ghost' ? UI_THEME.color.surface300 : tone === 'danger' ? 0x9f4650 : UI_THEME.color.primary700, 1);
      background.strokeRoundedRect(-width / 2, -height / 2, width, height, UI_THEME.radius.control);
    };
    draw(false);
    const hitArea = options.inputClip === undefined
      ? { x: 0, y: 0, width, height }
      : getClippedLocalRectangle({ x, y, width, height }, options.inputClip);
    const hitTarget = hitArea === null
      ? null
      : scene.add.rectangle(hitArea.x, hitArea.y, hitArea.width, hitArea.height, 0x000000, 0.001);
    if (enabled && hitTarget !== null) {
      hitTarget.setInteractive({ useHandCursor: true });
      hitTarget.on('pointerover', () => draw(true));
      hitTarget.on('pointerout', () => draw(false));
      hitTarget.on('pointerup', () => options.onClick());
    }
    const label = scene.add.text(0, options.subLabel === undefined ? 0 : -7, options.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: !enabled ? UI_THEME.text.muted : tone === 'ghost' ? UI_THEME.text.body : '#FFFFFF',
    }).setOrigin(0.5);
    const subLabel = options.subLabel === undefined
      ? null
      : scene.add.text(0, 9, options.subLabel, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '11px',
        color: !enabled || tone === 'ghost' ? UI_THEME.text.muted : UI_THEME.text.onDark,
      }).setOrigin(0.5);
    const children = subLabel === null ? [background, label] : [background, label, subLabel];
    this.add(hitTarget === null ? children : [...children, hitTarget]);
  }
}
