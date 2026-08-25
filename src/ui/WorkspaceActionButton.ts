import Phaser from 'phaser';
import { bindPointerClaimedAction } from './PointerClaimedAction';
import { UI_THEME } from './UiTheme';
import { getClippedLocalRectangle, type ViewportRectangle } from './ViewportClipping';
import { playUiSound, type UiSoundCue } from './UiSound';
import {
  createWorkspaceActionButtonInteraction,
  triggerWorkspaceActionButtonInteraction,
} from './WorkspaceActionButtonInteraction';

export class WorkspaceActionButton extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    options: {
      readonly label: string;
      readonly subLabel?: string;
      readonly onClick: () => void;
      readonly onDisabledClick?: () => void;
      readonly width?: number;
      readonly height?: number;
      readonly enabled?: boolean;
      readonly interactive?: boolean;
      readonly tone?: 'primary' | 'ghost' | 'danger';
      readonly inputClip?: ViewportRectangle;
      readonly labelFontSize?: number;
      readonly labelMaxWidth?: number;
      readonly soundCue?: UiSoundCue | false;
    },
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    const width = options.width ?? 220;
    const height = options.height ?? 42;
    const enabled = options.enabled !== false;
    const interaction = createWorkspaceActionButtonInteraction(enabled, options.onDisabledClick !== undefined);
    const tone = options.tone ?? 'primary';
    const soundCue = options.soundCue ?? (tone === 'danger' ? 'warning' : tone === 'ghost' ? 'navigate' : 'activate');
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
    const hitArea = options.interactive === false
      ? null
      : options.inputClip === undefined
      ? { x: 0, y: 0, width, height }
      : getClippedLocalRectangle({ x, y, width, height }, options.inputClip);
    const hitTarget = hitArea === null
      ? null
      : scene.add.rectangle(hitArea.x, hitArea.y, hitArea.width, hitArea.height, 0x000000, 0.001);
    if (interaction.interactive && hitTarget !== null) {
      hitTarget.setInteractive(interaction.kind === 'enabled'
        ? { useHandCursor: true }
        : { cursor: interaction.cursor });
      if (interaction.kind === 'enabled') {
        hitTarget.on('pointerover', () => draw(true));
        hitTarget.on('pointerout', () => draw(false));
      }
      bindPointerClaimedAction(
        hitTarget,
        () => triggerWorkspaceActionButtonInteraction(interaction, options),
        interaction.kind !== 'enabled' || soundCue === false
          ? undefined
          : () => { playUiSound(scene, soundCue); },
      );
    }
    const label = scene.add.text(0, options.subLabel === undefined ? 0 : -7, options.label, {
      fontFamily: UI_THEME.typography.fontFamily,
      fontSize: `${options.labelFontSize ?? 13}px`,
      fontStyle: 'bold',
      color: !enabled ? UI_THEME.text.muted : tone === 'ghost' ? UI_THEME.text.body : '#FFFFFF',
      align: 'center',
      ...(options.labelMaxWidth === undefined ? {} : { wordWrap: { width: options.labelMaxWidth, useAdvancedWrap: true } }),
    }).setOrigin(0.5);
    const subLabel = options.subLabel === undefined
      ? null
      : scene.add.text(0, 9, options.subLabel, {
        fontFamily: UI_THEME.typography.fontFamily,
        fontSize: '11px',
        color: !enabled || tone === 'ghost' ? UI_THEME.text.muted : UI_THEME.text.onDark,
      }).setOrigin(0.5);
    const children = subLabel === null ? [background, label] : [background, label, subLabel];
    this.add(hitTarget === null ? children : [...children, hitTarget]);
  }
}
